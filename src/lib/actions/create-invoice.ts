import { createAction, Property } from '@activepieces/pieces-framework';
import { HttpMethod } from '@activepieces/pieces-common';
import { blokbayAuth } from '../auth';
import { blokbayRequest, CURRENCIES, INVOICE_COINS, LANGUAGES } from '../common/client';

export const createInvoice = createAction({
  auth: blokbayAuth,
  name: 'create_invoice',
  displayName: 'Create Invoice',
  description: 'Creates and issues an invoice payable in USDC or USDT, with a payment link and a PDF.',
  props: {
    customer_name: Property.ShortText({ displayName: 'Customer Name', required: true }),
    customer_email: Property.ShortText({ displayName: 'Customer Email', required: true }),
    currency: Property.StaticDropdown({
      displayName: 'Currency',
      required: true,
      defaultValue: 'USD',
      options: { options: CURRENCIES.map((c) => ({ label: c, value: c })) },
    }),
    lines: Property.Array({
      displayName: 'Lines',
      description: 'From 1 to 50 lines. Quantity defaults to 1, tax rate (percent) to 0.',
      required: true,
      properties: {
        description: Property.ShortText({ displayName: 'Description', required: true }),
        quantity: Property.Number({ displayName: 'Quantity', required: false }),
        unit_price: Property.ShortText({ displayName: 'Unit Price', description: 'In the invoice currency, for example 150.00.', required: true }),
        tax_rate: Property.Number({ displayName: 'Tax Rate (%)', required: false }),
      },
    }),
    due_days: Property.Number({ displayName: 'Due in Days', description: 'Days from today until the due date.', required: false }),
    coins: Property.StaticMultiSelectDropdown({
      displayName: 'Coins',
      description: 'Coins the customer can pay with. Default: USDC and USDT.',
      required: false,
      options: { options: INVOICE_COINS.map((c) => ({ label: c, value: c })) },
    }),
    external_ref: Property.ShortText({ displayName: 'External Reference', description: 'Your own ID of the invoice, for example crm:1234.', required: false }),
    number: Property.ShortText({ displayName: 'Number', description: 'Leave empty to use the next number of your Blokbay series.', required: false }),
    notes: Property.LongText({ displayName: 'Notes', description: 'Printed on the invoice (no web addresses).', required: false }),
    lang: Property.StaticDropdown({
      displayName: 'Language',
      required: false,
      options: { options: LANGUAGES.map((l) => ({ label: l, value: l })) },
    }),
    send: Property.Checkbox({ displayName: 'Send Email From Blokbay', description: 'Emails the invoice to the customer.', required: false, defaultValue: false }),
    idempotency_key: Property.ShortText({ displayName: 'Idempotency Key', required: false }),
  },
  async run(context) {
    const p = context.propsValue;
    const lines = (p.lines ?? []).map((l) => {
      const line = l as Record<string, unknown>;
      return {
        description: line['description'],
        quantity: line['quantity'] ?? undefined,
        unit_price: String(line['unit_price'] ?? '').trim(),
        tax_rate: line['tax_rate'] ?? undefined,
      };
    });
    if (lines.length < 1 || lines.length > 50) throw new Error('Lines: from 1 to 50 lines.');
    return blokbayRequest({
      auth: context.auth,
      method: HttpMethod.POST,
      path: '/invoices',
      idempotencyKey: p.idempotency_key ?? undefined,
      body: {
        customer: { name: p.customer_name, email: p.customer_email },
        currency: p.currency,
        lines,
        due_days: p.due_days ?? undefined,
        coins: p.coins && p.coins.length ? p.coins : undefined,
        external_ref: p.external_ref,
        number: p.number,
        notes: p.notes,
        lang: p.lang,
        send: p.send === true,
      },
    });
  },
});
