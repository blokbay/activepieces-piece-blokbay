import { createAction, Property } from '@activepieces/pieces-framework';
import { HttpMethod } from '@activepieces/pieces-common';
import { blokbayAuth } from '../auth';
import { blokbayRequest } from '../common/client';

export const getPayment = createAction({
  auth: blokbayAuth,
  name: 'get_payment',
  displayName: 'Get Payment',
  description: 'Gets a payment by ID: status (pending, paid, expired), amount, coin, network and blockchain transaction.',
  props: {
    payment_id: Property.ShortText({
      displayName: 'Payment ID',
      description: 'ID of the payment, for example gp_8f3k2m9x1q.',
      required: true,
    }),
  },
  async run(context) {
    return blokbayRequest({
      auth: context.auth,
      method: HttpMethod.GET,
      path: `/payments/${encodeURIComponent(String(context.propsValue.payment_id).trim())}`,
    });
  },
});
