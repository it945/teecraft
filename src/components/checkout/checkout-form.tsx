"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Logo } from "@/components/logo";
import { StandingPencil } from "@/components/shirt/pencil";
import { ShirtView } from "@/components/shirt/shirt-view";
import { aboutLine, cartTotal, lineTotal } from "@/components/site/cart-drawer";
import { Field } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { Money, Sample } from "@/components/ui/money";
import { ADDRESS_FIELDS, checkAddress, LIMITS, type AddressField, type Errors } from "@/lib/forms";
import { deliveryTime, money, productOf } from "@/lib/shop";
import { useShop } from "@/shop/provider";
import { post } from "@/shop/send";

const LOST = "The order did not go through, because the connection dropped. Nothing was charged, and your shirt is still here. Please try again.";

export function CheckoutForm({ cancelled }: { cancelled: boolean }) {
  const { s, store, catalog } = useShop();
  const router = useRouter();
  const [placing, setPlacing] = useState(false);
  const [failed, setFailed] = useState(cancelled ? "The payment was cancelled. Nothing was charged, and your shirt is still here." : "");
  const { address: form, addressErrors: errors, cart } = s;
  const { settings } = catalog;

  const items = cartTotal(catalog, cart);
  const total = items + settings.deliveryCents;
  const filled = 1 - Object.keys(checkAddress(form)).length / ADDRESS_FIELDS.length;

  const change = (field: AddressField, value: string) => {
    const next = { ...form, [field]: value };
    const left: Errors<AddressField> = { ...errors };
    if (left[field] && !checkAddress(next)[field]) delete left[field];
    store.set({ address: next, addressErrors: left });
  };
  const leave = (field: AddressField) => {
    if (!(form[field] ?? "").trim()) return;
    const next: Errors<AddressField> = { ...errors, [field]: checkAddress(form)[field] };
    if (!next[field]) delete next[field];
    store.set({ addressErrors: next });
  };
  const showErrors = (found: Errors<AddressField>) => {
    store.set({ addressErrors: found });
    const first = ADDRESS_FIELDS.find((f) => found[f.id]);
    const el = first && document.getElementById(`address-${first.id}`);
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: "center" });
  };

  const place = async (e: FormEvent) => {
    e.preventDefault();
    if (placing || !cart.length) return;
    setFailed("");
    const found = checkAddress(form);
    if (Object.keys(found).length) return showErrors(found);
    store.set({ addressErrors: {} });
    setPlacing(true);
    try {
      await store.sendPictures(cart.flatMap((l) => l.items));
    } catch (error) {
      setPlacing(false);
      setFailed(navigator.onLine === false || !(error instanceof Error) || error instanceof TypeError ? LOST : error.message);
      return;
    }
    const answer = await post<{ url: string }>("/api/checkout", { form, lines: cart.map(({ cut, shirt, size, qty, items: i, design }) => ({ cut, shirt, size, qty, items: i, design })) }, LOST);
    if (!answer.ok) {
      store.pictures.forgetSent();
      setPlacing(false);
      setFailed(answer.error);
      if (answer.fields) showErrors(answer.fields as Errors<AddressField>);
      return;
    }
    // The cart stays saved until the order page says it is paid.
    await store.saveNow();
    const next = new URL(answer.data.url, window.location.href);
    if (next.origin === window.location.origin) router.push(next.pathname);
    else window.location.assign(next.href);
  };

  return (
    <div className="po">
      <header className="tc-night">
        <div className="hm-w po-head">
        <button type="button" className="tc-link -ml-1.5 cursor-pointer gap-1" data-cart-button onClick={() => store.set({ cartOpen: true })}>
          <Icon name="back" />
          Cart
        </button>
        <Link href="/" aria-label="TeeCraft, home" className="block py-1.5">
          <Logo />
        </Link>
        </div>
      </header>
      {s.restored && !cart.length ? (
        <main className="hm-w pt-10 pb-24">
          <h1 className="hm-h1">Your cart is empty</h1>
          <p className="hm-p">There is nothing to send yet. The shirt you were drawing is still here.</p>
          <Link href="/" className="hm-line mt-8">
            Back to the shirt
          </Link>
        </main>
      ) : (
        <main className="hm-w po-grid">
          <form noValidate onSubmit={place} aria-busy={placing}>
            <h1 className="hm-h2">Where should we send it?</h1>
            <div className="po-line" aria-hidden="true">
              <i />
              <i style={{ transform: `scaleX(${filled})` }} />
              <div className="po-pen" style={{ transform: `translateX(${filled * 100}%)` }}>
                <StandingPencil />
              </div>
            </div>
            {failed && (
              <p role="alert" className="po-alert">
                {failed}
              </p>
            )}
            <div className="po-fields">
              {ADDRESS_FIELDS.map((f) => (
                <Field
                  key={f.id}
                  id={`address-${f.id}`}
                  label={f.label}
                  type={f.type}
                  inputMode={f.inputMode}
                  autoComplete={f.autoComplete}
                  maxLength={LIMITS[f.id]}
                  className={f.wide ? "col-span-6" : "col-span-3"}
                  value={form[f.id] ?? ""}
                  error={errors[f.id]}
                  onChange={(v) => change(f.id, v)}
                  onLeave={() => leave(f.id)}
                />
              ))}
            </div>
            <h2 className="st-h mt-10">Payment</h2>
            <p className="mt-3">
              {catalog.source === "sample"
                ? "This is a sample order. It takes no payment and asks for no card."
                : "You pay on the next page, which belongs to Stripe. We never see your card number."}
            </p>
            <div className="po-go">
              <p className="hm-price">
                <Money cents={total} />
              </p>
              <button type="submit" className="tc-buy" disabled={placing || !s.restored}>
                {placing ? "Placing your order" : catalog.source === "sample" ? "Place order" : "Go to payment"}
              </button>
            </div>
          </form>
          <section className="po-sum" aria-label="Your order">
            <h2 className="st-h">Your order</h2>
            {cart.map((l) => (
              <div key={l.id} className="po-row">
                <div className="po-thumb tc-night tc-wall">
                  <ShirtView cut={l.cut} shirt={l.shirt} items={l.items} cloth />
                </div>
                <p className="leading-[1.35]">
                  <span className="font-medium">{productOf(catalog, l.cut).name}</span>
                  <br />
                  {aboutLine(l)}
                  <br />
                  {l.qty === 1 ? "1 shirt" : `${l.qty} shirts`}
                </p>
                <span>{money(lineTotal(catalog, l), settings.currency)}</span>
              </div>
            ))}
            <dl className="po-dl">
              <dt>Shirts</dt>
              <dd>{money(items, settings.currency)}</dd>
              <dt>Delivery, {deliveryTime(settings)}</dt>
              <dd>{money(settings.deliveryCents, settings.currency)}</dd>
              <dt className="font-semibold">Total</dt>
              <dd className="font-semibold">{money(total, settings.currency)}</dd>
            </dl>
            <p className="mt-4 text-small text-soft">
              <span className="po-only">
                Delivery {money(settings.deliveryCents, settings.currency)}, {deliveryTime(settings)}.{" "}
              </span>
              Returns within {settings.returnsDays} days. <Sample>All sample figures.</Sample>
            </p>
          </section>
        </main>
      )}
    </div>
  );
}
