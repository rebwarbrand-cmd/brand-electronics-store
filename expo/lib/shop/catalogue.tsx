import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from "react";

import { ads as staticAds } from "./ads";
import { fetchCatalogue, type CatalogueData } from "./api";
import { banners, categories, OFFERS_ID, products, reels, type Banner, type Category, type Product, type Reel } from "./data";
import { tr, useI18n } from "./i18n";
import type { Ad } from "./ads";

export type Catalogue = CatalogueData & { remote: boolean };

const fallback: Catalogue = { products: [...products], categories: [...categories], banners: [...banners], reels: [...reels], ads: [...staticAds], remote: false };

const CatalogueContext = createContext<Catalogue>(fallback);

/**
 * Serves the shop's content: the bundled sample data first, then the Supabase catalogue once it
 * answers. Any row missing on the server keeps its bundled entry (images included).
 */
export function CatalogueProvider({ children }: { children: ReactNode }) {
  const [cat, setCat] = useState<Catalogue>(fallback);
  useEffect(() => {
    let live = true;
    fetchCatalogue()
      .then((remote) => {
        if (!live || !remote) return;
        setCat({
          products: remote.products.length ? remote.products : fallback.products,
          categories: remote.categories.length ? remote.categories : fallback.categories,
          banners: remote.banners.length ? remote.banners : fallback.banners,
          reels: remote.reels.length ? remote.reels : fallback.reels,
          ads: remote.ads.length ? remote.ads : fallback.ads,
          remote: true,
        });
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  return <CatalogueContext.Provider value={cat}>{children}</CatalogueContext.Provider>;
}

export function useCatalogue(): Catalogue {
  return useContext(CatalogueContext);
}

/**
 * The catalogue plus the lookups screens use (`offers`, `productsIn`, `categoryName`, `findProduct`,
 * `searchProducts`) — same call shapes as the old static helpers in `data.ts`, but live.
 */
export function useShopData() {
  const c = useCatalogue();
  const { lang } = useI18n(); // category names follow the user's language
  return useMemo(() => {
    const offers = () => c.products.filter((p) => p.oldPrice && p.oldPrice > p.price);
    const productsIn = (categoryId: string) => (categoryId === OFFERS_ID ? offers() : c.products.filter((p) => p.category === categoryId));
    const categoryName = (id: string) => {
      if (id === OFFERS_ID) return tr("cat.offers");
      // A known section translates; an id only the server knows keeps its stored name.
      const key = `cat.${id}`;
      return tr(key) === key ? (c.categories.find((x) => x.id === id)?.name ?? tr("cat.unknown")) : tr(key);
    };
    const findProduct = (id: string | undefined) => c.products.find((p) => p.id === id);
    const searchProducts = (query: string) => {
      const q = query.trim().toLowerCase();
      if (!q) return [...c.products];
      return c.products.filter((p) => [p.name, p.brand, categoryName(p.category)].some((field) => field.toLowerCase().includes(q)));
    };
    return {
      products: c.products,
      categories: c.categories,
      banners: c.banners,
      reels: c.reels,
      ads: c.ads,
      remote: c.remote,
      brands: [...new Set(c.products.map((p) => p.brand))],
      offers,
      productsIn,
      categoryName,
      findProduct,
      searchProducts,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `lang` rebuilds the lookups on a language switch.
  }, [c, lang]);
}

export type { Product, Category, Banner, Reel, Ad };
