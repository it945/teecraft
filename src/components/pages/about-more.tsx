"use client";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Sample } from "@/components/ui/money";
import { money } from "@/lib/shop";
import { useShop } from "@/shop/provider";

function Row({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="ab-row">
      <h3 className="st-h">{title}</h3>
      <p>{children}</p>
    </div>
  );
}

export function AboutMore() {
  const { settings } = useShop().catalog;
  return (
    <>
      <section className="hm-w ab-care" aria-labelledby="care-title">
        <h2 id="care-title" className="hm-h1">
          What happens to your drawing
        </h2>
        <div>
          <Row title="We print it as you leave it">The studio smooths small shakes while you draw. After that, your lines stay as they are.</Row>
          <Row title="You check it before you pay">
            Words and pictures get one more look: the front and the back, your spelling, and whether a picture is large enough to print sharp.
          </Row>
          <Row title="You always see the price">
            One price covers every color you use. A print on the back adds {money(settings.backPrintCents, settings.currency)}, and delivery is{" "}
            {money(settings.deliveryCents, settings.currency)} for the whole order. <Sample>All sample figures</Sample>
          </Row>
          <Row title="Your pictures">
            A picture stays in your browser until you order. Then we receive it at full size for printing. [MISSING: how long you keep customers’ pictures, and who can see them]
          </Row>
        </div>
      </section>
      <section className="ab-who hm-dark" aria-labelledby="who-title">
        <figure>
          <Image src="/media/desk.jpg" fill sizes="(max-width: 899px) 100vw, 60vw" alt="A person drawing in a notebook at a wooden desk by a window" />
          <figcaption>Sample picture from the film. A photo of your own shop goes here.</figcaption>
        </figure>
        <div className="ab-facts">
          <h2 id="who-title" className="hm-h1 text-white!">
            Who prints it
          </h2>
          <dl>
            <dt>The people</dt>
            <dd>[MISSING: who runs TeeCraft, and since when]</dd>
            <dt>The place</dt>
            <dd>[MISSING: where the shirts are printed]</dd>
            <dt>The print</dt>
            <dd>[MISSING: your printing method, the ink, and what the shirts are made of]</dd>
          </dl>
          <Link href="/contact" className="hm-line text-white!">
            Write to us
          </Link>
        </div>
      </section>
    </>
  );
}
