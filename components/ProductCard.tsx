"use client";

// ============================================================================
// ProductCard
// Signature element: the price renders as a die-cut "swing tag" — a small
// rotated card with a punched hole — the kind of price ticket you'd find
// hand-tied to gear on a hardware-store shelf. It straightens up on hover.
// ============================================================================

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, MapPin, Plus } from "lucide-react";
import { cn, formatPrice } from "@/lib/utils";
import { useCartStore } from "@/store/cartStore";
import type { Product } from "@/types";

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const [justAdded, setJustAdded] = useState(false);
  const addItem = useCartStore((s) => s.addItem);

  const inStock = product.stockQuantity > 0;
  const onSale =
    !!product.compareAtCents && product.compareAtCents > product.priceCents;

  function handleAddToCart(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!inStock) return;

    addItem({
      productId: product.id,
      name: product.name,
      slug: product.slug,
      priceCents: product.priceCents,
      image: product.images[0] ?? "",
      stockQuantity: product.stockQuantity,
      sku: product.sku,
    });

    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1400);
  }

  return (
    <Link
      href={`/product/${product.slug}`}
      className="group relative flex flex-col overflow-hidden rounded-sm border border-stone-900/10 bg-white transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-stone-900/5"
    >
      {/* Image */}
      <div className="relative aspect-square w-full overflow-hidden bg-[#F4F1EA]">
        {product.images[0] ? (
          <Image
            src={product.images[0]}
            alt={product.name}
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
            className="object-cover transition duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-stone-300">
            No image
          </div>
        )}

        {/* Badges */}
        <div className="absolute left-2 top-2 flex flex-col gap-1.5">
          {onSale && (
            <span className="rounded-sm bg-[#C7622A] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-white">
              Sale
            </span>
          )}
          {product.isLocalPickup && (
            <span className="inline-flex items-center gap-1 rounded-sm bg-[#1F3D2E]/90 px-2 py-0.5 text-[11px] font-medium text-white">
              <MapPin className="h-3 w-3" /> Local pickup
            </span>
          )}
        </div>

        {/* Swing tag price */}
        <div
          className={cn(
            "absolute bottom-2 right-2 flex items-center gap-1 rounded-sm border border-stone-900/15 bg-[#FAF7F2] px-2.5 py-1.5 shadow-sm shadow-stone-900/10 transition-transform duration-300",
            "rotate-[-4deg] group-hover:rotate-0",
          )}
        >
          <span className="h-1.5 w-1.5 rounded-full border border-stone-900/30" />
          <span className="font-mono text-sm font-semibold text-stone-900">
            {formatPrice(product.priceCents, product.currency)}
          </span>
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="font-mono text-[11px] uppercase tracking-widest text-stone-400">
          {product.category.name}
        </p>
        <h3 className="line-clamp-2 font-serif text-base font-medium leading-snug text-stone-900">
          {product.name}
        </h3>

        {onSale && product.compareAtCents && (
          <p className="text-xs text-stone-400 line-through">
            {formatPrice(product.compareAtCents, product.currency)}
          </p>
        )}

        <div className="mt-auto flex items-center justify-between pt-2">
          <span
            className={cn(
              "text-xs font-medium",
              inStock ? "text-[#1F3D2E]" : "text-stone-400",
            )}
          >
            {inStock ? `${product.stockQuantity} in stock` : "Out of stock"}
          </span>

          <button
            type="button"
            onClick={handleAddToCart}
            disabled={!inStock}
            className={cn(
              "inline-flex items-center gap-1 rounded-sm px-3 py-1.5 text-xs font-semibold transition",
              !inStock
                ? "cursor-not-allowed bg-stone-100 text-stone-400"
                : justAdded
                  ? "bg-[#1F3D2E] text-white"
                  : "bg-stone-900 text-white hover:bg-[#1F3D2E]",
            )}
          >
            {justAdded ? (
              <>
                <Check className="h-3.5 w-3.5" /> Added
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" /> Add
              </>
            )}
          </button>
        </div>
      </div>
    </Link>
  );
}
