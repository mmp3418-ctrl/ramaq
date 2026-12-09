# رمق | RAMAQ — Storefront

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

- Light / Dark theme (`localStorage`)
- Arabic RTL ↔ English LTR language switch
- Products, offers, about, social links, discount codes, loyalty from admin tables
- Cart + direct WhatsApp order flows
- Loyalty redeem using `min_redeem_points` + `lyd_per_100_points`

## Tables read

`site_settings`, `products`, `offers`, `social_links`, `discount_codes`, `loyalty_settings`, `loyalty_ledger`
