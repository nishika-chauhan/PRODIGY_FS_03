"use client";

// ============================================================================
// /checkout
//
// Two-stage flow in a single page:
//   Stage 1 — "details": email, fulfillment method, and (if shipping)
//   address, validated with React Hook Form + Zod before anything is sent
//   to the server.
//   Stage 2 — "payment": once /api/checkout returns a PaymentIntent
//   clientSecret, we mount Stripe Elements and let the customer enter card
//   details directly into Stripe's hosted fields.
// ============================================================================

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, MapPin, Package, ShieldCheck, Truck } from "lucide-react";
import { addressSchema } from "@/lib/validations";
import { cn, formatPrice } from "@/lib/utils";
import { useCartStore } from "@/store/cartStore";
import StripePaymentForm from "@/components/StripePaymentForm";

const TAX_RATE = 0.0825;
const FREE_SHIPPING_THRESHOLD_CENTS = 7500;
const FLAT_SHIPPING_CENTS = 599;

const detailsSchema = z
  .object({
    email: z.string().trim().email("Enter a valid email address"),
    fulfillmentMethod: z.enum(["PICKUP", "SHIPPING"]),
    address: addressSchema.optional(),
  })
  .refine(
    (data) => data.fulfillmentMethod === "PICKUP" || !!data.address,
    { message: "Shipping address is required", path: ["address"] },
  );

type DetailsForm = z.infer<typeof detailsSchema>;

export default function CheckoutPage() {
  const router = useRouter();
  const items = useCartStore((s) => s.items);
  const subtotalCents = useCartStore((s) => s.subtotalCents());
  const clearCart = useCartStore((s) => s.clearCart);

  const [stage, setStage] = useState<"details" | "payment">("details");
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [orderNumber, setOrderNumber] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<DetailsForm>({
    resolver: zodResolver(detailsSchema),
    defaultValues: { fulfillmentMethod: "SHIPPING" },
  });

  const fulfillmentMethod = watch("fulfillmentMethod");

  const shippingCents =
    fulfillmentMethod === "PICKUP" || subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS
      ? 0
      : FLAT_SHIPPING_CENTS;
  const taxCents = Math.round(subtotalCents * TAX_RATE);
  const totalCents = subtotalCents + shippingCents + taxCents;

  const canCheckout = items.length > 0;

  async function onSubmitDetails(data: DetailsForm) {
    setServerError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: data.email,
          fulfillmentMethod: data.fulfillmentMethod,
          shippingAddress: data.fulfillmentMethod === "SHIPPING" ? data.address : undefined,
          items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        }),
      });

      const json = await res.json();

      if (!res.ok) {
        setServerError(json.error ?? "Something went wrong. Please try again.");
        return;
      }

      setClientSecret(json.clientSecret);
      setOrderNumber(json.orderNumber);
      setStage("payment");
    } catch {
      setServerError("Network error — please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePaymentMethodReady() {
    // In a full implementation this calls stripe.confirmPayment({ elements,
    // clientSecret, confirmParams: { return_url } }) and lets Stripe handle
    // any 3DS challenge. On success, the /api/webhooks/stripe handler marks
    // the order PAID; we optimistically route to the confirmation screen.
    clearCart();
    router.push(`/order-confirmation?order=${orderNumber}`);
  }

  const summaryItems = useMemo(() => items, [items]);

  if (!canCheckout && stage === "details") {
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center px-6 py-24 text-center">
        <Package className="mb-4 h-10 w-10 text-stone-300" />
        <h1 className="font-serif text-2xl font-semibold text-stone-900">
          Your cart is empty
        </h1>
        <p className="mt-2 text-sm text-stone-500">
          Add a few things from the shop floor before checking out.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-6 py-10 lg:grid-cols-[1fr_380px]">
      {/* Left column — form */}
      <div>
        <h1 className="mb-6 font-serif text-3xl font-semibold text-stone-900">Checkout</h1>

        {/* Stepper */}
        <ol className="mb-8 flex items-center gap-3 text-sm font-medium text-stone-400">
          <li className={cn(stage === "details" && "text-[#1F3D2E]")}>1. Details</li>
          <li className="h-px w-8 bg-stone-300" />
          <li className={cn(stage === "payment" && "text-[#1F3D2E]")}>2. Payment</li>
        </ol>

        {stage === "details" && (
          <form onSubmit={handleSubmit(onSubmitDetails)} className="space-y-8">
            <section>
              <label className="mb-1.5 block text-sm font-medium text-stone-700">
                Email for your receipt
              </label>
              <input
                type="email"
                {...register("email")}
                className="w-full rounded-sm border border-stone-900/15 px-3 py-2.5 text-sm focus:border-[#1F3D2E] focus:outline-none focus:ring-1 focus:ring-[#1F3D2E]"
                placeholder="you@example.com"
              />
              {errors.email && (
                <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
              )}
            </section>

            <section>
              <h2 className="mb-3 text-sm font-medium text-stone-700">Fulfillment</h2>
              <div className="grid grid-cols-2 gap-3">
                <label
                  className={cn(
                    "flex cursor-pointer flex-col gap-1 rounded-sm border p-4 text-sm transition",
                    fulfillmentMethod === "SHIPPING"
                      ? "border-[#1F3D2E] bg-[#1F3D2E]/5"
                      : "border-stone-900/15",
                  )}
                >
                  <input
                    type="radio"
                    value="SHIPPING"
                    {...register("fulfillmentMethod")}
                    className="sr-only"
                  />
                  <Truck className="h-4 w-4" />
                  <span className="font-medium">Ship it</span>
                  <span className="text-xs text-stone-500">
                    {formatPrice(FLAT_SHIPPING_CENTS)}, free over{" "}
                    {formatPrice(FREE_SHIPPING_THRESHOLD_CENTS)}
                  </span>
                </label>

                <label
                  className={cn(
                    "flex cursor-pointer flex-col gap-1 rounded-sm border p-4 text-sm transition",
                    fulfillmentMethod === "PICKUP"
                      ? "border-[#1F3D2E] bg-[#1F3D2E]/5"
                      : "border-stone-900/15",
                  )}
                >
                  <input
                    type="radio"
                    value="PICKUP"
                    {...register("fulfillmentMethod")}
                    className="sr-only"
                  />
                  <MapPin className="h-4 w-4" />
                  <span className="font-medium">Local pickup</span>
                  <span className="text-xs text-stone-500">Free — ready in 2 hours</span>
                </label>
              </div>
            </section>

            {fulfillmentMethod === "SHIPPING" && (
              <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <h2 className="col-span-full text-sm font-medium text-stone-700">
                  Shipping address
                </h2>

                <Field label="Full name" error={errors.address?.fullName?.message}>
                  <input {...register("address.fullName")} className={inputClass} />
                </Field>
                <Field label="Phone" error={errors.address?.phone?.message}>
                  <input {...register("address.phone")} className={inputClass} />
                </Field>
                <Field
                  label="Address line 1"
                  error={errors.address?.line1?.message}
                  full
                >
                  <input {...register("address.line1")} className={inputClass} />
                </Field>
                <Field label="Address line 2 (optional)" full>
                  <input {...register("address.line2")} className={inputClass} />
                </Field>
                <Field label="City" error={errors.address?.city?.message}>
                  <input {...register("address.city")} className={inputClass} />
                </Field>
                <Field label="State" error={errors.address?.state?.message}>
                  <input {...register("address.state")} className={inputClass} />
                </Field>
                <Field label="Postal code" error={errors.address?.postalCode?.message}>
                  <input {...register("address.postalCode")} className={inputClass} />
                </Field>
                <Field label="Country">
                  <input
                    {...register("address.country")}
                    defaultValue="US"
                    className={inputClass}
                  />
                </Field>
              </section>
            )}

            {serverError && (
              <p role="alert" className="text-sm font-medium text-red-600">
                {serverError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-sm bg-stone-900 py-3 text-sm font-semibold text-white transition hover:bg-[#1F3D2E] disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Preparing order…
                </>
              ) : (
                "Continue to payment"
              )}
            </button>
          </form>
        )}

        {stage === "payment" && clientSecret && (
          <div className="max-w-md">
            <p className="mb-4 flex items-center gap-2 text-sm text-stone-500">
              <ShieldCheck className="h-4 w-4 text-[#1F3D2E]" />
              Order {orderNumber} reserved — complete payment to confirm it.
            </p>
            <StripePaymentForm
              clientSecret={clientSecret}
              isSubmitting={submitting}
              onPaymentMethodReady={handlePaymentMethodReady}
            />
          </div>
        )}
      </div>

      {/* Right column — order summary */}
      <aside className="h-fit rounded-sm border border-stone-900/10 bg-white p-6">
        <h2 className="mb-4 font-serif text-lg font-semibold text-stone-900">Order summary</h2>
        <ul className="mb-4 space-y-3">
          {summaryItems.map((item) => (
            <li key={item.productId} className="flex justify-between text-sm">
              <span className="text-stone-600">
                {item.name} <span className="text-stone-400">× {item.quantity}</span>
              </span>
              <span className="font-mono text-stone-900">
                {formatPrice(item.priceCents * item.quantity)}
              </span>
            </li>
          ))}
        </ul>
        <dl className="space-y-1.5 border-t border-stone-900/10 pt-3 text-sm text-stone-600">
          <div className="flex justify-between">
            <dt>Subtotal</dt>
            <dd className="font-mono">{formatPrice(subtotalCents)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>Shipping</dt>
            <dd className="font-mono">
              {shippingCents === 0 ? "Free" : formatPrice(shippingCents)}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt>Tax</dt>
            <dd className="font-mono">{formatPrice(taxCents)}</dd>
          </div>
          <div className="mt-2 flex justify-between border-t border-stone-900/10 pt-2 text-base font-semibold text-stone-900">
            <dt>Total</dt>
            <dd className="font-mono">{formatPrice(totalCents)}</dd>
          </div>
        </dl>
      </aside>
    </div>
  );
}

const inputClass =
  "w-full rounded-sm border border-stone-900/15 px-3 py-2.5 text-sm focus:border-[#1F3D2E] focus:outline-none focus:ring-1 focus:ring-[#1F3D2E]";

function Field({
  label,
  error,
  full,
  children,
}: {
  label: string;
  error?: string;
  full?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={full ? "sm:col-span-2" : undefined}>
      <label className="mb-1.5 block text-sm font-medium text-stone-700">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
