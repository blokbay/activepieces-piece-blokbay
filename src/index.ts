import { createPiece } from '@activepieces/pieces-framework';
import { PieceCategory } from '@activepieces/shared';
import { createCustomApiCallAction } from '@activepieces/pieces-common';
import { blokbayAuth } from './lib/auth';
import { BLOKBAY_BASE_URL, secretKey } from './lib/common/client';
import { createPayment } from './lib/actions/create-payment';
import { getPayment } from './lib/actions/get-payment';
import { createInvoice } from './lib/actions/create-invoice';
import { paymentPaid } from './lib/triggers/payment-paid';
import { invoicePaid } from './lib/triggers/invoice-paid';

export { blokbayAuth };

export const blokbay = createPiece({
  displayName: 'Blokbay',
  description: 'Non-custodial crypto payments and stablecoin invoices: USDC, USDT, ETH, BTC and SOL straight to your wallet.',
  auth: blokbayAuth,
  logoUrl: 'https://raw.githubusercontent.com/blokbay/activepieces-piece-blokbay/main/logo.png',
  authors: ['blokbay'],
  categories: [PieceCategory.PAYMENT_PROCESSING, PieceCategory.COMMERCE],
  actions: [
    createPayment,
    createInvoice,
    getPayment,
    createCustomApiCallAction({
      baseUrl: () => `${BLOKBAY_BASE_URL}/api/v1`,
      auth: blokbayAuth,
      authMapping: async (auth) => ({ Authorization: `Bearer ${secretKey(auth)}` }),
    }),
  ],
  triggers: [paymentPaid, invoicePaid],
});
