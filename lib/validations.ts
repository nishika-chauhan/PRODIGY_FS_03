// ============================================================================
// Zod validation schemas
// Every user-supplied payload — checkout, address, review, search — is
// parsed through one of these before it touches business logic or the
// database. This is the app's primary defense against malformed input,
// XSS payloads riding in free-text fields, and oversized/garbage requests.
// ============================================================================

import { z } from "zod";

// A conservative "plain text" pattern used for name-like fields. It blocks
// angle brackets outright so `<script>` style payloads can never survive
// validation, without being so strict that legitimate names get rejected.
const noHtmlTags = (label: string) =>
  z
    .string()
    .trim()
    .refine((val) => !/[<>]/.test(val), {
      message: `${label} cannot contain "<" or ">" characters.`,
    });

// ----------------------------------------------------------------------------
// Address
// ----------------------------------------------------------------------------

export const addressSchema = z.object({
  fullName: noHtmlTags("Full name")
    .pipe(z.string().min(2, "Full name is too short").max(80)),
  line1: noHtmlTags("Address")
    .pipe(z.string().min(3, "Street address is required").max(120)),
  line2: noHtmlTags("Address line 2")
    .pipe(z.string().max(120))
    .optional()
    .or(z.literal("")),
  city: noHtmlTags("City").pipe(z.string().min(1, "City is required").max(60)),
  state: noHtmlTags("State").pipe(
    z.string().min(2, "State is required").max(60),
  ),
  postalCode: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9\- ]{3,10}$/, "Enter a valid postal code"),
  country: z.string().trim().length(2, "Use a 2-letter country code").default("US"),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9()\-.\s]{7,20}$/, "Enter a valid phone number"),
});

export type AddressInput = z.infer<typeof addressSchema>;

// ----------------------------------------------------------------------------
// Checkout
// ----------------------------------------------------------------------------

export const checkoutItemSchema = z.object({
  productId: z.string().cuid("Invalid product reference"),
  quantity: z
    .number()
    .int()
    .positive("Quantity must be at least 1")
    .max(50, "Quantity exceeds per-order limit"),
});

export const checkoutSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(200),
  fulfillmentMethod: z.enum(["PICKUP", "SHIPPING"]),
  shippingAddress: addressSchema.optional(),
  // Cart is re-validated against live server-side prices/stock — the client
  // never gets to assert the total it owes.
  items: z
    .array(checkoutItemSchema)
    .min(1, "Your cart is empty")
    .max(100, "Too many distinct items in one order"),
  // Note: no card or payment-method field lives on this schema at all.
  // The client only sends order contents + shipping details here; card
  // entry and confirmation happen afterward, entirely inside Stripe
  // Elements, using the clientSecret this endpoint returns.
})
  .refine(
    (data) => data.fulfillmentMethod === "PICKUP" || !!data.shippingAddress,
    {
      message: "Shipping address is required for shipped orders",
      path: ["shippingAddress"],
    },
  );

export type CheckoutInput = z.infer<typeof checkoutSchema>;

// ----------------------------------------------------------------------------
// Product review submission
// ----------------------------------------------------------------------------

export const reviewSchema = z.object({
  productId: z.string().cuid(),
  authorName: noHtmlTags("Name").pipe(
    z.string().min(2, "Name is too short").max(60),
  ),
  rating: z
    .number()
    .int("Rating must be a whole number")
    .min(1, "Rating must be at least 1 star")
    .max(5, "Rating cannot exceed 5 stars"),
  title: noHtmlTags("Title").pipe(
    z.string().min(3, "Give your review a short title").max(100),
  ),
  body: noHtmlTags("Review").pipe(
    z
      .string()
      .min(10, "Reviews must be at least 10 characters")
      .max(2000, "Reviews cannot exceed 2000 characters"),
  ),
});

export type ReviewInput = z.infer<typeof reviewSchema>;

// ----------------------------------------------------------------------------
// Search / filter query params (defends the catalog API from junk input)
// ----------------------------------------------------------------------------

export const productQuerySchema = z.object({
  search: z.string().trim().max(120).optional().default(""),
  category: z.array(z.string().max(60)).optional().default([]),
  minPrice: z.coerce.number().int().min(0).optional().default(0),
  maxPrice: z.coerce.number().int().min(0).optional().default(100_000_00),
  inStock: z.coerce.boolean().optional().default(false),
  localPickup: z.coerce.boolean().optional().default(false),
  sort: z
    .enum(["newest", "price-asc", "price-desc", "rating-desc"])
    .optional()
    .default("newest"),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(60).optional().default(24),
});

export type ProductQueryInput = z.infer<typeof productQuerySchema>;
