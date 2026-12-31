"use client";

import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import type { Catalog } from "@/lib/shop";
import { firstState, ShopStore, type ShopState } from "./store";

const Context = createContext<{ store: ShopStore; catalog: Catalog } | null>(null);
const onServer = firstState();

export function ShopProvider({ catalog, children }: { catalog: Catalog; children: ReactNode }) {
  const [store] = useState(() => new ShopStore(catalog));

  useEffect(() => store.setCatalog(catalog), [store, catalog]);
  useEffect(() => {
    void store.start();
    document.fonts?.addEventListener("loadingdone", store.fontsArrived);
    return () => document.fonts?.removeEventListener("loadingdone", store.fontsArrived);
  }, [store]);

  return <Context.Provider value={{ store, catalog }}>{children}</Context.Provider>;
}

function useShopContext() {
  const value = useContext(Context);
  if (!value) throw new Error("useShop needs ShopProvider");
  return value;
}

/** The shop as it is now, the methods that change it, and what is for sale. */
export function useShop(): { s: ShopState; store: ShopStore; catalog: Catalog } {
  const { store, catalog } = useShopContext();
  const s = useSyncExternalStore(store.subscribe, store.read, () => onServer);
  return { s, store, catalog };
}
