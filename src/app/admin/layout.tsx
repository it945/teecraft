import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AdminHeader } from "@/components/admin/header";
import { db } from "@/db";
import { currentAdmin } from "@/server/admin";

export const metadata: Metadata = { title: { default: "Admin", template: "%s | TeeCraft admin" }, robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const admin = await currentAdmin();
  return (
    <div className="min-h-screen bg-page">
      <AdminHeader name={admin?.name ?? null} waiting={admin ? await db().waiting() : null} />
      <main id="page" className="hm-w pt-10 pb-24">
        {children}
      </main>
    </div>
  );
}
