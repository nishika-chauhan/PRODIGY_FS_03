// ============================================================================
// Stripe SDK initializers
// Server-side secret key never leaves this file; the client only ever sees
// the publishable key and short-lived client secrets returned by our own API.
// ============================================================================

import Stripe from "stripe";
import { loadStripe, type Stripe as StripeClient } from "@stripe/stripe-js";

// --- Server ---
if (!process.env.STRIPE_SECRET_KEY) {
  // Fail fast in development rather than silently no-op-ing payments.
  console.warn("STRIPE_SECRET_KEY is not set — payment routes will fail.");
}

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY ?? "", {
  apiVersion: "2024-06-20",
  typescript: true,
});

// --- Client ---
let stripePromise: Promise<StripeClient | null>;

export function getStripeClient() {
  if (!stripePromise) {
    stripePromise = loadStripe(
      process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? "",
    );
  }
  return stripePromise;
}
