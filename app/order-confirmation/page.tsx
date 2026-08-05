"use client";

// ============================================================================
// /order-confirmation
// Reads the order number from the query string and fetches the order summary.
// In production this GET should be authorized (session match or a signed
// token) so order details aren't guessable by iterating order numbers.
// ============================================================================

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, Copy, Loader2, MapPin, Truck } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import type { Order } from "@/types";

export default function OrderConfirmationPage() {
  const searchParams = useSearchParams();
  const orderNumber = searchParams.get("order");

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!orderNumber) {
      setLoading(false);
      return;
    }
    fetch(`/api/orders/${orderNumber}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setOrder(data))
      .finally(() => setLoading(false));
  }, [orderNumber]);

  function copyTrackingId() {
    if (!orderNumber) return;
    navigator.clipboard.writeText(orderNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  if (!orderNumber) {
    return (
      <div className="mx-auto max-w-lg px-6 py-24 text-center">
        <p className="text-stone-600">No order reference was provided.</p>
        <Link href="/shop" className="mt-4 inline-block text-sm font-medium text-[#1F3D2E] underline">
          Back to shop
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-6 py-16">
      <div className="flex flex-col items-center text-center">
        <CheckCircle2 className="mb-4 h-12 w-12 text-[#1F3D2E]" />
        <h1 className="font-serif text-3xl font-semibold text-stone-900">
          Order confirmed
        </h1>
        <p className="mt-2 text-sm text-stone-500">
          We&apos;ve sent a receipt to your email. Here&apos;s your tracking ID:
        </p>

        <button
          onClick={copyTrackingId}
          className="mt-4 inline-flex items-center gap-2 rounded-sm border border-stone-900/15 bg-white px-4 py-2 font-mono text-sm font-semibold text-stone-900 transition hover:border-[#1F3D2E]"
        >
          {orderNumber}
          <Copy className="h-3.5 w-3.5 text-stone-400" />
          {copied && <span className="text-xs text-[#1F3D2E]">Copied</span>}
        </button>
      </div>

      {loading ? (
        <div className="mt-10 flex justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-stone-400" />
        </div>
      ) : order ? (
        <div className="mt-10 rounded-sm border border-stone-900/10 bg-white p-6">
          <div className="mb-4 flex items-center gap-2 text-sm font-medium text-stone-700">
            {order.fulfillmentMethod === "PICKUP" ? (
              <>
                <MapPin className="h-4 w-4" /> Local pickup — ready in 2 hours
              </>
            ) : (
              <>
                <Truck className="h-4 w-4" /> Shipping to your address
              </>
            )}
          </div>

          <ul className="mb-4 space-y-2">
            {order.items.map((item) => (
              <li key={item.productId} className="flex justify-between text-sm">
                <span className="text-stone-600">
                  {item.productName} × {item.quantity}
                </span>
                <span className="font-mono text-stone-900">
                  {formatPrice(item.unitPriceCents * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <div className="flex justify-between border-t border-stone-900/10 pt-3 text-base font-semibold text-stone-900">
            <span>Total paid</span>
            <span className="font-mono">{formatPrice(order.totalCents)}</span>
          </div>
        </div>
      ) : (
        <p className="mt-10 text-center text-sm text-stone-500">
          We couldn&apos;t load the order details right now, but your confirmation email has everything.
        </p>
      )}

      <div className="mt-10 text-center">
        <Link
          href="/shop"
          className="inline-block rounded-sm bg-stone-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1F3D2E]"
        >
          Continue shopping
        </Link>
      </div>
    </div>
  );
}
