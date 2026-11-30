// Tests of the compiled piece (dist/) against the fake Blokbay API (scripts/plugin-test/fake-blokbay.mjs) started on a free port.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHmac } from 'node:crypto';
import { createRequire } from 'node:module';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));
const { blokbay } = require('../dist/src/index.js');
const client = require('../dist/src/lib/common/client.js');

// Fake API of the Blokbay repository (scripts/plugin-test/fake-blokbay.mjs); BLOKBAY_FAKE overrides the path. Tests skip without it.
const FAKE = process.env.BLOKBAY_FAKE || path.join(here, '../../../scripts/plugin-test/fake-blokbay.mjs');
if (!existsSync(FAKE)) { test('fake Blokbay API not found: tests skipped', { skip: true }, () => {}); process.exit(0); }
const PORT = 8700 + Math.floor(Math.random() * 90);
const BASE = `http://127.0.0.1:${PORT}`;
const SK = 'sk_live_' + 'test'.repeat(12);
const WHSEC = 'whsec_' + 'prova'.repeat(9).slice(0, 48);
const auth = { type: 'SECRET_TEXT', secret_text: SK };
let server;

test.before(async () => {
  server = spawn(process.execPath, [FAKE], { env: { ...process.env, PORT: String(PORT) }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((ok) => server.stdout.once('data', ok));
  client.setBaseUrlForTests(BASE);
});
test.after(() => server.kill());

const action = (name) => blokbay.actions()[name];
const trigger = (name) => blokbay.triggers()[name];
const run = (name, propsValue, a = auth) => action(name).run({ auth: a, propsValue });
const sign = (body, secret = WHSEC, t = Math.floor(Date.now() / 1000)) => `t=${t},v1=${createHmac('sha256', secret).update(`${t}.${body}`).digest('hex')}`;

test('piece metadata', () => {
  const m = blokbay.metadata();
  assert.equal(m.displayName, 'Blokbay');
  assert.deepEqual(Object.keys(blokbay.actions()).sort(), ['create_invoice', 'create_payment', 'custom_api_call', 'get_payment']);
  assert.deepEqual(Object.keys(blokbay.triggers()).sort(), ['invoice_paid', 'payment_paid']);
  assert.equal(m.auth.type, 'SECRET_TEXT');
});

test('connection check', async () => {
  assert.deepEqual(await blokbay.auth.validate({ auth: SK }), { valid: true });
  assert.equal((await blokbay.auth.validate({ auth: 'sk_live_wrong' })).valid, false);
});

test('Create Payment and Get Payment', async () => {
  const p = await run('create_payment', { amount: '249.90', currency: 'EUR', reference: 'order-7', description: 'Order 7', idempotency_key: 'order-7', customer_email: '' });
  assert.match(p.id, /^gp_/);
  assert.equal(p.amount, '249.90');
  assert.equal(p.currency, 'EUR');
  assert.equal(p.url, `${BASE}/pay/${p.id}`);
  const again = await run('create_payment', { amount: '249.90', currency: 'EUR', idempotency_key: 'order-7' });
  assert.equal(again.id, p.id, 'same Idempotency-Key, same payment');
  const log = await fetch(`${BASE}/_test/log`).then((r) => r.json());
  const sent = log.find((x) => x.method === 'POST' && x.path === '/api/v1/payments');
  assert.equal(sent.idem, 'order-7');
  assert.equal(sent.origin, null);
  assert.deepEqual(JSON.parse(sent.body), { amount: '249.90', currency: 'EUR', reference: 'order-7', description: 'Order 7' }, 'empty fields left out');
  const read = await run('get_payment', { payment_id: p.id });
  assert.equal(read.status, 'pending');
  await assert.rejects(() => run('get_payment', { payment_id: 'gp_missing00' }));
  await assert.rejects(() => run('get_payment', { payment_id: p.id }, 'sk_live_wrong'));
});

test('Create Invoice', async () => {
  const inv = await run('create_invoice', {
    customer_name: 'Acme Ltd', customer_email: 'billing@acme.example', currency: 'USD',
    lines: [{ description: 'Consulting', quantity: 2, unit_price: '150.00', tax_rate: 10 }, { description: 'Setup', unit_price: '50' }],
    due_days: 14, coins: ['USDC'], external_ref: 'crm:7', send: false,
  });
  assert.match(inv.id, /^inv_/);
  assert.equal(inv.total, '380.00');
  assert.deepEqual(inv.coins, ['USDC']);
  assert.equal(inv.external_ref, 'crm:7');
  await assert.rejects(() => run('create_invoice', { customer_name: 'A', customer_email: 'a@b.example', currency: 'USD', lines: [] }), /from 1 to 50/);
});

test('Payment Paid trigger: signature checked, payment read again', async () => {
  const p = await run('create_payment', { amount: '10.00', currency: 'USD' });
  await fetch(`${BASE}/_test/pay/${p.id}?nowebhook=1`, { method: 'POST' });
  const body = JSON.stringify({ id: 'evt_ap1', type: 'payment.paid', created: 1800000000, account: 'pk_live_testprova0001', data: { id: p.id, status: 'paid' } });
  const t = trigger('payment_paid');
  const ctx = (sig, b = body, rawBody = b) => ({ auth, propsValue: { signing_secret: WHSEC }, payload: { body: JSON.parse(b), rawBody, headers: { 'Blokbay-Signature': sig }, queryParams: {} } });
  const out = await t.run(ctx(sign(body)));
  assert.equal(out.length, 1);
  assert.equal(out[0].id, p.id);
  assert.equal(out[0].status, 'paid', 'status from the API');
  assert.equal(out[0].event_id, 'evt_ap1');
  assert.equal((await t.run({ ...ctx(sign(body)), payload: { ...ctx(sign(body)).payload, rawBody: undefined } })).length, 1, 'works without rawBody');
  assert.equal((await t.run(ctx(sign(body, 'whsec_other')))).length, 0, 'wrong secret ignored');
  assert.equal((await t.run(ctx(sign(body, WHSEC, Math.floor(Date.now() / 1000) - 600)))).length, 0, 'old signature ignored');
  const expired = JSON.stringify({ id: 'evt_ap2', type: 'payment.expired', data: { id: p.id } });
  assert.equal((await t.run(ctx(sign(expired), expired))).length, 0, 'other event types ignored');
  assert.equal((await trigger('invoice_paid').run(ctx(sign(body)))).length, 0, 'invoice trigger ignores payment events');
});

test('Invoice Paid trigger: real delivery from the fake Blokbay', async () => {
  const inv = await run('create_invoice', { customer_name: 'Acme Ltd', customer_email: 'billing@acme.example', currency: 'EUR', lines: [{ description: 'Plan', unit_price: '99.00' }] });
  const http = await import('node:http');
  let got;
  const hook = http.createServer((req, res) => { let raw = ''; req.on('data', (d) => { raw += d; }); req.on('end', () => { got = { headers: req.headers, raw }; res.end('ok'); }); });
  await new Promise((ok) => hook.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${hook.address().port}/`;
  const r = await fetch(`${BASE}/_test/invoice/pay/${inv.id}?webhook_url=${encodeURIComponent(url)}&secret=${WHSEC}`, { method: 'POST' }).then((x) => x.json());
  hook.close();
  assert.equal(r.webhook.delivered, true);
  const out = await trigger('invoice_paid').run({ auth, propsValue: { signing_secret: WHSEC }, payload: { body: JSON.parse(got.raw), rawBody: got.raw, headers: got.headers, queryParams: {} } });
  assert.equal(out.length, 1);
  assert.equal(out[0].id, inv.id);
  assert.equal(out[0].status, 'paid');
  assert.equal(out[0].total, '99.00');
});
