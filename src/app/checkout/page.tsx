import type { Metadata } from "next";
import { CheckoutForm } from "@/components/checkout/checkout-form";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage(props: PageProps<"/checkout">) {
  const { payment } = await props.searchParams;
  return <CheckoutForm cancelled={payment === "cancelled"} />;
}
