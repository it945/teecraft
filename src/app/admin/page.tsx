import { redirect } from "next/navigation";
import { adminOnly } from "@/server/admin";

export default async function AdminPage() {
  await adminOnly();
  redirect("/admin/orders");
}
