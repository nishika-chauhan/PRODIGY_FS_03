// ============================================================================
// Shared application types
// These mirror the Prisma schema but are shaped for client-side consumption
// (e.g. prices as numbers of cents, dates as ISO strings over the wire).
// ============================================================================

export type FulfillmentMethod = "PICKUP" | "SHIPPING";

export type OrderStatus =
  | "PENDING"
  | "PAID"
  | "FULFILLED"
  | "COMPLETED"
  | "CANCELLED"
  | "REFUNDED";

export interface Category {
  id: string;
  name: string;
  slug: string;
  imageUrl?: string | null;
}

export interface ProductBadge {
  label: string;
  tone: "stock" | "pickup" | "sale" | "new";
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  specifications?: Record<string, string> | null;
  priceCents: number;
  compareAtCents?: number | null;
  currency: string;
  images: string[];
  sku: string;
  stockQuantity: number;
  isLocalPickup: boolean;
  isFeatured: boolean;
  category: Category;
  rating?: number; // average, computed server-side
  reviewCount?: number;
  createdAt: string;
}

export interface Review {
  id: string;
  productId: string;
  userName: string;
  rating: number; // 1-5
  title: string;
  body: string;
  isVerifiedPurchase: boolean;
  createdAt: string;
}

export interface CartItem {
  productId: string;
  name: string;
  slug: string;
  priceCents: number;
  image: string;
  quantity: number;
  stockQuantity: number;
  sku: string;
}

export interface Address {
  id?: string;
  fullName: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone: string;
  isDefault?: boolean;
}

export interface User {
  id: string;
  name?: string | null;
  email: string;
  image?: string | null;
  role: "CUSTOMER" | "ADMIN";
}

export interface OrderItemSummary {
  productId: string;
  productName: string;
  unitPriceCents: number;
  quantity: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  fulfillmentMethod: FulfillmentMethod;
  subtotalCents: number;
  taxCents: number;
  shippingCents: number;
  totalCents: number;
  items: OrderItemSummary[];
  address?: Address | null;
  createdAt: string;
}

// ----------------------------------------------------------------------------
// Catalog filtering / sorting (used by ProductGrid + query-string state)
// ----------------------------------------------------------------------------

export type SortOption =
  | "newest"
  | "price-asc"
  | "price-desc"
  | "rating-desc";

export interface FilterState {
  search: string;
  categorySlugs: string[];
  priceRange: [number, number]; // in cents
  onlyInStock: boolean;
  onlyLocalPickup: boolean;
  sort: SortOption;
}

export const DEFAULT_FILTER_STATE: FilterState = {
  search: "",
  categorySlugs: [],
  priceRange: [0, 100000], // $0 - $1000
  onlyInStock: false,
  onlyLocalPickup: false,
  sort: "newest",
};
