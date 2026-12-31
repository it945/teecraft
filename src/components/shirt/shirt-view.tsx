import type { CutId, Item, Side } from "@/lib/design/types";
import { PrintedItems, type PictureUrl } from "./items";
import { Tee } from "./tee";

type Props = { cut: CutId; shirt: string; items?: readonly Item[]; side?: Side; detail?: boolean; pictureUrl?: PictureUrl };

/** A shirt with its print. The parent sets the size and is positioned. */
export function ShirtView({ cut, shirt, items = [], side = "front", detail, pictureUrl }: Props) {
  return (
    <>
      <Tee cut={cut} color={shirt} side={side} detail={detail} />
      <span className="st-area">
        <span className="st-clip" aria-hidden="true">
          <PrintedItems items={items} side={side} shirt={shirt} pictureUrl={pictureUrl} />
        </span>
      </span>
    </>
  );
}
