import { createAction, Property } from '@activepieces/pieces-framework';
import { HttpMethod } from '@activepieces/pieces-common';
import { blokbayAuth } from '../auth';
import { blokbayRequest, CURRENCIES } from '../common/client';

export const createPayment = createAction({
  auth: blokbayAuth,
  name: 'create_payment',
  displayName: 'Create Payment',
  description: 'Creates a crypto payment and returns the URL of the Blokbay payment page to send to the buyer. Funds go straight to your wallet.',
  props: {
    amount: Property.ShortText({
      displayName: 'Amount',
      description: 'Amount in the currency, with its decimals (for example 249.90; JPY has no decimals). The equivalent must be between 1 and 1,000,000 USD.',
      required: true,
    }),
    currency: Property.StaticDropdown({
      displayName: 'Currency',
      description: 'The buyer pays the equivalent in crypto at the current rate.',
      required: true,
      defaultValue: 'USD',
      options: { options: CURRENCIES.map((c) => ({ label: c, value: c })) },
    }),
    reference: Property.ShortText({
      displayName: 'Reference',
      description: 'Your own reference, for example the order number (up to 100 characters). Returned in the payment and in webhooks.',
      required: false,
    }),
    description: Property.ShortText({
      displayName: 'Description',
      description: 'Shown to the buyer on the payment page (up to 200 characters).',
      required: false,
    }),
    customer_email: Property.ShortText({
      displayName: 'Customer Email',
      description: 'The buyer receives the receipt at this address.',
      required: false,
    }),
    url_success: Property.ShortText({
      displayName: 'Success URL',
      description: 'Where the buyer goes after paying. ?blokbay_payment=<id> is added.',
      required: false,
    }),
    url_cancel: Property.ShortText({
      displayName: 'Cancel URL',
      description: 'Where the buyer goes if they leave the payment page.',
      required: false,
    }),
    idempotency_key: Property.ShortText({
      displayName: 'Idempotency Key',
      description: 'Sending the same key again returns the payment created the first time (for example your order ID).',
      required: false,
    }),
  },
  async run(context) {
    const p = context.propsValue;
    return blokbayRequest({
      auth: context.auth,
      method: HttpMethod.POST,
      path: '/payments',
      idempotencyKey: p.idempotency_key ?? undefined,
      body: {
        amount: String(p.amount).trim(),
        currency: p.currency,
        reference: p.reference,
        description: p.description,
        customer_email: p.customer_email,
        url_success: p.url_success,
        url_cancel: p.url_cancel,
      },
    });
  },
});
