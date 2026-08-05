"use client";

// ============================================================================
// CartDrawer — slide-over panel
// Reads/writes the persistent Zustand cart store. Estimated tax/shipping are
// computed client-side for display only; the API route recomputes the
// authoritative total from live server-side prices before charging anything.
// ============================================================================

import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { formatPrice, cn } from "@/lib/utils";
import { useCartStore } from "@/store/cartStore";

const TAX_RATE = 0.0825; // local sales tax — surface real rate from address in production
const FREE_SHIPPING_THRESHOLD_CENTS = 7500;
const FLAT_SHIPPING_CENTS = 599;

export default function CartDrawer() {
  const isOpen = useCartStore((s) => s.isOpen);
  const closeCart = useCartStore((s) => s.closeCart);
  const items = useCartStore((s) => s.items);
  const incrementItem = useCartStore((s) => s.incrementItem);
  const decrementItem = useCartStore((s) => s.decrementItem);
  const removeItem = useCartStore((s) => s.removeItem);
  const subtotalCents = useCartStore((s) => s.subtotalCents());

  const shippingCents =
    items.length === 0 || subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS
      ? 0
      : FLAT_SHIPPING_CENTS;
  const taxCents = Math.round(subtotalCents * TAX_RATE);
  const totalCents = subtotalCents + shippingCents + taxCents;

  return (
    <>
      {/* Backdrop */}
      <div
        className={cn(
          "fixed inset-0 z-50 bg-stone-900/40 transition-opacity",
          isOpen ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={closeCart}
        aria-hidden="true"
      />

      {/* Panel */}
      <aside
        className={cn(
          "fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col bg-[#FAF7F2] shadow-2xl transition-transform duration-300",
          isOpen ? "translate-x-0" : "translate-x-full",
        )}
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-900/10 px-6 py-4">
          <h2 className="flex items-center gap-2 font-serif text-lg font-semibold text-stone-900">
            <ShoppingBag className="h-5 w-5" /> Your cart
          </h2>
          <button onClick={closeCart} aria-label="Close cart">
            <X className="h-5 w-5 text-stone-500" />
          </button>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <ShoppingBag className="mb-3 h-10 w-10 text-stone-300" />
              <p className="font-serif text-base text-stone-700">Your cart is empty.</p>
              <p className="mt-1 text-sm text-stone-500">
                Add something from the shop floor to see it here.
              </p>
              <Link
                href="/shop"
                onClick={closeCart}
                className="mt-4 rounded-sm bg-stone-900 px-4 py-2 text-sm font-semibold text-white hover:bg-[#1F3D2E]"
              >
                Browse products
              </Link>
            </div>
          ) : (
            <ul className="space-y-4">
              {items.map((item) => (
                <li key={item.productId} className="flex gap-3">
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-sm bg-white">
                    {item.image ? (
                      <Image src={item.image} alt={item.name} fill className="object-cover" />
                    ) : null}
                  </div>

                  <div className="flex flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/product/${item.slug}`}
                        onClick={closeCart}
                        className="line-clamp-2 text-sm font-medium text-stone-900 hover:underline"
                      >
                        {item.name}
                      </Link>
                      <button
                        onClick={() => removeItem(item.productId)}
                        aria-label={`Remove ${item.name}`}
                        className="text-stone-400 hover:text-[#C7622A]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <p className="mt-0.5 font-mono text-xs text-stone-400">{item.sku}</p>

                    <div className="mt-auto flex items-center justify-between pt-2">
                      <div className="flex items-center rounded-sm border border-stone-900/15">
                        <button
                          onClick={() => decrementItem(item.productId)}
                          aria-label="Decrease quantity"
                          className="p-1.5 hover:bg-stone-100"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-[2ch] text-center font-mono text-sm">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => incrementItem(item.productId)}
                          aria-label="Increase quantity"
                          disabled={item.quantity >= item.stockQuantity}
                          className="p-1.5 hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <span className="font-mono text-sm font-semibold text-stone-900">
                        {formatPrice(item.priceCents * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer summary + checkout CTA */}
        {items.length > 0 && (
          <div className="border-t border-stone-900/10 px-6 py-5">
            <dl className="space-y-1.5 text-sm text-stone-600">
              <div className="flex justify-between">
                <dt>Subtotal</dt>
                <dd className="font-mono">{formatPrice(subtotalCents)}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Estimated shipping</dt>
                <dd className="font-mono">
                  {shippingCents === 0 ? "Free" : formatPrice(shippingCents)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt>Estimated tax</dt>
                <dd className="font-mono">{formatPrice(taxCents)}</dd>
              </div>
              <div className="mt-2 flex justify-between border-t border-stone-900/10 pt-2 text-base font-semibold text-stone-900">
                <dt>Total</dt>
                <dd className="font-mono">{formatPrice(totalCents)}</dd>
              </div>
            </dl>

            <Link
              href="/checkout"
              onClick={closeCart}
              className="mt-4 block w-full rounded-sm bg-[#1F3D2E] py-3 text-center text-sm font-semibold text-white transition hover:bg-[#16291F]"
            >
              Checkout
            </Link>
            <p className="mt-2 text-center text-xs text-stone-400">
              Free shipping over {formatPrice(FREE_SHIPPING_THRESHOLD_CENTS)}
            </p>
          </div>
        )}
      </aside>
    </>
  );
}
