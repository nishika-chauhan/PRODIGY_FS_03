import ProductGrid from "@/components/ProductGrid";
import { getCategories, getProducts } from "@/lib/data";

interface ShopPageProps {
  searchParams: { q?: string; category?: string };
}

// Server Component: fetches catalog data (swap for Prisma calls) and hands
// it to the client-side ProductGrid, which owns interactive filter state.
export default async function ShopPage({ searchParams }: ShopPageProps) {
  const [products, categories] = await Promise.all([getProducts(), getCategories()]);

  return (
    <ProductGrid
      products={products}
      categories={categories}
      initialSearch={searchParams.q ?? ""}
    />
  );
}
