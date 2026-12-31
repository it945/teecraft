import { ClothTee } from "@/components/cloth/cloth-tee";
import type { CutId, Item, Side } from "@/lib/design/types";
import { PrintedItems, type PictureUrl } from "./items";
import { Tee } from "./tee";

type Props = { cut: CutId; shirt: string; items?: readonly Item[]; side?: Side; /** Real fabric, for shirts large enough to show it. `live` lets it move. */ cloth?: boolean | "live"; pictureUrl?: PictureUrl };

/** A shirt with its print. The parent sets the size and is positioned. */
export function ShirtView({ cut, shirt, items = [], side = "front", cloth = false, pictureUrl }: Props) {
  const print = (
    <span className="st-clip" aria-hidden="true">
      <PrintedItems items={items} side={side} shirt={shirt} pictureUrl={pictureUrl} />
    </span>
  );
  if (cloth) return <ClothTee live={cloth === "live"} cut={cut} color={shirt} side={side} print={print} />;
  return (
    <>
      <Tee cut={cut} color={shirt} side={side} />
      <span className="st-area">{print}</span>
    </>
  );
}
