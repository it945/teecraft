import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignInForm } from "@/components/admin/account-forms";
import { db } from "@/db";
import { currentAdmin } from "@/server/admin";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await currentAdmin()) redirect("/admin/orders");
  if (!(await db().hasAdmin())) redirect("/admin/setup");
  return <SignInForm />;
}
