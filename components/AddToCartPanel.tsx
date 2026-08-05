"use client";

import { useState } from "react";
import { Check, Minus, Plus } from "lucide-react";
import { useCartStore } from "@/store/cartStore";
import type { Product } from "@/types";

export default function AddToCartPanel({ product }: { product: Product }) {
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const addItem = useCartStore((s) => s.addItem);

  const inStock = product.stockQuantity > 0;

  function handleAdd() {
    if (!inStock) return;
    addItem(
      {
        productId: product.id,
        name: product.name,
        slug: product.slug,
        priceCents: product.priceCents,
        image: product.images[0] ?? "",
        stockQuantity: product.stockQuantity,
        sku: product.sku,
      },
      quantity,
    );
    setAdded(true);
    setTimeout(() => setAdded(false), 1400);
  }

  return (
    <div className="mt-6 flex items-center gap-3">
      <div className="flex items-center rounded-sm border border-stone-900/15">
        <button
          onClick={() => setQuantity((q) => Math.max(1, q - 1))}
          className="p-2.5 hover:bg-stone-100"
          aria-label="Decrease quantity"
        >
          <Minus className="h-4 w-4" />
        </button>
        <span className="min-w-[2.5ch] text-center font-mono text-sm">{quantity}</span>
        <button
          onClick={() => setQuantity((q) => Math.min(product.stockQuantity, q + 1))}
          className="p-2.5 hover:bg-stone-100"
          aria-label="Increase quantity"
          disabled={quantity >= product.stockQuantity}
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      <button
        onClick={handleAdd}
        disabled={!inStock}
        className={`flex flex-1 items-center justify-center gap-2 rounded-sm py-3 text-sm font-semibold transition ${
          !inStock
            ? "cursor-not-allowed bg-stone-100 text-stone-400"
            : added
              ? "bg-[#1F3D2E] text-white"
              : "bg-stone-900 text-white hover:bg-[#1F3D2E]"
        }`}
      >
        {!inStock ? "Out of stock" : added ? (
          <>
            <Check className="h-4 w-4" /> Added to cart
          </>
        ) : (
          "Add to cart"
        )}
      </button>
    </div>
  );
}
