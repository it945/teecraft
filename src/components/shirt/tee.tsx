import { useId } from "react";
import { drawShirt } from "@/lib/design/shirt";
import type { CutId, Side } from "@/lib/design/types";

type Props = { cut: CutId; color: string; side?: Side; detail?: boolean; plain?: boolean };

/** One shirt, drawn. `detail` adds soft folds and shadow, for large pictures. `plain` leaves the light to the cloth. */
export function Tee({ cut, color, side = "front", detail = false, plain = false }: Props) {
  const id = useId();
  const d = drawShirt(cut, color, side);
  return (
    <svg viewBox="0 20 800 830" aria-hidden="true" className="absolute inset-0 h-full w-full overflow-visible">
      <defs>
        {(detail || plain) && (
          <filter id={`${id}s`} filterUnits="userSpaceOnUse" x="-100" y="-60" width="1000" height="1060">
            <feGaussianBlur stdDeviation="18" />
          </filter>
        )}
        {detail && (
          <>
            <filter id={`${id}f`} filterUnits="userSpaceOnUse" x="-100" y="-60" width="1000" height="1060">
              <feGaussianBlur stdDeviation="11" />
            </filter>
            <clipPath id={`${id}c`}>
              <path d={d.body} />
            </clipPath>
          </>
        )}
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2=".55">
          <stop offset="0" stopColor="#fff" stopOpacity=".34" />
          <stop offset=".45" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#0f2e25" stopOpacity=".2" />
        </linearGradient>
      </defs>
      <path d={d.body} transform="translate(16 26)" fill="#0f2e25" opacity={plain ? 0.5 : detail ? 0.4 : 0.14} filter={detail || plain ? `url(#${id}s)` : undefined} />
      <path d={d.inner} fill={d.color} />
      <path d={d.inner} fill="#0f2e25" opacity=".34" />
      <path d={d.tape} fill="none" stroke={d.stitch} strokeWidth="6" opacity=".3" />
      <path d={d.body} fill={d.color} />
      {!plain && <path d={d.body} fill={`url(#${id}g)`} />}
      {detail && (
        <g clipPath={`url(#${id}c)`}>
          <g filter={`url(#${id}f)`} fill="none" stroke="#0f2e25" strokeLinecap="round">
            <path d="M198 264C222 292 244 306 274 312M602 264C584 296 566 312 540 320" strokeWidth="16" opacity=".14" />
            <path d="M228 360C214 520 238 680 224 830M572 380C588 520 562 690 580 830" strokeWidth="26" opacity=".08" />
            <path d="M96 220C120 250 150 268 176 272M704 220C684 250 652 268 626 272" strokeWidth="16" opacity=".14" />
            <path d="M610 300V820" strokeWidth="30" opacity=".18" />
          </g>
        </g>
      )}
      <path d={d.trim} fill="none" stroke={d.trimInk} strokeWidth="5" />
      {/* On real fabric a seam is a small valley: dark, with a lit edge beside it. */}
      {plain && <path d={d.seam} fill="none" stroke="#fff" strokeWidth="1.6" opacity=".22" transform="translate(2.4 1.4)" />}
      <g fill="none" stroke={plain ? "#071c16" : d.stitch} opacity={plain ? 0.5 : 0.34}>
        <path d={d.seam} strokeWidth="2" />
        <path d="M193 800C320 814 480 814 607 800" strokeWidth="1.6" strokeDasharray="6 4" />
      </g>
      {plain && <path d={d.neck} fill="none" stroke="#071c16" strokeWidth="21" opacity=".42" />}
      <path d={d.neck} fill="none" stroke={d.rib} strokeWidth="16" />
      <path d={d.neck} fill="none" stroke="#0f2e25" strokeWidth="16" strokeDasharray="1.4 4" opacity={plain ? 0.36 : 0.2} />
    </svg>
  );
}
