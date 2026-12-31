import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SetupForm } from "@/components/admin/account-forms";
import { db } from "@/db";
import { setupRule } from "@/server/admin";

export const metadata: Metadata = { title: "Set up" };

export default async function SetupPage() {
  if (await db().hasAdmin()) redirect("/admin/login");
  return <SetupForm rule={setupRule(db().source)} />;
}
