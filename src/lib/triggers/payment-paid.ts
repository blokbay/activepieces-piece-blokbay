import { blokbayWebhookTrigger } from './common';

export const paymentPaid = blokbayWebhookTrigger({
  name: 'payment_paid',
  displayName: 'Payment Paid',
  description: 'Triggers when a Blokbay payment is paid (payment.paid webhook, signature checked, payment read again from the API).',
  eventType: 'payment.paid',
  path: (id) => `/payments/${encodeURIComponent(id)}`,
  sampleData: {
    id: 'gp_8f3k2m9x1q4w7e5r2t',
    object: 'payment',
    status: 'paid',
    amount: '249.90',
    currency: 'USD',
    amount_usd: '249.90',
    reference: 'order-1001',
    description: 'Order 1001',
    network: 'Polygon',
    coin: 'USDC',
    tx: '0x5c1d0e8f0a2b3c4d5e6f708192a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4c5',
    paid_at: '2026-12-01T10:00:00.000Z',
    event_id: 'evt_2k4m6n8p0q2r4s6t8u',
  },
});
