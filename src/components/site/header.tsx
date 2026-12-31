"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/logo";
import { Icon } from "@/components/ui/icon";
import { useShop } from "@/shop/provider";
import { FOOTER_LINKS, MAIN_LINKS } from "./links";

export function CartButton({ small = false }: { small?: boolean }) {
  const { s, store } = useShop();
  const pieces = s.cart.reduce((n, l) => n + l.qty, 0);
  return (
    <button type="button" data-cart-button className={small ? "tc-icon gap-[3px]!" : "tc-icon"} aria-label={`Cart, ${pieces} ${pieces === 1 ? "item" : "items"}`} onClick={() => store.set({ cartOpen: true })}>
      <Icon name="bag" />
      <span className={small ? "text-small" : undefined}>{pieces}</span>
    </button>
  );
}

/** The header for computers. The studio uses it too, without the wide margins. */
export function DeskHeader({ tight = false }: { tight?: boolean }) {
  const path = usePathname();
  return (
    <header className="hm-bar tc-night relative z-[5]">
      <div className={`${tight ? "px-6" : "hm-w"} flex h-[72px] items-center gap-8`}>
        <Link href="/" aria-label="TeeCraft, home" className="block py-1.5">
          <Logo />
        </Link>
        <nav aria-label="Main" className="ml-auto flex gap-[clamp(12px,2.2vw,32px)] whitespace-nowrap">
          {MAIN_LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="tc-link tc-nav" aria-current={path === l.href || (l.href === "/shop" && path.startsWith("/shop/")) ? "page" : undefined}>
              {l.label}
            </Link>
          ))}
        </nav>
        <CartButton />
      </div>
    </header>
  );
}

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="hm-head">
      <div className="st-desk">
        <DeskHeader />
      </div>
      <div className="st-phone">
        <header className="hm-bar tc-night relative z-[5] grid h-14 grid-cols-[minmax(48px,96px)_1fr_96px] items-center px-2">
          <button ref={toggle} type="button" className="tc-icon w-12" aria-label={open ? "Close the menu" : "Menu"} aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>
            <Icon name={open ? "close" : "menu"} />
          </button>
          <Link href="/" aria-label="TeeCraft, home" className="justify-self-center py-[9px]" onClick={() => setOpen(false)}>
            <Logo width={116} />
          </Link>
          <div className="flex justify-end">
            <CartButton small />
          </div>
        </header>
      </div>
      <nav id="menu" className="hm-menu tc-night st-phone" aria-label="Menu" style={{ opacity: open ? 1 : 0, visibility: open ? "visible" : "hidden" }}>
        {FOOTER_LINKS.map((l) => (
          <Link key={l.href} href={l.href} onClick={() => setOpen(false)}>
            {l.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
