"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { SIZES } from "@/lib/design/types";
import type { Catalog, Stock } from "@/lib/shop";
import { post } from "@/shop/send";
import { LOST } from "./header";

const dollars = (cents: number) => (cents / 100).toFixed(2);
const toCents = (text: string) => (/^\d+([.,]\d{1,2})?$/.test(text.trim()) ? Math.round(Number(text.trim().replace(",", ".")) * 100) : Number.NaN);
const toCount = (text: string) => (/^\d+$/.test(text.trim()) ? Number(text) : Number.NaN);

/** Prices, stock and terms. Replaces the sample figures once the owner says they are real. */
export function CatalogForm({ catalog }: { catalog: Catalog }) {
  const router = useRouter();
  const s = catalog.settings;
  const [v, setV] = useState<Record<string, string>>(() => ({
    ...Object.fromEntries(catalog.products.map((p) => [`price-${p.id}`, dollars(p.priceCents)])),
    ...Object.fromEntries(catalog.products.flatMap((p) => SIZES.map((z) => [`stock-${p.id}-${z}`, String(catalog.stock[p.id][z])]))),
    delivery: dollars(s.deliveryCents), back: dollars(s.backPrintCents), min: String(s.deliveryMinDays), max: String(s.deliveryMaxDays), returns: String(s.returnsDays),
  }));
  const [real, setReal] = useState(!s.isSample);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  const isMoney = (id: string) => id.startsWith("price-") || id === "delivery" || id === "back";
  const wrong = (id: string) => Number.isNaN(isMoney(id) ? toCents(v[id]) : toCount(v[id]));
  const input = (id: string, label: string, hidden = false) => (
    <label className="block min-w-0">
      <span className={hidden ? "sr-only" : "block pb-1.5 font-medium"}>{label}</span>
      <input id={id} className="st-in po-in" inputMode={isMoney(id) ? "decimal" : "numeric"} value={v[id]} aria-invalid={wrong(id)} onChange={(e) => setV({ ...v, [id]: e.target.value })} />
    </label>
  );

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const first = Object.keys(v).find(wrong);
    if (first) {
      setNote({ ok: false, text: "Please check the marked fields. Prices look like 24.00, and counts are whole numbers." });
      return document.getElementById(first)?.focus();
    }
    setBusy(true);
    setNote(null);
    const stock = Object.fromEntries(catalog.products.map((p) => [p.id, Object.fromEntries(SIZES.map((z) => [z, toCount(v[`stock-${p.id}-${z}`])]))])) as Stock;
    const answer = await post(
      "/api/admin/catalog",
      {
        prices: catalog.products.map((p) => ({ id: p.id, priceCents: toCents(v[`price-${p.id}`]) })),
        stock,
        settings: { currency: s.currency, deliveryCents: toCents(v.delivery), backPrintCents: toCents(v.back), deliveryMinDays: toCount(v.min), deliveryMaxDays: toCount(v.max), returnsDays: toCount(v.returns) },
        isSample: !real,
      },
      LOST,
    );
    setBusy(false);
    setNote(answer.ok ? { ok: true, text: "Saved. The shop shows the new figures now." } : { ok: false, text: answer.error });
    if (answer.ok) router.refresh();
  };

  return (
    <form noValidate onSubmit={save} aria-busy={busy}>
      <h1 className="hm-h2">Prices and stock</h1>
      <section className="relative mt-8 overflow-x-auto" aria-label="Shirts">
        <table className="w-full min-w-[640px] border-collapse text-left">
          <thead>
            <tr className="border-b border-line">
              <th className="py-3 pr-4 font-medium">Shirt</th>
              <th className="w-32 py-3 pr-6 font-medium">Price, dollars</th>
              {SIZES.map((z) => (
                <th key={z} className="w-28 py-3 pr-2 font-medium whitespace-nowrap">
                  {z} in stock
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {catalog.products.map((p) => (
              <tr key={p.id} className="border-b border-line">
                <th scope="row" className="py-3 pr-4 font-normal">
                  {p.name}
                </th>
                <td className="py-3 pr-6">{input(`price-${p.id}`, `Price of the ${p.name}`, true)}</td>
                {SIZES.map((z) => (
                  <td key={z} className="py-3 pr-2">
                    {input(`stock-${p.id}-${z}`, `${p.name}, size ${z}, in stock`, true)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="mt-10 grid max-w-4xl grid-cols-2 gap-5 desk:grid-cols-5" aria-label="Terms">
        {input("delivery", "Delivery, dollars")}
        {input("back", "Back print, dollars")}
        {input("min", "Delivery, days from")}
        {input("max", "Delivery, days to")}
        {input("returns", "Returns, days")}
      </section>
      <label className="ct-with mt-8 max-w-2xl">
        <input type="checkbox" checked={real} onChange={(e) => setReal(e.target.checked)} />
        <span>
          <span className="block font-medium">These are my real figures</span>
          <span className="text-small text-soft">Takes the word “sample” off the site, lets search engines in, and allows live payments.</span>
        </span>
      </label>
      {note && (
        <p role={note.ok ? "status" : "alert"} className={note.ok ? "mt-6 max-w-2xl bg-paper p-4" : "po-alert mt-6! mb-0! max-w-2xl"}>
          {note.text}
        </p>
      )}
      <button type="submit" className="tc-buy mt-6 max-w-xs" disabled={busy}>
        {busy ? "Saving" : "Save"}
      </button>
    </form>
  );
}
