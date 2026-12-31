import { markOn } from "@/lib/design/colour";
import type { Swatch } from "@/lib/design/palette";

type Props = { label: string; colors: readonly Swatch[]; value: string; onPick: (hex: string) => void; any?: (hex: string) => void };

export function Swatches({ label, colors, value, onPick, any }: Props) {
  return (
    <div role="group" aria-label={label} className="-m-1.5 flex flex-wrap">
      {colors.map((c) => (
        <button key={c.hex} type="button" className="st-ink" aria-label={c.name} aria-pressed={c.hex === value} onClick={() => onPick(c.hex)}>
          <b style={{ background: c.hex, color: markOn(c.hex) }}>
            {c.hex === value && (
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            )}
          </b>
        </button>
      ))}
      {any && (
        <label className="st-ink flex! w-auto! items-center gap-2 px-1.5!">
          <input type="color" value={value} onChange={(e) => any(e.target.value)} className="h-9 w-9 cursor-pointer border border-edge bg-transparent p-0" />
          <span>Any color</span>
        </label>
      )}
    </div>
  );
}
