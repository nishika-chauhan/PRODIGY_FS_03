"use client";

// ============================================================================
// StripePaymentForm
// Thin wrapper around Stripe's PaymentElement. Card data is entered into
// Stripe's own iframe-hosted fields and tokenized client-side — this
// component and the rest of the app never see raw card numbers, which is
// what keeps the integration in PCI-DSS SAQ A scope.
// ============================================================================

import { useState } from "react";
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import type { StripeElementsOptions } from "@stripe/stripe-js";
import { Loader2, Lock } from "lucide-react";
import { getStripeClient } from "@/lib/stripe";

interface StripePaymentFormProps {
  clientSecret: string;
  onPaymentMethodReady: (paymentMethodId: string) => Promise<void> | void;
  isSubmitting: boolean;
}

const elementsAppearance: StripeElementsOptions["appearance"] = {
  theme: "stripe",
  variables: {
    colorPrimary: "#1F3D2E",
    colorBackground: "#ffffff",
    colorText: "#1c1917",
    fontFamily: "Inter, system-ui, sans-serif",
    borderRadius: "2px",
  },
};

export default function StripePaymentForm({
  clientSecret,
  onPaymentMethodReady,
  isSubmitting,
}: StripePaymentFormProps) {
  const options: StripeElementsOptions = {
    clientSecret,
    appearance: elementsAppearance,
  };

  return (
    <Elements stripe={getStripeClient()} options={options}>
      <InnerForm onPaymentMethodReady={onPaymentMethodReady} isSubmitting={isSubmitting} />
    </Elements>
  );
}

function InnerForm({
  onPaymentMethodReady,
  isSubmitting,
}: Omit<StripePaymentFormProps, "clientSecret">) {
  const stripe = useStripe();
  const elements = useElements();
  const [error, setError] = useState<string | null>(null);
  const [localSubmitting, setLocalSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!stripe || !elements) return;

    setError(null);
    setLocalSubmitting(true);

    // Validate + tokenize the card fields into a PaymentMethod. This call
    // happens entirely inside Stripe.js — no card data is serialized into
    // our own request payloads.
    const { error: submitError } = await elements.submit();
    if (submitError) {
      setError(submitError.message ?? "Check your card details and try again.");
      setLocalSubmitting(false);
      return;
    }

    const { error: pmError, paymentMethod } = await stripe.createPaymentMethod({
      elements,
    });

    if (pmError || !paymentMethod) {
      setError(pmError?.message ?? "Could not process card details.");
      setLocalSubmitting(false);
      return;
    }

    await onPaymentMethodReady(paymentMethod.id);
    setLocalSubmitting(false);
  }

  const busy = isSubmitting || localSubmitting;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <PaymentElement options={{ layout: "tabs" }} />

      {error && (
        <p role="alert" className="text-sm font-medium text-red-600">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={!stripe || busy}
        className="flex w-full items-center justify-center gap-2 rounded-sm bg-[#1F3D2E] py-3 text-sm font-semibold text-white transition hover:bg-[#16291F] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {busy ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Processing…
          </>
        ) : (
          <>
            <Lock className="h-4 w-4" /> Pay securely
          </>
        )}
      </button>

      <p className="flex items-center justify-center gap-1.5 text-xs text-stone-400">
        <Lock className="h-3 w-3" /> Payments are encrypted and processed by Stripe.
        Foothill Supply Co. never sees or stores your card number.
      </p>
    </form>
  );
}
