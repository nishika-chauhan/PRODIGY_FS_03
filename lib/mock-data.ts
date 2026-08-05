// ============================================================================
// Mock catalog data — NO LONGER USED BY PAGES
//
// Pages now read from `lib/data.ts`, which is backed by Prisma/Postgres
// (see prisma/seed.ts for the equivalent seed data). This file is kept
// around as a lightweight fixture for component tests/Storybook stories
// that shouldn't need a live database connection.
// ============================================================================

import type { Category, Product } from "@/types";

export const categories: Category[] = [
  { id: "1", name: "Outdoor & Camp", slug: "outdoor-camp" },
  { id: "2", name: "Hardware & Tools", slug: "hardware-tools" },
  { id: "3", name: "Home & Kitchen", slug: "home-kitchen" },
  { id: "4", name: "Garden", slug: "garden" },
];

export const products: Product[] = [
  {
    id: "cljprod00000000000000001",
    name: "Cascade 3-Season Tent, 2-Person",
    slug: "cascade-3-season-tent-2-person",
    description:
      "A freestanding two-person tent built for shoulder-season backpacking. Double-wall construction sheds condensation, and the color-coded poles go up in under five minutes at camp.",
    priceCents: 24900,
    compareAtCents: 29900,
    currency: "usd",
    images: ["https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?w=800"],
    sku: "FSC-TENT-2P",
    stockQuantity: 14,
    isLocalPickup: true,
    isFeatured: true,
    category: categories[0],
    rating: 4.6,
    reviewCount: 38,
    createdAt: "2026-06-01T00:00:00.000Z",
  },
  {
    id: "cljprod00000000000000002",
    name: "Forged Claw Hammer, 16 oz",
    slug: "forged-claw-hammer-16oz",
    description:
      "One-piece forged steel construction with a shock-absorbing grip. The kind of hammer that outlasts the house you build with it.",
    priceCents: 3200,
    currency: "usd",
    images: ["https://images.unsplash.com/photo-1581147036324-c1c8b6f7d0b6?w=800"],
    sku: "FSC-HMR-16",
    stockQuantity: 42,
    isLocalPickup: true,
    isFeatured: false,
    category: categories[1],
    rating: 4.8,
    reviewCount: 21,
    createdAt: "2026-05-20T00:00:00.000Z",
  },
  {
    id: "cljprod00000000000000003",
    name: "Enamel Camp Percolator, 9-Cup",
    slug: "enamel-camp-percolator-9-cup",
    description:
      "Old-fashioned stovetop percolator with a speckled enamel finish. Works on a camp stove or an open fire grate.",
    priceCents: 4500,
    currency: "usd",
    images: ["https://images.unsplash.com/photo-1523906834658-6e24ef2386f9?w=800"],
    sku: "FSC-PERC-9C",
    stockQuantity: 0,
    isLocalPickup: true,
    isFeatured: false,
    category: categories[2],
    rating: 4.3,
    reviewCount: 9,
    createdAt: "2026-04-11T00:00:00.000Z",
  },
  {
    id: "cljprod00000000000000004",
    name: "Cedar Raised Garden Bed Kit",
    slug: "cedar-raised-garden-bed-kit",
    description:
      "Rot-resistant cedar planks with a tool-free interlocking design. Assembles in about fifteen minutes without a single screw.",
    priceCents: 8900,
    compareAtCents: 10500,
    currency: "usd",
    images: ["https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?w=800"],
    sku: "FSC-GARDEN-RB1",
    stockQuantity: 7,
    isLocalPickup: false,
    isFeatured: true,
    category: categories[3],
    rating: 4.7,
    reviewCount: 15,
    createdAt: "2026-07-02T00:00:00.000Z",
  },
];

export async function getCategories(): Promise<Category[]> {
  return categories;
}

export async function getProducts(): Promise<Product[]> {
  return products;
}

export async function getProductBySlug(slug: string): Promise<Product | undefined> {
  return products.find((p) => p.slug === slug);
}
