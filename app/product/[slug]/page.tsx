import Image from "next/image";
import { notFound } from "next/navigation";
import { getProductBySlug, getProductReviews } from "@/lib/data";
import ProductDetailTabs from "@/components/ProductDetailTabs";
import AddToCartPanel from "@/components/AddToCartPanel";
import { formatPrice } from "@/lib/utils";
import { MapPin, Star } from "lucide-react";

interface ProductPageProps {
  params: { slug: string };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const product = await getProductBySlug(params.slug);
  if (!product) notFound();

  const reviews = await getProductReviews(product.id);

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        {/* Image */}
        <div className="relative aspect-square overflow-hidden rounded-sm bg-[#F4F1EA]">
          {product.images[0] && (
            <Image
              src={product.images[0]}
              alt={product.name}
              fill
              priority
              className="object-cover"
            />
          )}
          {product.isLocalPickup && (
            <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-sm bg-[#1F3D2E]/90 px-2.5 py-1 text-xs font-medium text-white">
              <MapPin className="h-3 w-3" /> Local pickup available
            </span>
          )}
        </div>

        {/* Info + purchase */}
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-stone-400">
            {product.category.name} &middot; {product.sku}
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-stone-900">
            {product.name}
          </h1>

          {product.rating && (
            <div className="mt-2 flex items-center gap-1.5">
              <div className="flex">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Star
                    key={i}
                    className={`h-4 w-4 ${
                      i <= Math.round(product.rating!)
                        ? "fill-[#C7622A] text-[#C7622A]"
                        : "text-stone-300"
                    }`}
                  />
                ))}
              </div>
              <span className="text-sm text-stone-500">
                {product.rating.toFixed(1)} ({product.reviewCount} reviews)
              </span>
            </div>
          )}

          <div className="mt-4 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-stone-900">
              {formatPrice(product.priceCents, product.currency)}
            </span>
            {product.compareAtCents && (
              <span className="font-mono text-sm text-stone-400 line-through">
                {formatPrice(product.compareAtCents, product.currency)}
              </span>
            )}
          </div>

          <p className="mt-4 text-sm leading-relaxed text-stone-600">
            {product.description}
          </p>

          <AddToCartPanel product={product} />
        </div>
      </div>

      <ProductDetailTabs product={product} reviews={reviews} />
    </div>
  );
}
