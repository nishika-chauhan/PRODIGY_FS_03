// ============================================================================
// Database seed script
// Run: npx prisma db seed  (wired up via the "prisma.seed" key in package.json)
//
// Idempotent: uses upsert everywhere, so re-running it after schema changes
// won't duplicate rows or blow away order history.
// ============================================================================

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding categories…");

  const categories = await Promise.all(
    [
      { name: "Outdoor & Camp", slug: "outdoor-camp" },
      { name: "Hardware & Tools", slug: "hardware-tools" },
      { name: "Home & Kitchen", slug: "home-kitchen" },
      { name: "Garden", slug: "garden" },
    ].map((c) =>
      prisma.category.upsert({
        where: { slug: c.slug },
        update: c,
        create: c,
      }),
    ),
  );

  const bySlug = Object.fromEntries(categories.map((c) => [c.slug, c]));

  console.log("Seeding products…");

  const products = [
    {
      name: "Cascade 3-Season Tent, 2-Person",
      slug: "cascade-3-season-tent-2-person",
      description:
        "A freestanding two-person tent built for shoulder-season backpacking. Double-wall construction sheds condensation, and the color-coded poles go up in under five minutes at camp.",
      specifications: {
        "Packed weight": "4.2 lb",
        "Floor area": "29 sq ft",
        "Doors": "2",
        "Season rating": "3-season",
      },
      priceCents: 24900,
      compareAtCents: 29900,
      images: ["https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?w=800"],
      sku: "FSC-TENT-2P",
      stockQuantity: 14,
      isLocalPickup: true,
      isFeatured: true,
      categoryId: bySlug["outdoor-camp"].id,
    },
    {
      name: "Forged Claw Hammer, 16 oz",
      slug: "forged-claw-hammer-16oz",
      description:
        "One-piece forged steel construction with a shock-absorbing grip. The kind of hammer that outlasts the house you build with it.",
      specifications: { "Head weight": "16 oz", "Handle": "Fiberglass core" },
      priceCents: 3200,
      images: ["https://images.unsplash.com/photo-1581147036324-c1c8b6f7d0b6?w=800"],
      sku: "FSC-HMR-16",
      stockQuantity: 42,
      isLocalPickup: true,
      isFeatured: false,
      categoryId: bySlug["hardware-tools"].id,
    },
    {
      name: "Enamel Camp Percolator, 9-Cup",
      slug: "enamel-camp-percolator-9-cup",
      description:
        "Old-fashioned stovetop percolator with a speckled enamel finish. Works on a camp stove or an open fire grate.",
      specifications: { "Capacity": "9 cups", "Material": "Enamel-coated steel" },
      priceCents: 4500,
      images: ["https://images.unsplash.com/photo-1523906834658-6e24ef2386f9?w=800"],
      sku: "FSC-PERC-9C",
      stockQuantity: 0,
      isLocalPickup: true,
      isFeatured: false,
      categoryId: bySlug["home-kitchen"].id,
    },
    {
      name: "Cedar Raised Garden Bed Kit",
      slug: "cedar-raised-garden-bed-kit",
      description:
        "Rot-resistant cedar planks with a tool-free interlocking design. Assembles in about fifteen minutes without a single screw.",
      specifications: { "Dimensions": "4 ft x 4 ft x 11 in", "Material": "Western red cedar" },
      priceCents: 8900,
      compareAtCents: 10500,
      images: ["https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?w=800"],
      sku: "FSC-GARDEN-RB1",
      stockQuantity: 7,
      isLocalPickup: false,
      isFeatured: true,
      categoryId: bySlug["garden"].id,
    },
  ];

  const createdProducts = await Promise.all(
    products.map((p) =>
      prisma.product.upsert({
        where: { slug: p.slug },
        update: p,
        create: p,
      }),
    ),
  );

  console.log("Seeding sample reviews…");

  const tent = createdProducts.find((p) => p.slug === "cascade-3-season-tent-2-person")!;
  const hammer = createdProducts.find((p) => p.slug === "forged-claw-hammer-16oz")!;

  await prisma.review.createMany({
    data: [
      {
        productId: tent.id,
        authorName: "Marisol T.",
        rating: 5,
        title: "Held up through a surprise storm",
        body: "Pitched this at 8,500 ft and it shrugged off wind and rain that soaked every other tent in camp. Setup really is under five minutes once you know the poles.",
        isVerifiedPurchase: true,
      },
      {
        productId: tent.id,
        authorName: "Dev K.",
        rating: 4,
        title: "Great for the price, a bit snug for two packs",
        body: "Comfortable for two people but if you're both bringing full packs inside, it gets tight. Vestibule helps.",
        isVerifiedPurchase: true,
      },
      {
        productId: hammer.id,
        authorName: "Priya S.",
        rating: 5,
        title: "Balanced and durable",
        body: "Been using this for a deck rebuild all summer. Grip hasn't loosened and the head shows no wear.",
        isVerifiedPurchase: true,
      },
    ],
    skipDuplicates: true,
  });

  console.log("Seed complete.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
