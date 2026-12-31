import type { Metadata } from "next";
import { Studio } from "@/components/studio/studio";

export const metadata: Metadata = { title: "Design a tee", description: "Draw with the pencil, add a picture, set words in twelve styles, and see the shirt and its price as you work." };

export default function DesignPage() {
  return <Studio />;
}
