"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ShirtView } from "@/components/shirt/shirt-view";
import { PRINTS } from "@/lib/design/prints";
import { money, unitPrice } from "@/lib/shop";
import { useShop } from "@/shop/provider";

/** Three shirts from the film, to buy as they are or to change first. */
export function FilmShirts() {
  const { s, store, catalog } = useShop();
  const router = useRouter();
  const [chosen, setChosen] = useState(0);
  const print = PRINTS[chosen];

  return (
    <section className="hm-three hm-dark" aria-labelledby="film-shirts-title">
      <div className="hm-pic">
        <Image
          src="/media/people.jpg"
          fill
          sizes="100vw"
          alt="Three friends in a forest wearing a dark green ridge tee, a white tee with coral leaf shapes, and a dark tee with three trees."
        />
        {PRINTS.map((p, n) => (
          <button key={p.id} type="button" className="hm-spot" aria-label={p.name} aria-pressed={n === chosen} onClick={() => setChosen(n)} style={{ left: p.spot.x, top: p.spot.y }}>
            <b>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" aria-hidden="true">
                <path d="M12 6v12M6 12h12" />
              </svg>
            </b>
          </button>
        ))}
      </div>
      <div className="hm-panel">
        <h2 id="film-shirts-title" className="hm-h2 text-white!">
          Take a shirt from the film
        </h2>
        <div role="group" aria-label="Shirts in the film" className="mt-8 grid grid-cols-3 gap-2">
          {PRINTS.map((p, n) => (
            <button key={p.id} type="button" aria-label={p.name} aria-pressed={n === chosen} onClick={() => setChosen(n)} className="relative cursor-pointer bg-page/12 p-2">
              <span className="relative block aspect-[800/830] w-full">
                <ShirtView cut={p.cut} shirt={p.shirt} items={p.items} cloth />
              </span>
              <span aria-hidden="true" className="absolute inset-0 border-2 border-accent transition-opacity duration-200 ease-quiet" style={{ opacity: n === chosen ? 1 : 0 }} />
            </button>
          ))}
        </div>
        <p aria-live="polite" className="mt-5 flex flex-wrap justify-between gap-x-4">
          <span>
            <span className="font-heading text-lead">{print.name}</span>
            <br />
            {print.about}
          </span>
          <span className="text-lead">
            {money(unitPrice(catalog, print.cut, print.items), catalog.settings.currency)} {catalog.settings.isSample && <span className="text-small opacity-82">sample</span>}
          </span>
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            className="hm-line bg-white! text-ink!"
            onClick={() => store.addToCart({ cut: print.cut, shirt: print.shirt, items: print.items, design: print.name, size: s.size, qty: 1 })}
          >
            Add to cart
          </button>
          <button
            type="button"
            className="hm-line"
            onClick={() => {
              store.loadPrint(print);
              router.push("/design");
            }}
          >
            Change it first
          </button>
        </div>
      </div>
    </section>
  );
}
