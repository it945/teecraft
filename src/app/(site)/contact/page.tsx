import type { Metadata } from "next";
import { ContactForm } from "@/components/pages/contact-form";

export const metadata: Metadata = { title: "Contact", description: "Ask about an order, a size, or whether a drawing will print well. You can send the shirt you are drawing with your message." };

export default function ContactPage() {
  return (
    <main id="page" className="pg hm-w ct">
      <ContactForm />
    </main>
  );
}
