import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Frame } from "@/components/site/frame";
import { db } from "@/db";
import { anek, marcellus } from "@/lib/fonts";
import { ShopProvider } from "@/shop/provider";
import "./globals.css";

// Prices and stock come from the database on each visit, and the database is not reachable while building.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "TeeCraft: custom tee shirts, drawn by you", template: "%s | TeeCraft" },
  description: "Draw on a tee shirt, add your words or a picture, and we print it. See the price, delivery and returns before you pay.",
};
export const viewport: Viewport = { themeColor: "#e8f2ed" };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const catalog = await db().getCatalog();
  return (
    <html lang="en" className={`${marcellus.variable} ${anek.variable}`}>
      <body>
        <ShopProvider catalog={catalog}>
          <Frame>{children}</Frame>
        </ShopProvider>
      </body>
    </html>
  );
}
