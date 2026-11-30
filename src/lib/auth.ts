import { PieceAuth } from '@activepieces/pieces-framework';
import { HttpMethod } from '@activepieces/pieces-common';
import { blokbayRequest } from './common/client';

export const blokbayAuth = PieceAuth.SecretText({
  displayName: 'Secret Key',
  description: 'Secret API key from your Blokbay dashboard, section **Payments from your site** (starts with `sk_live_`).',
  required: true,
  validate: async ({ auth }) => {
    try {
      await blokbayRequest({ auth, method: HttpMethod.GET, path: '/payments?reference=activepieces-connection-check' });
      return { valid: true };
    } catch {
      return { valid: false, error: 'Invalid secret key.' };
    }
  },
});
