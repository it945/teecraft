"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { ShirtView } from "@/components/shirt/shirt-view";
import { Field } from "@/components/ui/field";
import { nameOfShirt } from "@/lib/design/palette";
import { picturesIn } from "@/lib/design/schema";
import { onSide } from "@/lib/design/items";
import { checkNote, LIMITS, TOPICS, type Errors, type NoteField, type NoteForm } from "@/lib/forms";
import { deliveryTime, productOf } from "@/lib/shop";
import { useShop } from "@/shop/provider";
import { post } from "@/shop/send";

const LOST = "Your message did not go through, because the connection dropped. What you wrote is still here. Please try again.";
const ORDER: NoteField[] = ["topic", "who", "mail", "text"];
type Sent = { note: NoteForm; withShirt: boolean };

export function ContactForm() {
  const { s, store, catalog } = useShop();
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState("");
  const [sent, setSent] = useState<Sent | null>(null);
  const [include, setInclude] = useState(true);
  const title = useRef<HTMLHeadingElement>(null);

  const { note, noteErrors: errors } = s;
  const own = !s.sample && onSide(s.items, "front").length > 0;
  const withShirt = own && include;
  const aboutShirt = `${productOf(catalog, s.cut).name}, ${nameOfShirt(s.shirt).toLowerCase()}, size ${s.size}`;

  useEffect(() => {
    if (!sent) return;
    window.scrollTo({ top: 0 });
    title.current?.focus({ preventScroll: true });
  }, [sent]);

  const change = (field: NoteField, value: string) => {
    const next = { ...note, [field]: value };
    const left: Errors<NoteField> = { ...errors };
    if (left[field] && !checkNote(next)[field]) delete left[field];
    store.set({ note: next, noteErrors: left });
  };
  const leave = (field: NoteField) => {
    if (!(note[field] ?? "").trim()) return;
    const next: Errors<NoteField> = { ...errors, [field]: checkNote(note)[field] };
    if (!next[field]) delete next[field];
    store.set({ noteErrors: next });
  };
  const showErrors = (found: Errors<NoteField>) => {
    store.set({ noteErrors: found });
    const first = ORDER.find((f) => found[f]);
    const el = first && document.getElementById(first === "topic" ? `topic-${TOPICS[0].id}` : `note-${first}`);
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: "center" });
  };

  const send = async (e?: FormEvent | KeyboardEvent) => {
    e?.preventDefault();
    if (sending) return;
    setFailed("");
    const found = checkNote(note);
    if (Object.keys(found).length) return showErrors(found);
    store.set({ noteErrors: {} });
    setSending(true);
    // A picture stays here: the message says which shirt it is, and shows its words, graphics and lines.
    const shirt = withShirt ? { cut: s.cut, color: s.shirt, size: s.size, items: s.items } : null;
    const answer = await post("/api/contact", { topic: note.topic, who: note.who, mail: note.mail, text: note.text, shirt }, LOST);
    setSending(false);
    if (!answer.ok) {
      setFailed(answer.error);
      if (answer.fields) showErrors(answer.fields as Errors<NoteField>);
      return;
    }
    setSent({ note, withShirt });
    store.set({ note: { who: note.who, mail: note.mail } });
  };

  const tee = (
    <div className="ct-stage tc-night tc-wall" aria-hidden="true">
      <div className="ct-tee" style={{ opacity: !own || include || sent ? 1 : 0.35 }}>
        <ShirtView cut={s.cut} shirt={s.shirt} items={own ? s.items : []} cloth />
      </div>
    </div>
  );

  return (
    <>
      {sent ? (
        <div className="ct-done">
          <div>
            <h1 ref={title} className="hm-h2" tabIndex={-1}>
              Thank you, {sent.note.who?.trim()}. We have your message.
            </h1>
            <p className="hm-p">
              We will answer at <span className="font-medium [overflow-wrap:anywhere]">{sent.note.mail?.trim()}</span>. [MISSING: how soon you answer]
            </p>
            <div className="ct-copy">
              <p className="text-small leading-9 text-soft">About: {TOPICS.find((t) => t.id === sent.note.topic)?.label.toLowerCase()}</p>
              <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{sent.note.text?.trim()}</p>
            </div>
            {catalog.source === "sample" && <p className="mt-4 text-small text-soft">This is a sample: the message was not delivered to anyone.</p>}
            <div className="ct-next">
              <Link href="/" className="hm-line">
                Back to the shirt
              </Link>
              <button type="button" className="tc-link" onClick={() => setSent(null)}>
                Write another message
              </button>
            </div>
          </div>
          {sent.withShirt && (
            <figure className="ct-shirt m-0">
              {tee}
              <figcaption className="ct-none">Sent with your message: {aboutShirt}</figcaption>
            </figure>
          )}
        </div>
      ) : (
        <form noValidate className="ct-grid" onSubmit={send} aria-busy={sending}>
          <div>
            <h1 className="hm-h1">Write to us</h1>
            <p className="hm-p mt-4!">Ask about an order, a size, or whether a drawing will print well.</p>
            {failed && (
              <p role="alert" className="po-alert mt-6! mb-0!">
                {failed}
              </p>
            )}
            <fieldset className="ct-set" aria-describedby={errors.topic ? "topic-error" : undefined}>
              <legend>What is it about?</legend>
              <div className="ct-top">
                {TOPICS.map((t) => (
                  <label key={t.id} className="tc-size">
                    <input id={`topic-${t.id}`} type="radio" name="topic" value={t.id} checked={note.topic === t.id} onChange={() => change("topic", t.id)} />
                    <span>{t.label}</span>
                  </label>
                ))}
              </div>
              {errors.topic && (
                <p id="topic-error" className="po-err">
                  {errors.topic}
                </p>
              )}
            </fieldset>
            {note.topic === "order" && (
              <p className="ct-tip">
                Delivery takes {deliveryTime(catalog.settings)}.{" "}
                <Link href="/#order" className="tc-inline">
                  Delivery and returns
                </Link>
              </p>
            )}
            {note.topic === "size" && (
              <p className="ct-tip">
                The size table lists chest and length for every size.{" "}
                <Link href="/#sizes" className="tc-inline">
                  Find your size
                </Link>
              </p>
            )}
            <div className="po-fields mt-6">
              <Field id="note-who" label="Your name" autoComplete="name" maxLength={LIMITS.who} className="ct-field col-span-3" value={note.who ?? ""} error={errors.who} onChange={(v) => change("who", v)} onLeave={() => leave("who")} />
              <Field id="note-mail" label="Email" type="email" autoComplete="email" className="ct-field col-span-3" value={note.mail ?? ""} error={errors.mail} onChange={(v) => change("mail", v)} onLeave={() => leave("mail")} />
              <div className="col-span-full">
                <label htmlFor="note-text" className="block pb-1.5 font-medium">
                  Your message
                </label>
                <textarea
                  id="note-text"
                  className="ct-text"
                  rows={5}
                  maxLength={LIMITS.text}
                  value={note.text ?? ""}
                  onChange={(e) => change("text", e.target.value)}
                  onBlur={() => leave("text")}
                  aria-invalid={!!errors.text}
                  aria-describedby={errors.text ? "text-error" : undefined}
                />
                {errors.text && (
                  <p id="text-error" className="po-err">
                    {errors.text}
                  </p>
                )}
              </div>
            </div>
          </div>
          <div className="ct-shirt">
            {tee}
            {own ? (
              <label className="ct-with">
                <input type="checkbox" checked={include} onChange={(e) => setInclude(e.target.checked)} />
                <span>
                  <span className="block font-medium">Send this shirt with my message</span>
                  <span className="text-small text-soft">
                    {aboutShirt}
                    {picturesIn(s.items).length > 0 && ". Your picture itself stays in your browser."}
                  </span>
                </span>
              </label>
            ) : (
              <p className="ct-none">
                Is it about a drawing? Draw it on the shirt first, and it can go with your message. What you write here is kept.{" "}
                <Link href="/" className="tc-inline">
                  Draw on the shirt
                </Link>
              </p>
            )}
          </div>
          <div className="ct-go">
            <button type="submit" className="tc-buy" disabled={sending}>
              {sending ? "Sending your message" : "Send message"}
            </button>
          </div>
        </form>
      )}
      <section className="ct-more" aria-label="Other ways to an answer">
        <div>
          <h2 className="st-h">It may be answered already</h2>
          <div className="ct-links">
            <Link href="/#order" className="tc-link">
              Delivery and returns
            </Link>
            <Link href="/#sizes" className="tc-link">
              Size guide
            </Link>
            <Link href="/#questions" className="tc-link">
              Questions
            </Link>
          </div>
        </div>
        <div>
          <h2 className="st-h">Or reach us directly</h2>
          <p className="mt-3">[MISSING: email, phone, address and opening hours]</p>
        </div>
      </section>
    </>
  );
}
