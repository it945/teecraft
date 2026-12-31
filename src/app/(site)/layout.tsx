import type { ReactNode } from "react";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <a className="tc-link hm-skip" href="#page">
        Skip to the page
      </a>
      <SiteHeader />
      {children}
      <SiteFooter />
    </>
  );
}
