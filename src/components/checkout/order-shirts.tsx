"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ShirtView } from "@/components/shirt/shirt-view";
import type { OrderStatus } from "@/db";
import { picturesIn } from "@/lib/design/schema";
import type { CutId, Item } from "@/lib/design/types";
import { useShop } from "@/shop/provider";

type Line = { cut: CutId; shirt: string; items: Item[] };

/** Shows the shirts of an order. Its pictures come from the server if this browser does not have them. */
export function OrderShirts({ token, lines }: { token: string; lines: Line[] }) {
  const { store } = useShop();
  const [, setArrived] = useState(0);

  useEffect(() => {
    let gone = false;
    for (const key of picturesIn(lines.flatMap((l) => l.items))) {
      if (store.pictures.has(key)) continue;
      void fetch(`/api/uploads/${key}?order=${token}`)
        .then((r) => (r.ok ? r.blob() : Promise.reject(new Error("missing"))))
        .then((blob) => store.pictures.load(key, blob))
        .then(() => !gone && setArrived((n) => n + 1))
        .catch(() => undefined);
    }
    return () => {
      gone = true;
    };
  }, [store, token, lines]);

  return (
    <div className="po-tees">
      {lines.slice(0, 2).map((l, n) => (
        <div key={n} className="relative aspect-[800/830] min-w-0" style={{ flex: lines.length > 1 ? "0 1 280px" : "0 1 400px" }}>
          <ShirtView cut={l.cut} shirt={l.shirt} items={l.items} />
        </div>
      ))}
    </div>
  );
}

/** Empties the cart once the order is safe, or keeps asking while Stripe is still deciding. */
export function WhenPlaced({ status }: { status: OrderStatus }) {
  const { s, store } = useShop();
  const router = useRouter();
  const placed = status === "paid" || status === "sample";
  const { restored } = s;

  useEffect(() => {
    if (placed && restored) store.emptyCart();
  }, [placed, restored, store]);

  useEffect(() => {
    if (status !== "pending") return;
    const timer = setInterval(() => router.refresh(), 4000);
    return () => clearInterval(timer);
  }, [status, router]);

  if (status === "pending") return null;
  return (
    <button
      type="button"
      className="hm-line mt-6"
      onClick={() => {
        if (placed) {
          store.startAgain();
          router.push("/");
        } else router.push("/checkout");
      }}
    >
      {placed ? "Draw another shirt" : "Back to checkout"}
    </button>
  );
}
