# Blokbay piece for Activepieces

> **Decentralized crypto payment gateway** by [Blokbay](https://blokbay.com/crypto-payment-gateway): non-custodial, each payment is settled on the blockchain and goes straight to your own wallet, never to a Blokbay wallet. The 1% fee is withheld in the same transaction.

[Activepieces](https://www.activepieces.com) piece for [Blokbay](https://blokbay.com), the non-custodial crypto payment gateway: buyers pay in USDC, USDT, ETH, BTC or SOL and the funds go straight to your own wallet.

## Actions

- **Create Payment**: creates a payment (amount in USD, EUR, GBP, CHF, JPY, CAD, AUD, SGD, HKD or AED) and returns the `url` of the payment page. Optional reference, description, customer email, success and cancel URLs, Idempotency-Key.
- **Create Invoice**: creates and issues an invoice payable in USDC or USDT, with lines, taxes, due date, external reference and optional email from Blokbay.
- **Get Payment**: reads a payment by ID (status `pending`, `paid` or `expired`, coin, network, transaction).
- **Custom API Call**: any other endpoint of the Blokbay API v1.

## Triggers

- **Payment Paid**: runs when a payment is paid (`payment.paid`).
- **Invoice Paid**: runs when an invoice is paid (`invoice.paid`).

Both check the `Blokbay-Signature` header (`t=<unix>,v1=<HMAC-SHA256 of "<t>.<body>">`, 5 minutes tolerance) with your signing secret and read the object again from the API before the flow runs. Other event types and requests with a wrong signature are ignored.

## Setup

1. In your Blokbay dashboard open **Payments from your site** and copy the secret key (`sk_live_...`). Create a Blokbay connection in Activepieces with it.
2. For a trigger, copy the webhook URL shown in the trigger into the same dashboard section, then paste the signing secret (`whsec_...`) into the trigger. Blokbay sends one webhook URL per account.

## Install on a self-hosted Activepieces

Platform admin > Pieces > Install piece, package name `activepieces-piece-blokbay` (npm).

## Test mode

In the Blokbay dashboard ([Payments on your site](https://blokbay.com/dashboard/gateway)) turn on Test mode. It is off by default and turns off on its own after 24 hours. While it is on, the payments your site creates are test payments: the payment page says TEST, shows no address or QR code and has a "Simulate payment" button, which sends your site the usual payment.paid webhook with "test": true. No money moves and no fee is charged.

Warning: while test mode is on, real orders on your site can also be marked as paid without any payment. Turn it off before you go back to real sales.

Test mode covers the payments created with your API keys and payment links; Split payments and invoices stay real payments.

A real payment of 1 USD with USDC on Polygon or Base also stays available, for a few cents of network fee.

## Development

```
npm install
npm test     # builds dist/ and runs the tests against a local fake Blokbay API
```

API reference: https://blokbay.com/docs/api

## License

MIT
