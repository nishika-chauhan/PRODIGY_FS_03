"use client";

// ============================================================================
// Navbar — header navigation
// Design language: "supply-counter" — hairline rule under the header, a
// slab-serif wordmark treated like a stenciled crate stamp, and a monospace
// search field that reads like an inventory lookup.
// ============================================================================

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, ShoppingBag, Menu, X, ChevronDown, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCartStore } from "@/store/cartStore";
import type { Category } from "@/types";

interface NavbarProps {
  categories: Category[];
}

export default function Navbar({ categories }: NavbarProps) {
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [query, setQuery] = useState("");
  const categoryMenuRef = useRef<HTMLDivElement>(null);

  const totalQuantity = useCartStore((s) => s.totalQuantity());
  const toggleCart = useCartStore((s) => s.toggleCart);

  // Close the category dropdown on outside click.
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (
        categoryMenuRef.current &&
        !categoryMenuRef.current.contains(e.target as Node)
      ) {
        setCategoryOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    router.push(`/shop?${params.toString()}`);
  }

  return (
    <header className="sticky top-0 z-40 border-b border-stone-900/10 bg-[#FAF7F2]/95 backdrop-blur supports-[backdrop-filter]:bg-[#FAF7F2]/80">
      {/* Top utility strip */}
      <div className="hidden border-b border-stone-900/10 bg-[#1F3D2E] text-stone-100 md:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-1.5 text-xs tracking-wide">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5" />
            Curbside pickup ready in 2 hours &mdash; 118 Foothill Rd
          </span>
          <span className="font-mono uppercase tracking-widest text-[#D6B98C]">
            Est. 1994
          </span>
        </div>
      </div>

      <div className="mx-auto flex max-w-7xl items-center gap-4 px-6 py-4">
        {/* Wordmark */}
        <Link
          href="/"
          className="shrink-0 font-serif text-2xl font-semibold tracking-tight text-[#1F3D2E]"
        >
          Foothill Supply Co.
        </Link>

        {/* Category dropdown — desktop */}
        <div className="relative hidden md:block" ref={categoryMenuRef}>
          <button
            type="button"
            onClick={() => setCategoryOpen((o) => !o)}
            className="flex items-center gap-1 rounded-sm border border-stone-900/15 px-3 py-2 text-sm font-medium text-stone-800 transition hover:border-[#1F3D2E] hover:text-[#1F3D2E]"
            aria-expanded={categoryOpen}
            aria-haspopup="menu"
          >
            Departments
            <ChevronDown
              className={cn(
                "h-4 w-4 transition-transform",
                categoryOpen && "rotate-180",
              )}
            />
          </button>

          {categoryOpen && (
            <div
              role="menu"
              className="absolute left-0 top-full z-50 mt-2 w-56 rounded-sm border border-stone-900/10 bg-white py-1 shadow-lg shadow-stone-900/5"
            >
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/shop?category=${cat.slug}`}
                  role="menuitem"
                  className="block px-4 py-2 text-sm text-stone-700 transition hover:bg-[#F4F1EA] hover:text-[#1F3D2E]"
                  onClick={() => setCategoryOpen(false)}
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Live search */}
        <form
          onSubmit={handleSearchSubmit}
          className="relative hidden flex-1 max-w-md md:block"
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search the shop floor…"
            className="w-full rounded-sm border border-stone-900/15 bg-white py-2 pl-9 pr-3 font-mono text-sm text-stone-800 placeholder:text-stone-400 focus:border-[#1F3D2E] focus:outline-none focus:ring-1 focus:ring-[#1F3D2E]"
            aria-label="Search products"
          />
        </form>

        <div className="ml-auto flex items-center gap-2">
          {/* Cart badge */}
          <button
            type="button"
            onClick={toggleCart}
            className="relative flex items-center gap-2 rounded-sm border border-stone-900/15 px-3 py-2 text-sm font-medium text-stone-800 transition hover:border-[#1F3D2E] hover:text-[#1F3D2E]"
            aria-label={`Open cart, ${totalQuantity} items`}
          >
            <ShoppingBag className="h-4.5 w-4.5" />
            <span className="hidden sm:inline">Cart</span>
            {totalQuantity > 0 && (
              <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#C7622A] px-1 font-mono text-[11px] font-semibold text-white">
                {totalQuantity}
              </span>
            )}
          </button>

          {/* Mobile menu toggle */}
          <button
            type="button"
            className="rounded-sm border border-stone-900/15 p-2 md:hidden"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile panel */}
      {mobileOpen && (
        <div className="border-t border-stone-900/10 bg-[#FAF7F2] px-6 py-4 md:hidden">
          <form onSubmit={handleSearchSubmit} className="relative mb-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search the shop floor…"
              className="w-full rounded-sm border border-stone-900/15 bg-white py-2 pl-9 pr-3 font-mono text-sm focus:border-[#1F3D2E] focus:outline-none"
            />
          </form>
          <nav className="flex flex-col divide-y divide-stone-900/10">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/shop?category=${cat.slug}`}
                className="py-2.5 text-sm font-medium text-stone-700"
                onClick={() => setMobileOpen(false)}
              >
                {cat.name}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
