# Lumina Store

Lumina Store is a skincare e-commerce store built for customers in Pakistan. Prices are shown in Pakistani Rupees (PKR), and customers can pay by Cash on Delivery (COD) or by advance payment through JazzCash, Easypaisa or bank transfer.

Built by **MOHSIN MOHX** (Mohsin Digital).

## Features

### Storefront
- Home page with hero slides, offer bar and category sections
- Shop page, category pages and product detail pages with product variants
- Shopping bag (cart) and wishlist
- Product reviews
- Journal and customer support pages
- Installable as a mobile app (PWA) with an "add to home screen" guide

### Checkout and orders
- Checkout with Cash on Delivery or advance payment (JazzCash / Easypaisa / bank), with payment instructions shown to the customer
- Coupon codes and discounts
- Delivery fees by city, with free delivery above a set order amount
- Order tracking page
- Customer accounts: sign up, sign in, view past orders, and password reset with an emailed code

### Admin desk (`/admin`)
- Password-protected dashboard for managing the store
- Edit products, categories, stock, hero slides, logo and store settings
- Manage orders and order status, coupons, reviews, support tickets and returns
- Changes are saved to the database so every visitor sees the updated store

### Email
- Store emails (such as order details and password reset codes) are sent through Resend

## Tech stack

- [TanStack Start](https://tanstack.com/start) and [TanStack Router](https://tanstack.com/router) on React 19
- TypeScript
- Vite and Nitro
- Tailwind CSS 4
- Zustand for client state
- Better Auth for authentication
- Neon Postgres (`pg`) in production, with PGLite as a local fallback
- Deployed on Vercel

## Project structure

```
src/
  routes/        Pages: home, shop, category, product, checkout, track, account, support, journal, admin
  components/    UI components (product card, admin desk, layout)
  lib/           Store state, catalog, database, auth and helpers
  styles.css     Global styles
server/          Server middleware (PWA manifest and install page)
migrations/      SQL migrations for the store tables
public/          Static files, product images and icons
scripts/         Build, migration and preview helper scripts
app-env.json     Build flag for the auth setting
```

## Getting started

### Requirements
- Node.js 22 or newer
- npm

### Install

```bash
npm install
```

### Run the development server

```bash
npm run dev
```

The app runs at http://localhost:8080.

### Build for production

```bash
npm run build
```

The build also runs `npm run db:migrate`. Migrations are applied only when `DATABASE_URL` is set; otherwise they are skipped.

### Preview the production build

```bash
npm run preview
```

## Environment variables

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | Neon Postgres connection string |
| `ADMIN_EMAIL` | Admin desk login email |
| `ADMIN_PASSWORD` | Admin desk login password |

Keep these in a local `.env` file or in the Vercel project settings. Never commit `.env` files.

## Other scripts

| Command | Description |
| --- | --- |
| `npm run typecheck` | Type-check the project with TypeScript |
| `npm run lint` | Run ESLint |
| `npm run format` | Format files with Prettier |
| `npm test` | Run the test suite |
| `npm run check:auth` | Check that the dev server and build use the same auth setting |
| `npm run db:migrate` | Apply pending database migrations |

## Deployment

The project is deployed on Vercel. `vercel.json` sets the install command, and the build runs `npm run build`.

## License

© 2026 Mohsin Ali (MOHSIN MOHX). Released under the [MIT License](LICENSE).
