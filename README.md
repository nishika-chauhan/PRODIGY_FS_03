# Foothill Supply Co. — E-Commerce Platform

A full-stack storefront for a local retail store: Next.js 14 (App Router),
TypeScript (strict), Tailwind CSS, Prisma/PostgreSQL, Zustand, React Hook
Form + Zod, and Stripe.

## Design language

"Supply-counter": a warm pine/rust/stone palette, a slab-serif wordmark
(Fraunces) paired with quiet body text (Inter), and monospace (IBM Plex Mono)
used for prices, SKUs, and search — like a hardware-store inventory ticket.
Product prices render as a small rotated "swing tag" that straightens on
hover. Corners are `rounded-sm`, not the generic `rounded-2xl` default, and
hairline borders replace heavy drop shadows throughout.

## Getting started

```bash
npm install
cp .env.example .env        # fill in DATABASE_URL, Stripe keys, NextAuth secret
npx prisma migrate dev --name init   # creates tables from prisma/schema.prisma
npx prisma db seed                   # populates categories/products/sample reviews
npm run dev
```

Open http://localhost:3000. The storefront reads from `lib/data.ts`, which
queries Postgres through Prisma — there's no mock data in the request path
anymore. `lib/mock-data.ts` still exists as a fixture for tests/Storybook
that shouldn't need a live database, but no page imports it.

To inspect/edit data directly: `npx prisma studio`.

### Stripe webhook (local dev)

```bash
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

Copy the printed `whsec_...` into `STRIPE_WEBHOOK_SECRET`.

## Project structure

```
app/
  page.tsx                       Home / landing
  shop/page.tsx                  Catalog grid (filters, sort, search)
  product/[slug]/page.tsx        Product detail (tabs: description/specs/reviews)
  checkout/page.tsx              Address + Stripe payment flow
  order-confirmation/page.tsx    Tracking ID + order summary
  api/
    checkout/route.ts            Validates, re-prices, creates PaymentIntent + Order
    webhooks/stripe/route.ts     Marks orders PAID / releases stock on failure
    orders/[orderNumber]/route.ts
    products/[productId]/reviews/route.ts
components/                      Navbar, ProductCard, ProductGrid, CartDrawer, ...
lib/                              validations.ts (Zod), prisma.ts, stripe.ts, utils.ts
store/cartStore.ts               Persistent Zustand cart
prisma/schema.prisma             User, Product, Category, Order, OrderItem, Review, ...
types/index.ts                   Shared TS interfaces
middleware.ts                    Edge rate limiting + header hardening
```

## Security notes

- **Every** user input (checkout, address, review, search/filter query) is
  parsed through a Zod schema in `lib/validations.ts` before touching
  business logic — this is the app's primary XSS/injection defense, on top
  of Prisma's parameterized queries (which already prevent SQL injection by
  construction).
- **Checkout never trusts client-supplied prices.** `/api/checkout` re-fetches
  every product from the database and recomputes the subtotal/tax/shipping/
  total itself; the client can only specify product IDs and quantities.
- **Card data never touches this server.** Stripe Elements collects and
  tokenizes card details entirely client-side; the server only ever creates
  a PaymentIntent and reads its status. This keeps PCI-DSS scope at SAQ A.
- **Two-layer rate limiting**: a coarse per-IP limit in `middleware.ts` at
  the edge, plus a tighter limit on the checkout and review routes
  specifically (`lib/utils.ts#rateLimit`). Swap the in-memory Map for
  Redis/Upstash before running multiple server instances.
- **Order confirmation is unauthenticated but unguessable-ish** via a
  structured order number — harden further in production with a signed
  token or session check before returning order details.
- Security headers (CSP, X-Frame-Options, etc.) are set globally in
  `next.config.js`, with a CSP carve-out only for Stripe's hosted frames.

## What's stubbed vs. production-ready

- **Payment flow** is architecturally complete (create → client-confirm →
  webhook-finalize) but `StripePaymentForm`'s success handler short-circuits
  to the confirmation page for demo purposes instead of calling
  `stripe.confirmPayment`. Wire that call in once you have live keys.
- **Auth** (`NextAuth.js`) is modeled in the Prisma schema (`Account`,
  `Session`, `VerificationToken`) and referenced in comments, but a working
  `app/api/auth/[...nextauth]/route.ts` config is not included — add your
  chosen providers there.
- **Catalog data** is now Prisma-backed via `lib/data.ts` (`getCategories`,
  `getProducts`, `getProductBySlug`, `getProductReviews`), seeded by
  `prisma/seed.ts`. Product rating/review count are computed from the
  `Review` table at read time rather than stored redundantly.
- **Reviews** are fully wired end-to-end: `ReviewForm` posts to
  `/api/products/[productId]/reviews`, which validates with Zod and writes
  to Postgres; the product page re-fetches and renders the list server-side
  (via `router.refresh()` after a successful submit). Reviews are guest-
  authored for now — `Review.userId` is nullable, matching the guest-address
  pattern used at checkout — so `isVerifiedPurchase` is always `false` until
  auth is wired up and can be checked against real order history.
