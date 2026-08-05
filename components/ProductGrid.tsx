"use client";

// ============================================================================
// ProductGrid
// Owns catalog filter/sort state and renders the filtered set of ProductCards.
// Filtering happens client-side against the page's initial product list,
// which keeps the interaction instant; for very large catalogs swap the
// `useMemo` filter below for a debounced call to /api/products.
// ============================================================================

import { useMemo, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import ProductCard from "./ProductCard";
import { cn } from "@/lib/utils";
import {
  DEFAULT_FILTER_STATE,
  type Category,
  type FilterState,
  type Product,
  type SortOption,
} from "@/types";

interface ProductGridProps {
  products: Product[];
  categories: Category[];
  initialSearch?: string;
}

const SORT_LABELS: Record<SortOption, string> = {
  newest: "Newest arrivals",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
  "rating-desc": "Top rated",
};

export default function ProductGrid({
  products,
  categories,
  initialSearch = "",
}: ProductGridProps) {
  const [filters, setFilters] = useState<FilterState>({
    ...DEFAULT_FILTER_STATE,
    search: initialSearch,
  });
  const [filtersOpen, setFiltersOpen] = useState(false);

  const filtered = useMemo(() => {
    let result = products.filter((p) => {
      if (
        filters.search &&
        !p.name.toLowerCase().includes(filters.search.toLowerCase())
      ) {
        return false;
      }
      if (
        filters.categorySlugs.length > 0 &&
        !filters.categorySlugs.includes(p.category.slug)
      ) {
        return false;
      }
      if (
        p.priceCents < filters.priceRange[0] ||
        p.priceCents > filters.priceRange[1]
      ) {
        return false;
      }
      if (filters.onlyInStock && p.stockQuantity <= 0) return false;
      if (filters.onlyLocalPickup && !p.isLocalPickup) return false;
      return true;
    });

    result = [...result].sort((a, b) => {
      switch (filters.sort) {
        case "price-asc":
          return a.priceCents - b.priceCents;
        case "price-desc":
          return b.priceCents - a.priceCents;
        case "rating-desc":
          return (b.rating ?? 0) - (a.rating ?? 0);
        case "newest":
        default:
          return (
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
      }
    });

    return result;
  }, [products, filters]);

  function toggleCategory(slug: string) {
    setFilters((f) => ({
      ...f,
      categorySlugs: f.categorySlugs.includes(slug)
        ? f.categorySlugs.filter((s) => s !== slug)
        : [...f.categorySlugs, slug],
    }));
  }

  return (
    <div className="mx-auto max-w-7xl px-6 py-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-stone-900">
            Shop the floor
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            {filtered.length} item{filtered.length === 1 ? "" : "s"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFiltersOpen(true)}
            className="inline-flex items-center gap-2 rounded-sm border border-stone-900/15 px-3 py-2 text-sm font-medium text-stone-700 lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" /> Filters
          </button>

          <select
            value={filters.sort}
            onChange={(e) =>
              setFilters((f) => ({ ...f, sort: e.target.value as SortOption }))
            }
            className="rounded-sm border border-stone-900/15 bg-white px-3 py-2 text-sm text-stone-700 focus:border-[#1F3D2E] focus:outline-none"
            aria-label="Sort products"
          >
            {Object.entries(SORT_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[240px_1fr]">
        {/* Filter sidebar — desktop */}
        <FilterPanel
          categories={categories}
          filters={filters}
          setFilters={setFilters}
          onToggleCategory={toggleCategory}
          className="hidden lg:block"
        />

        {/* Filter drawer — mobile */}
        {filtersOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div
              className="absolute inset-0 bg-stone-900/40"
              onClick={() => setFiltersOpen(false)}
            />
            <div className="absolute inset-y-0 left-0 w-80 max-w-[85vw] overflow-y-auto bg-[#FAF7F2] p-6 shadow-xl">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-serif text-lg font-semibold">Filters</h2>
                <button onClick={() => setFiltersOpen(false)} aria-label="Close filters">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <FilterPanel
                categories={categories}
                filters={filters}
                setFilters={setFilters}
                onToggleCategory={toggleCategory}
              />
            </div>
          </div>
        )}

        {/* Grid */}
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-sm border border-dashed border-stone-900/15 py-24 text-center">
            <p className="font-serif text-lg text-stone-700">Nothing on the shelf matches that.</p>
            <p className="mt-1 text-sm text-stone-500">
              Try widening your price range or clearing a filter.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 xl:grid-cols-4">
            {filtered.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------------
// Filter panel (shared between desktop sidebar and mobile drawer)
// ----------------------------------------------------------------------------

interface FilterPanelProps {
  categories: Category[];
  filters: FilterState;
  setFilters: React.Dispatch<React.SetStateAction<FilterState>>;
  onToggleCategory: (slug: string) => void;
  className?: string;
}

function FilterPanel({
  categories,
  filters,
  setFilters,
  onToggleCategory,
  className,
}: FilterPanelProps) {
  return (
    <aside className={cn("space-y-7", className)}>
      <div>
        <h3 className="mb-3 font-mono text-xs font-semibold uppercase tracking-widest text-stone-500">
          Department
        </h3>
        <div className="space-y-2">
          {categories.map((cat) => (
            <label key={cat.id} className="flex items-center gap-2 text-sm text-stone-700">
              <input
                type="checkbox"
                checked={filters.categorySlugs.includes(cat.slug)}
                onChange={() => onToggleCategory(cat.slug)}
                className="h-4 w-4 rounded-sm border-stone-300 text-[#1F3D2E] focus:ring-[#1F3D2E]"
              />
              {cat.name}
            </label>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-3 font-mono text-xs font-semibold uppercase tracking-widest text-stone-500">
          Price
        </h3>
        <div className="flex items-center gap-2 text-sm">
          <input
            type="number"
            min={0}
            value={Math.round(filters.priceRange[0] / 100)}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                priceRange: [Number(e.target.value) * 100, f.priceRange[1]],
              }))
            }
            className="w-full rounded-sm border border-stone-900/15 px-2 py-1.5 font-mono focus:border-[#1F3D2E] focus:outline-none"
          />
          <span className="text-stone-400">–</span>
          <input
            type="number"
            min={0}
            value={Math.round(filters.priceRange[1] / 100)}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                priceRange: [f.priceRange[0], Number(e.target.value) * 100],
              }))
            }
            className="w-full rounded-sm border border-stone-900/15 px-2 py-1.5 font-mono focus:border-[#1F3D2E] focus:outline-none"
          />
        </div>
      </div>

      <div className="space-y-2">
        <h3 className="mb-1 font-mono text-xs font-semibold uppercase tracking-widest text-stone-500">
          Availability
        </h3>
        <label className="flex items-center gap-2 text-sm text-stone-700">
          <input
            type="checkbox"
            checked={filters.onlyInStock}
            onChange={(e) =>
              setFilters((f) => ({ ...f, onlyInStock: e.target.checked }))
            }
            className="h-4 w-4 rounded-sm border-stone-300 text-[#1F3D2E] focus:ring-[#1F3D2E]"
          />
          In stock only
        </label>
        <label className="flex items-center gap-2 text-sm text-stone-700">
          <input
            type="checkbox"
            checked={filters.onlyLocalPickup}
            onChange={(e) =>
              setFilters((f) => ({ ...f, onlyLocalPickup: e.target.checked }))
            }
            className="h-4 w-4 rounded-sm border-stone-300 text-[#1F3D2E] focus:ring-[#1F3D2E]"
          />
          Local pickup available
        </label>
      </div>

      <button
        type="button"
        onClick={() => setFilters(DEFAULT_FILTER_STATE)}
        className="text-sm font-medium text-[#C7622A] underline-offset-2 hover:underline"
      >
        Clear all filters
      </button>
    </aside>
  );
}
