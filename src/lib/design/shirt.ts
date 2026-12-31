import { isDark } from "./colour";
import type { CutId, Side } from "./types";

/** The paths of one shirt, drawn in a box of 800 by 830 that starts at 0 20. */
export type ShirtDrawing = {
  body: string;
  inner: string;
  tape: string;
  neck: string;
  seam: string;
  trim: string;
  color: string;
  rib: string;
  trimInk: string;
  stitch: string;
};

const NONE = "M0 0";
/** The stitching round the sleeves. */
const HEMS = "M35 290C61 315 100 337 142 351M765 290C739 315 700 337 658 351";
const TANK_BACK = "M332 56C338 112 462 112 468 56";
const TANK_FRONT = "M332 56C336 176 464 176 468 56";
const TANK_ARMS = "M282 60C280 150 254 210 194 238M518 60C520 150 546 210 606 238";
const TANK_SIDES = "L518 60C520 150 546 210 606 238C600 420 604 640 612 818C480 834 320 834 188 818C196 640 200 420 194 238C254 210 280 150 282 60Z";
const TEE =
  "M300 62C262 78 236 86 206 96C168 110 146 132 128 160L26 304C52 330 92 352 134 366L198 262C202 420 200 640 192 818C320 832 480 832 608 818C600 640 598 420 602 262L666 366C708 352 748 330 774 304L672 160C654 132 632 110 594 96C564 86 538 78 500 62";

const TRIMS: Partial<Record<CutId, string>> = {
  "nba-tee": "M206 270C210 440 208 640 200 812M594 270C590 440 592 640 600 812",
  "football-tee":
    "M46 280C72 306 110 327 151 341M58 262C84 288 120 308 160 322M754 280C728 306 690 327 649 341M742 262C716 288 680 308 640 322",
};

export function drawShirt(cut: CutId, color: string, side: Side): ShirtDrawing {
  const dark = isDark(color);
  const front = side === "front";
  const tank = cut === "tank-top";
  const ribbed = cut === "nba-tee" || cut === "football-tee";
  const contrastInk = dark ? "#d8b24a" : "#17644c";

  return {
    color,
    body: tank
      ? `M282 60${(front ? TANK_FRONT : TANK_BACK).replace("M", "L")}${TANK_SIDES}`
      : `${TEE}${front ? "C480 128 320 128 300 62Z" : "C462 86 338 86 300 62Z"}`,
    inner: tank
      ? "M330 58C360 84 440 84 470 58C466 180 334 180 330 58Z"
      : "M300 62C340 42 460 42 500 62C480 128 320 128 300 62Z",
    tape: tank ? "M336 70C362 90 438 90 464 70" : "M306 64C344 50 456 50 494 64",
    neck: tank ? `${front ? TANK_FRONT : TANK_BACK}${TANK_ARMS}` : front ? "M294 65C314 140 486 140 506 65" : "M294 62C332 96 468 96 506 62",
    seam: tank
      ? NONE
      : (cut === "down-shoulder-tee"
          ? "M170 122C150 176 150 214 168 300M630 122C650 176 650 214 632 300"
          : "M206 96C194 150 193 206 198 262M594 96C606 150 607 206 602 262") + HEMS,
    trim: TRIMS[cut] ?? NONE,
    rib: ribbed ? contrastInk : color,
    trimInk: contrastInk,
    stitch: dark ? "#ffffff" : "#0f2e25",
  };
}
