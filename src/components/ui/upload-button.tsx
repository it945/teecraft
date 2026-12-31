"use client";

import { useRouter } from "next/navigation";
import { useShop } from "@/shop/provider";
import { Icon } from "./icon";

type Props = { label?: string; className?: string; /** Runs first, for example to set the cut of the shirt. */ before?: () => void };

/** Opens the customer's own pictures, puts the chosen one on the shirt, and goes to the studio to place it. */
export function UploadButton({ label = "Upload a picture", className = "", before }: Props) {
  const { s, store } = useShop();
  const router = useRouter();
  return (
    <label className={`up-button ${className}`}>
      <Icon name="picture" />
      <span aria-hidden="true">{s.busy ? "One moment" : label}</span>
      <input
        type="file"
        aria-label="Upload a picture for the shirt"
        accept="image/png,image/jpeg,image/webp,image/gif"
        disabled={s.busy}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          before?.();
          store.set({ side: "front", step: "design", tool: "picture", selected: null });
          // The studio shows the picture, or says what is wrong with the file.
          void store.choosePicture(file);
          router.push("/design");
        }}
      />
    </label>
  );
}
