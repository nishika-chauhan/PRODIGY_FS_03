// ============================================================================
// Cart store — Zustand + persist middleware
// Survives page reloads via localStorage, and is the single source of truth
// consumed by the Navbar badge, CartDrawer, and checkout summary.
// ============================================================================

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CartItem } from "@/types";

interface CartState {
  items: CartItem[];
  isOpen: boolean;

  addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  removeItem: (productId: string) => void;
  setQuantity: (productId: string, quantity: number) => void;
  incrementItem: (productId: string) => void;
  decrementItem: (productId: string) => void;
  clearCart: () => void;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;

  subtotalCents: () => number;
  totalQuantity: () => number;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,

      addItem: (item, quantity = 1) => {
        set((state) => {
          const existing = state.items.find(
            (i) => i.productId === item.productId,
          );

          if (existing) {
            const nextQty = Math.min(
              existing.quantity + quantity,
              existing.stockQuantity,
            );
            return {
              items: state.items.map((i) =>
                i.productId === item.productId
                  ? { ...i, quantity: nextQty }
                  : i,
              ),
              isOpen: true,
            };
          }

          return {
            items: [
              ...state.items,
              { ...item, quantity: Math.min(quantity, item.stockQuantity) },
            ],
            isOpen: true,
          };
        });
      },

      removeItem: (productId) => {
        set((state) => ({
          items: state.items.filter((i) => i.productId !== productId),
        }));
      },

      setQuantity: (productId, quantity) => {
        set((state) => ({
          items: state.items
            .map((i) =>
              i.productId === productId
                ? { ...i, quantity: Math.max(1, Math.min(quantity, i.stockQuantity)) }
                : i,
            )
            // A quantity of 0 or less removes the line item entirely.
            .filter((i) => i.quantity > 0 || quantity > 0),
        }));
      },

      incrementItem: (productId) => {
        const item = get().items.find((i) => i.productId === productId);
        if (!item) return;
        get().setQuantity(productId, item.quantity + 1);
      },

      decrementItem: (productId) => {
        const item = get().items.find((i) => i.productId === productId);
        if (!item) return;
        if (item.quantity <= 1) {
          get().removeItem(productId);
        } else {
          get().setQuantity(productId, item.quantity - 1);
        }
      },

      clearCart: () => set({ items: [] }),
      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),
      toggleCart: () => set((state) => ({ isOpen: !state.isOpen })),

      subtotalCents: () =>
        get().items.reduce((sum, i) => sum + i.priceCents * i.quantity, 0),

      totalQuantity: () =>
        get().items.reduce((sum, i) => sum + i.quantity, 0),
    }),
    {
      name: "foothill-cart", // localStorage key
      partialize: (state) => ({ items: state.items }), // never persist isOpen
    },
  ),
);
