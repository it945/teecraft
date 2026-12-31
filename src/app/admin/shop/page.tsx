import type { Metadata } from "next";
import { CatalogForm } from "@/components/admin/catalog-form";
import { db } from "@/db";
import { adminOnly } from "@/server/admin";

export const metadata: Metadata = { title: "Prices and stock" };

export default async function ShopSettingsPage() {
  await adminOnly();
  return <CatalogForm catalog={await db().getCatalog()} />;
}
