// ============================================================================
// /api/products/[productId]/reviews
//
// GET  — list reviews for a product (newest first).
// POST — validates and persists a customer review. Reviews are guest-
// authored for now (no session requirement), matching the guest-checkout
// pattern used elsewhere in this app. Once NextAuth is wired up: read the
// session here, pass its user id through as `userId` instead of leaving it
// null, set `isVerifiedPurchase` from a real order lookup, and require
// sign-in before accepting a submission.
// ============================================================================

import { NextRequest, NextResponse } from "next/server";
import { reviewSchema } from "@/lib/validations";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/utils";
// import { auth } from "@/lib/auth"; // NextAuth session helper — wire up when auth is configured

export async function GET(
  _req: NextRequest,
  { params }: { params: { productId: string } },
) {
  const reviews = await prisma.review.findMany({
    where: { productId: params.productId },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(
    reviews.map((r) => ({
      id: r.id,
      productId: r.productId,
      userName: r.authorName,
      rating: r.rating,
      title: r.title,
      body: r.body,
      isVerifiedPurchase: r.isVerifiedPurchase,
      createdAt: r.createdAt,
    })),
  );
}

export async function POST(
  req: NextRequest,
  { params }: { params: { productId: string } },
) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const { ok } = rateLimit(`review:${ip}`, 5, 60_000);
  if (!ok) {
    return NextResponse.json(
      { error: "Too many review submissions. Please slow down." },
      { status: 429 },
    );
  }

  // const session = await auth();

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Malformed request body" }, { status: 400 });
  }

  const parsed = reviewSchema.safeParse({ ...(body as object), productId: params.productId });
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 422 },
    );
  }

  try {
    const product = await prisma.product.findUnique({ where: { id: parsed.data.productId } });
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const review = await prisma.review.create({
      data: {
        productId: parsed.data.productId,
        authorName: parsed.data.authorName,
        rating: parsed.data.rating,
        title: parsed.data.title,
        body: parsed.data.body,
        isVerifiedPurchase: false, // set true once matched against a real order/session
        // userId: session?.user?.id ?? null,
      },
    });

    return NextResponse.json({ id: review.id }, { status: 201 });
  } catch (err) {
    console.error("[reviews] unexpected error", err);
    return NextResponse.json({ error: "Could not save review" }, { status: 500 });
  }
}
