import { blokbayWebhookTrigger } from './common';

export const invoicePaid = blokbayWebhookTrigger({
  name: 'invoice_paid',
  displayName: 'Invoice Paid',
  description: 'Triggers when a Blokbay invoice is paid (invoice.paid webhook, signature checked, invoice read again from the API).',
  eventType: 'invoice.paid',
  path: (id) => `/invoices/${encodeURIComponent(id)}`,
  sampleData: {
    id: 'inv_4h6j8k0l2m4n6p8q0r2s',
    object: 'invoice',
    status: 'paid',
    number: 'INV2026-0042',
    external_ref: 'crm:1234',
    currency: 'EUR',
    subtotal: '300.00',
    tax: '66.00',
    total: '366.00',
    customer: { name: 'Acme Ltd', email: 'billing@acme.example' },
    payment: { network: 'Base', coin: 'USDC', amount: '366.00 USDC', tx: '0x9a8b7c6d5e4f30211203f4e5d6c7b8a90a1b2c3d4e5f60718293a4b5c6d7e8f9' },
    paid_at: '2026-12-01T10:00:00.000Z',
    event_id: 'evt_7v9w1x3y5z7a9b1c3d',
  },
});
