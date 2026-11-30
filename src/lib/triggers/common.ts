import { createTrigger, Property, TriggerStrategy } from '@activepieces/pieces-framework';
import { HttpMethod } from '@activepieces/pieces-common';
import { blokbayAuth } from '../auth';
import { blokbayRequest, headerOf, rawBodyOf, verifySignature } from '../common/client';

const instructions = `
In your Blokbay dashboard open **Payments from your site** and set the webhook URL to:
\`\`\`text
{{webhookUrl}}
\`\`\`
Then copy the signing secret (starts with \`whsec_\`) into **Webhook Signing Secret**. Blokbay sends one webhook URL per account.
`;

/** Webhook trigger for one Blokbay event type; the object is read again from the API before the flow runs. */
export function blokbayWebhookTrigger(opts: {
  name: string;
  displayName: string;
  description: string;
  eventType: string;
  path: (id: string) => string;
  sampleData: Record<string, unknown>;
}) {
  return createTrigger({
    auth: blokbayAuth,
    name: opts.name,
    displayName: opts.displayName,
    description: opts.description,
    type: TriggerStrategy.WEBHOOK,
    props: {
      instructions: Property.MarkDown({ value: instructions }),
      signing_secret: Property.ShortText({
        displayName: 'Webhook Signing Secret',
        description: 'Used to check the Blokbay-Signature header of every request.',
        required: true,
      }),
    },
    sampleData: opts.sampleData,
    async onEnable() {
      // The webhook URL is set once in the Blokbay dashboard.
    },
    async onDisable() {
      // Nothing to remove on Blokbay.
    },
    async run(context) {
      const payload = context.payload;
      const raw = rawBodyOf(payload);
      if (!verifySignature(raw, headerOf(payload.headers, 'blokbay-signature'), String(context.propsValue.signing_secret ?? ''))) {
        return [];
      }
      const event = (typeof payload.body === 'object' && payload.body ? payload.body : JSON.parse(raw)) as {
        id?: string;
        type?: string;
        data?: { id?: string };
      };
      if (event.type !== opts.eventType || !event.data?.id) return [];
      const object = await blokbayRequest({ auth: context.auth, method: HttpMethod.GET, path: opts.path(event.data.id) });
      return [{ ...object, event_id: event.id }];
    },
  });
}
