# الرمق | RAMAQ — Storefront

Arabic/English luxury storefront (RTL/LTR) with dark mode, WhatsApp checkout, and loyalty points. Content is loaded only from the admin backend — empty sections show clean empty states.

## Run

```bash
npm install
npm run dev
npm run build
npm run preview
```

## Environment

Copy `.env.example` → `.env`:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY` (publishable/anon key)
- `VITE_WHATSAPP_NUMBER` (default `0910594676`)

Never show technical backend jargon in the UI.

## Features

- Dark mode by default (toggle + `localStorage` preference)
- Arabic RTL ↔ English LTR language switch (auto-translate for admin Arabic copy)
- Products, offers, about, social links, discount codes, loyalty from admin tables
- Cart-only checkout with Libya delivery zones + WhatsApp order message
- Loyalty phone/points cached in `localStorage` and synced with `loyalty_balances` + `loyalty_ledger` (Realtime)

## Loyalty migration

If `loyalty_balances` is missing in Supabase, run:

`supabase/migrations/20261212_loyalty_balances.sql`

Then enable Realtime for `loyalty_balances` and `loyalty_ledger` if not already published.

## Tables read

`site_settings`, `products`, `categories`, `offers`, `social_links`, `discount_codes`, `loyalty_settings`, `loyalty_balances`, `loyalty_ledger`, `libya_delivery_zones`, `orders`
