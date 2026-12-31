import type { Metadata } from "next";
import { ShopList } from "@/components/pages/shop-list";
import { SIZES, type Size } from "@/lib/design/types";

export const metadata: Metadata = {
  title: "Shop",
  description: "Five plain shirts to design yourself, and three that are ready printed. Choose your size and see what is in stock.",
};

export default async function ShopPage(props: PageProps<"/shop">) {
  const { show, size } = await props.searchParams;
  return (
    <main id="page" className="sh-wall tc-night">
      <div className="hm-w">
        <ShopList show={show === "plain" || show === "printed" ? show : "all"} size={SIZES.includes(size as Size) ? (size as Size) : null} />
      </div>
    </main>
  );
}
