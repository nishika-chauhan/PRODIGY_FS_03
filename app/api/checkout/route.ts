// ============================================================================
// POST /api/checkout
//
// Security-critical route handler. Order of operations matters:
//   1. Rate limit by IP to blunt scripted checkout abuse / card testing.
//   2. Parse + validate the body with Zod — reject anything malformed before
//      it touches Prisma or Stripe.
//   3. Re-price the order server-side from the database. The client's
//      subtotal is NEVER trusted — this is what stops a tampered request
//      from checking out at an attacker-chosen price.
//   4. Verify stock for every line item; fail the whole order if any item
//      is unavailable (no partial fulfillment surprises).
//   5. Create an unconfirmed Stripe PaymentIntent for the authoritative
//      total. Card entry and confirmation happen entirely client-side via
//      Stripe Elements — raw card data never reaches this server, which is
//      what keeps the integration in PCI-DSS SAQ A scope.
//   6. Persist the Order as PENDING + OrderItems, provisionally reserve
//      stock, and return the client secret for the frontend to confirm
//      payment with. A Stripe webhook (see /api/webhooks/stripe) flips the
//      order to PAID — or releases the stock reservation on failure — since
//      confirmation can happen after this request has already returned
//      (3-D Secure, delayed payment methods, etc).
// ============================================================================

import { NextRequest, NextResponse } from "next/server";
import { checkoutSchema } from "@/lib/validations";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import { rateLimit, generateOrderNumber } from "@/lib/utils";

const TAX_RATE = 0.0825;
const FREE_SHIPPING_THRESHOLD_CENTS = 7500;
const FLAT_SHIPPING_CENTS = 599;

export async function POST(req: NextRequest) {
  // ---- 1. Rate limit -------------------------------------------------------
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const { ok, resetAt } = rateLimit(`checkout:${ip}`, 8, 60_000);
  if (!ok) {
    return NextResponse.json(
      { error: "Too many checkout attempts. Please wait a moment and try again." },
      { status: 429, headers: { "Retry-After": String(Math.ceil((resetAt - Date.now()) / 1000)) } },
    );
  }

  // ---- 2. Parse + validate ---------------------------------------------------
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Malformed request body" }, { status: 400 });
  }

  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 422 },
    );
  }
  const input = parsed.data;

  try {
    // ---- 3. Re-price server-side --------------------------------------------
    const productIds = input.items.map((i) => i.productId);
    const products = await prisma.product.findMany({
      where: { id: { in: productIds }, isArchived: false },
    });

    const productMap = new Map(products.map((p) => [p.id, p]));

    // ---- 4. Stock + existence check -----------------------------------------
    const unavailable: { productId: string; reason: string }[] = [];
    let subtotalCents = 0;

    for (const line of input.items) {
      const product = productMap.get(line.productId);
      if (!product) {
        unavailable.push({ productId: line.productId, reason: "No longer available" });
        continue;
      }
      if (product.stockQuantity < line.quantity) {
        unavailable.push({
          productId: line.productId,
          reason: `Only ${product.stockQuantity} left in stock`,
        });
        continue;
      }
      subtotalCents += product.priceCents * line.quantity;
    }

    if (unavailable.length > 0) {
      return NextResponse.json(
        { error: "Some items in your cart changed availability", unavailable },
        { status: 409 },
      );
    }

    const shippingCents =
      input.fulfillmentMethod === "PICKUP" || subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS
        ? 0
        : FLAT_SHIPPING_CENTS;
    const taxCents = Math.round(subtotalCents * TAX_RATE);
    const totalCents = subtotalCents + shippingCents + taxCents;

    if (totalCents <= 0) {
      return NextResponse.json({ error: "Order total must be greater than zero" }, { status: 400 });
    }

    // ---- 5. Stripe PaymentIntent (created, not yet confirmed) ----------------
    const orderNumber = generateOrderNumber();

    const paymentIntent = await stripe.paymentIntents.create({
      amount: totalCents,
      currency: "usd",
      automatic_payment_methods: { enabled: true },
      receipt_email: input.email,
      metadata: { source: "foothill-supply-checkout", orderNumber },
    });

    // ---- 6. Persist order (PENDING) + reserve stock (transactional) ----------

    const order = await prisma.$transaction(async (tx) => {
      let addressId: string | undefined;
      if (input.fulfillmentMethod === "SHIPPING" && input.shippingAddress) {
        const created = await tx.address.create({
          data: {
            fullName: input.shippingAddress.fullName,
            line1: input.shippingAddress.line1,
            line2: input.shippingAddress.line2 || null,
            city: input.shippingAddress.city,
            state: input.shippingAddress.state,
            postalCode: input.shippingAddress.postalCode,
            country: input.shippingAddress.country,
            phone: input.shippingAddress.phone,
            // Guest checkout: address isn't tied to a user account.
            // (Swap in the session's user id here once auth is wired up.)
          },
        }).catch(() => null);
        addressId = created?.id;
      }

      const newOrder = await tx.order.create({
        data: {
          orderNumber,
          guestEmail: input.email,
          status: "PENDING",
          fulfillmentMethod: input.fulfillmentMethod,
          subtotalCents,
          taxCents,
          shippingCents,
          totalCents,
          addressId,
          stripePaymentIntentId: paymentIntent.id,
          stripeClientSecret: paymentIntent.client_secret,
          items: {
            create: input.items.map((line) => {
              const product = productMap.get(line.productId)!;
              return {
                productId: product.id,
                productName: product.name,
                unitPriceCents: product.priceCents,
                quantity: line.quantity,
              };
            }),
          },
        },
        include: { items: true },
      });

      for (const line of input.items) {
        await tx.product.update({
          where: { id: line.productId },
          data: { stockQuantity: { decrement: line.quantity } },
        });
      }

      return newOrder;
    });

    return NextResponse.json({
      orderNumber: order.orderNumber,
      status: order.status,
      totalCents: order.totalCents,
      clientSecret: paymentIntent.client_secret,
    });
  } catch (err) {
    console.error("[checkout] unexpected error", err);
    return NextResponse.json(
      { error: "Something went wrong processing your order. You have not been charged twice." },
      { status: 500 },
    );
  }
}
