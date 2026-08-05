// ============================================================================
// POST /api/webhooks/stripe
//
// Confirms are done client-side, so this webhook is the authoritative source
// of truth for whether an order actually got paid — never trust a client
// redirect alone to mark an order PAID. Verifies the Stripe signature before
// touching anything, so this endpoint can't be spoofed by a POST that merely
// resembles a Stripe event.
// ============================================================================

import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const signature = req.headers.get("stripe-signature");
  const rawBody = await req.text();

  if (!signature || !process.env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "Missing webhook signature" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      rawBody,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET,
    );
  } catch (err) {
    console.error("[stripe webhook] signature verification failed", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  switch (event.type) {
    case "payment_intent.succeeded": {
      const intent = event.data.object as Stripe.PaymentIntent;
      await prisma.order.updateMany({
        where: { stripePaymentIntentId: intent.id, status: "PENDING" },
        data: { status: "PAID" },
      });
      break;
    }

    case "payment_intent.payment_failed":
    case "payment_intent.canceled": {
      const intent = event.data.object as Stripe.PaymentIntent;
      const order = await prisma.order.findUnique({
        where: { stripePaymentIntentId: intent.id },
        include: { items: true },
      });

      if (order && order.status === "PENDING") {
        // Release the stock that was provisionally reserved at checkout.
        await prisma.$transaction([
          prisma.order.update({
            where: { id: order.id },
            data: { status: "CANCELLED" },
          }),
          ...order.items.map((item) =>
            prisma.product.update({
              where: { id: item.productId },
              data: { stockQuantity: { increment: item.quantity } },
            }),
          ),
        ]);
      }
      break;
    }

    default:
      // Unhandled event types are intentionally ignored, not errored.
      break;
  }

  return NextResponse.json({ received: true });
}
