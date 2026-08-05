// ============================================================================
// Data-access layer — Prisma-backed
// Pages call these instead of talking to `prisma` directly, so the query
// shape (joins, aggregates, JSON coercion) lives in one place and every
// caller gets objects that already match the `Product` / `Category` /
// `Review` types in types/index.ts.
// ============================================================================

import { prisma } from "@/lib/prisma";
import type { Category, Product, Review } from "@/types";

function toSpecRecord(json: unknown): Record<string, string> | null {
  if (!json || typeof json !== "object" || Array.isArray(json)) return null;
  return json as Record<string, string>;
}

export async function getCategories(): Promise<Category[]> {
  const rows = await prisma.category.findMany({ orderBy: { name: "asc" } });
  return rows.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    imageUrl: c.imageUrl,
  }));
}

export async function getProducts(): Promise<Product[]> {
  const rows = await prisma.product.findMany({
    where: { isArchived: false },
    include: {
      category: true,
      reviews: { select: { rating: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return rows.map((p) => {
    const reviewCount = p.reviews.length;
    const rating =
      reviewCount > 0
        ? p.reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount
        : undefined;

    return {
      id: p.id,
      name: p.name,
      slug: p.slug,
      description: p.description,
      specifications: toSpecRecord(p.specifications),
      priceCents: p.priceCents,
      compareAtCents: p.compareAtCents,
      currency: p.currency,
      images: p.images,
      sku: p.sku,
      stockQuantity: p.stockQuantity,
      isLocalPickup: p.isLocalPickup,
      isFeatured: p.isFeatured,
      category: {
        id: p.category.id,
        name: p.category.name,
        slug: p.category.slug,
        imageUrl: p.category.imageUrl,
      },
      rating,
      reviewCount,
      createdAt: p.createdAt.toISOString(),
    };
  });
}

export async function getProductBySlug(slug: string): Promise<Product | undefined> {
  const p = await prisma.product.findUnique({
    where: { slug },
    include: {
      category: true,
      reviews: { select: { rating: true } },
    },
  });
  if (!p || p.isArchived) return undefined;

  const reviewCount = p.reviews.length;
  const rating =
    reviewCount > 0
      ? p.reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount
      : undefined;

  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    description: p.description,
    specifications: toSpecRecord(p.specifications),
    priceCents: p.priceCents,
    compareAtCents: p.compareAtCents,
    currency: p.currency,
    images: p.images,
    sku: p.sku,
    stockQuantity: p.stockQuantity,
    isLocalPickup: p.isLocalPickup,
    isFeatured: p.isFeatured,
    category: {
      id: p.category.id,
      name: p.category.name,
      slug: p.category.slug,
      imageUrl: p.category.imageUrl,
    },
    rating,
    reviewCount,
    createdAt: p.createdAt.toISOString(),
  };
}

export async function getProductReviews(productId: string): Promise<Review[]> {
  const rows = await prisma.review.findMany({
    where: { productId },
    orderBy: { createdAt: "desc" },
  });

  return rows.map((r) => ({
    id: r.id,
    productId: r.productId,
    userName: r.authorName,
    rating: r.rating,
    title: r.title,
    body: r.body,
    isVerifiedPurchase: r.isVerifiedPurchase,
    createdAt: r.createdAt.toISOString(),
  }));
}
