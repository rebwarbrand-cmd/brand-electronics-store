import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

import { useCatalogue } from "./catalogue";
import type { Product } from "./data";
import { cartCount, cartTotal } from "./format";

type Cart = Record<string, number>;
type Saved = { cart: Cart; favorites: string[]; reelLikes: string[] };
export type CartLine = { product: Product; qty: number };

type Shop = {
  lines: CartLine[];
  count: number;
  total: number;
  favorites: string[];
  qtyOf: (id: string) => number;
  add: (id: string) => void;
  setQty: (id: string, qty: number) => void;
  remove: (id: string) => void;
  clear: () => void;
  isFavorite: (id: string) => boolean;
  toggleFavorite: (id: string) => void;
  reelLikes: string[];
  isReelLiked: (id: string) => boolean;
  toggleReelLike: (id: string) => void;
};

const KEY = "brand-electronic/shop/v1";
const ShopContext = createContext<Shop | null>(null);

export function ShopProvider({ children }: { children: ReactNode }) {
  const { products } = useCatalogue();
  const [cart, setCart] = useState<Cart>({});
  const [favorites, setFavorites] = useState<string[]>([]);
  const [reelLikes, setReelLikes] = useState<string[]>([]);
  const loaded = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (!raw) return;
        const saved = JSON.parse(raw) as Partial<Saved>;
        if (saved.cart) setCart(saved.cart);
        if (saved.favorites) setFavorites(saved.favorites);
        if (saved.reelLikes) setReelLikes(saved.reelLikes);
      })
      .catch(() => {})
      .finally(() => {
        loaded.current = true;
      });
  }, []);

  useEffect(() => {
    if (!loaded.current) return;
    AsyncStorage.setItem(KEY, JSON.stringify({ cart, favorites, reelLikes } satisfies Saved)).catch(() => {});
  }, [cart, favorites, reelLikes]);

  // Mirror the cart to the account (debounced) so the store can remind about abandoned carts.
  // Skipped while the cart is empty or unchanged — sync_cart deletes the server row on empty.
  const syncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!loaded.current) return;
    if (syncTimer.current) clearTimeout(syncTimer.current);
    syncTimer.current = setTimeout(() => {
      const items = Object.entries(cart).map(([id, qty]) => ({ id, qty }));
      void import("./orders").then(({ syncCartToCloud }) => syncCartToCloud(items));
    }, 4000);
    return () => {
      if (syncTimer.current) clearTimeout(syncTimer.current);
    };
  }, [cart]);

  const setQty = useCallback((id: string, qty: number) => {
    setCart((prev) => {
      const next = { ...prev };
      if (qty <= 0) delete next[id];
      else next[id] = Math.min(99, qty);
      return next;
    });
  }, []);
  const add = useCallback((id: string) => setCart((prev) => ({ ...prev, [id]: Math.min(99, (prev[id] ?? 0) + 1) })), []);
  const clear = useCallback(() => setCart({}), []);
  const remove = useCallback((id: string) => setQty(id, 0), [setQty]);
  const toggleFavorite = useCallback(
    (id: string) => setFavorites((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev])),
    [],
  );
  const toggleReelLike = useCallback(
    (id: string) => setReelLikes((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev])),
    [],
  );

  const value = useMemo<Shop>(() => {
    const lines: CartLine[] = [];
    for (const [id, qty] of Object.entries(cart)) {
      const product = products.find((p) => p.id === id);
      if (product) lines.push({ product, qty });
    }
    const priced = lines.map((l) => ({ price: l.product.price, qty: l.qty }));
    return {
      lines,
      count: cartCount(priced),
      total: cartTotal(priced),
      favorites,
      qtyOf: (id) => cart[id] ?? 0,
      add,
      setQty,
      remove,
      clear,
      isFavorite: (id) => favorites.includes(id),
      toggleFavorite,
      reelLikes,
      isReelLiked: (id) => reelLikes.includes(id),
      toggleReelLike,
    };
  }, [cart, favorites, reelLikes, products, add, setQty, remove, clear, toggleFavorite, toggleReelLike]);

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop(): Shop {
  const shop = useContext(ShopContext);
  if (!shop) throw new Error("useShop needs ShopProvider");
  return shop;
}
