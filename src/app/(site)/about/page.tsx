import type { Metadata } from "next";
import { AboutMore } from "@/components/pages/about-more";
import { PaperToShirt } from "@/components/pages/paper-to-shirt";

export const metadata: Metadata = { title: "About", description: "What TeeCraft does with your drawing, from the pencil line to the printed shirt." };

export default function AboutPage() {
  return (
    <main id="page" className="pg">
      <PaperToShirt />
      <AboutMore />
    </main>
  );
}
