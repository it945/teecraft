import type { Metadata } from "next";
import { PasswordForm } from "@/components/admin/account-forms";
import { adminOnly } from "@/server/admin";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage() {
  const admin = await adminOnly();
  return <PasswordForm name={admin.name} email={admin.email} />;
}
