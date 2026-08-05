"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";
import ReviewForm from "./ReviewForm";
import type { Product, Review } from "@/types";

const TABS = ["Description", "Specifications", "Reviews"] as const;
type Tab = (typeof TABS)[number];

interface ProductDetailTabsProps {
  product: Product;
  reviews: Review[];
}

export default function ProductDetailTabs({ product, reviews }: ProductDetailTabsProps) {
  const [active, setActive] = useState<Tab>("Description");

  return (
    <div className="mt-14">
      <div className="flex gap-6 border-b border-stone-900/10">
        {TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setActive(tab)}
            className={cn(
              "border-b-2 pb-3 text-sm font-medium transition",
              active === tab
                ? "border-[#1F3D2E] text-stone-900"
                : "border-transparent text-stone-400 hover:text-stone-600",
            )}
          >
            {tab === "Reviews" && reviews.length > 0 ? `Reviews (${reviews.length})` : tab}
          </button>
        ))}
      </div>

      <div className="max-w-2xl py-6">
        {active === "Description" && (
          <p className="text-sm leading-relaxed text-stone-600">{product.description}</p>
        )}

        {active === "Specifications" && (
          <dl className="divide-y divide-stone-900/10 text-sm">
            {product.specifications && Object.keys(product.specifications).length > 0 ? (
              Object.entries(product.specifications).map(([key, value]) => (
                <div key={key} className="flex justify-between py-2">
                  <dt className="text-stone-500">{key}</dt>
                  <dd className="font-medium text-stone-900">{value}</dd>
                </div>
              ))
            ) : (
              <>
                <div className="flex justify-between py-2">
                  <dt className="text-stone-500">SKU</dt>
                  <dd className="font-mono text-stone-900">{product.sku}</dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-stone-500">Category</dt>
                  <dd className="text-stone-900">{product.category.name}</dd>
                </div>
              </>
            )}
          </dl>
        )}

        {active === "Reviews" && (
          <div>
            {reviews.length > 0 && (
              <ul className="mb-8 space-y-6">
                {reviews.map((review) => (
                  <li key={review.id} className="border-b border-stone-900/10 pb-6 last:border-0">
                    <div className="flex items-center gap-2">
                      <div className="flex">
                        {[1, 2, 3, 4, 5].map((i) => (
                          <Star
                            key={i}
                            className={cn(
                              "h-3.5 w-3.5",
                              i <= review.rating
                                ? "fill-[#C7622A] text-[#C7622A]"
                                : "text-stone-300",
                            )}
                          />
                        ))}
                      </div>
                      {review.isVerifiedPurchase && (
                        <span className="text-xs font-medium text-[#1F3D2E]">
                          Verified purchase
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-sm font-semibold text-stone-900">{review.title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-stone-600">{review.body}</p>
                    <p className="mt-2 text-xs text-stone-400">
                      {review.userName} &middot;{" "}
                      {new Date(review.createdAt).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </p>
                  </li>
                ))}
              </ul>
            )}

            <h3 className="mb-4 font-serif text-lg font-semibold text-stone-900">
              Leave a review
            </h3>
            <ReviewForm productId={product.id} />
          </div>
        )}
      </div>
    </div>
  );
}
