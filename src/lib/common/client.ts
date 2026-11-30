import { createHmac, timingSafeEqual } from 'crypto';
import { httpClient, HttpMethod } from '@activepieces/pieces-common';

export const BLOKBAY_BASE_URL = 'https://blokbay.com';

export const CURRENCIES = ['USD', 'EUR', 'GBP', 'CHF', 'JPY', 'CAD', 'AUD', 'SGD', 'HKD', 'AED'];
export const INVOICE_COINS = ['USDC', 'USDT'];
export const LANGUAGES = ['en', 'it', 'fr', 'de', 'es', 'pt', 'ru', 'zh', 'ja', 'hi', 'ko', 'tr', 'id', 'ar', 'vi', 'pl'];

/** Signatures older or newer than this are refused (replay protection). */
export const SIGNATURE_TOLERANCE_SECONDS = 300;

/** Secret key from the connection (string in older Activepieces releases, { secret_text } in newer ones). */
export function secretKey(auth: unknown): string {
  if (typeof auth === 'string') return auth;
  if (auth && typeof auth === 'object' && 'secret_text' in auth) return String((auth as { secret_text: unknown }).secret_text);
  return '';
}

let baseUrl = BLOKBAY_BASE_URL;
/** Only for tests against a local server. */
export function setBaseUrlForTests(url: string): void {
  baseUrl = url.replace(/\/+$/, '');
}

export async function blokbayRequest<T = Record<string, unknown>>(params: {
  auth: unknown;
  method: HttpMethod;
  path: string;
  body?: Record<string, unknown>;
  idempotencyKey?: string;
}): Promise<T> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${secretKey(params.auth)}`,
    Accept: 'application/json',
  };
  if (params.idempotencyKey) headers['Idempotency-Key'] = String(params.idempotencyKey).slice(0, 100);
  const body = params.body
    ? Object.fromEntries(Object.entries(params.body).filter(([, v]) => v !== undefined && v !== null && v !== ''))
    : undefined;
  const response = await httpClient.sendRequest<T>({
    method: params.method,
    url: `${baseUrl}/api/v1${params.path}`,
    headers,
    body,
  });
  return response.body;
}

/**
 * Checks the Blokbay-Signature header: t=<unix>,v1=<hex HMAC-SHA256 of "<t>.<raw body>" with the signing secret>.
 */
export function verifySignature(rawBody: string, header: string | undefined, secret: string, now = Math.floor(Date.now() / 1000)): boolean {
  if (!secret || !header || typeof rawBody !== 'string') return false;
  const parts: Record<string, string> = {};
  for (const kv of header.split(',')) {
    const i = kv.indexOf('=');
    if (i > 0) parts[kv.slice(0, i).trim()] = kv.slice(i + 1).trim();
  }
  if (!/^\d+$/.test(parts['t'] || '') || !/^[0-9a-f]{64}$/.test(parts['v1'] || '')) return false;
  if (Math.abs(now - Number(parts['t'])) > SIGNATURE_TOLERANCE_SECONDS) return false;
  const expected = createHmac('sha256', secret).update(`${parts['t']}.${rawBody}`).digest();
  return timingSafeEqual(expected, Buffer.from(parts['v1'], 'hex'));
}

/** Raw body of a webhook request: the original text when the platform keeps it, else the JSON as Blokbay serializes it. */
export function rawBodyOf(payload: { body: unknown; rawBody?: unknown }): string {
  const raw = payload.rawBody;
  if (typeof raw === 'string') return raw;
  if (raw instanceof Uint8Array) return Buffer.from(raw).toString('utf8');
  return typeof payload.body === 'string' ? payload.body : JSON.stringify(payload.body);
}

export function headerOf(headers: Record<string, string> | undefined, name: string): string | undefined {
  if (!headers) return undefined;
  const key = Object.keys(headers).find((k) => k.toLowerCase() === name.toLowerCase());
  return key ? headers[key] : undefined;
}
