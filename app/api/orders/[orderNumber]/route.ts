// ============================================================================
// GET /api/orders/[orderNumber]
// Powers the order-confirmation screen. Deliberately returns only the fields
// needed for a receipt view — never full customer/address details to an
// unauthenticated caller. In production, gate this further by requiring
// either a matching session user or a short-lived signed token appended to
// the confirmation link.
// ============================================================================

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: NextRequest,
  { params }: { params: { orderNumber: string } },
) {
  const { orderNumber } = params;

  // Order numbers follow a known shape (FSC-YYYY-NNNNN) — reject anything
  // that doesn't match rather than passing arbitrary input to the query.
  if (!/^FSC-\d{4}-\d{5}$/.test(orderNumber)) {
    return NextResponse.json({ error: "Invalid order reference" }, { status: 400 });
  }

  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: { items: true },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  return NextResponse.json({
    orderNumber: order.orderNumber,
    status: order.status,
    fulfillmentMethod: order.fulfillmentMethod,
    subtotalCents: order.subtotalCents,
    taxCents: order.taxCents,
    shippingCents: order.shippingCents,
    totalCents: order.totalCents,
    createdAt: order.createdAt,
    items: order.items.map((item) => ({
      productId: item.productId,
      productName: item.productName,
      unitPriceCents: item.unitPriceCents,
      quantity: item.quantity,
    })),
  });
}
