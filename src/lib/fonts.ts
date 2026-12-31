import {
  Abril_Fatface, Anek_Latin, Anton, Bungee, Caveat, Fredoka, Graduate, Marcellus, Pacifico, Press_Start_2P, Rye, Special_Elite,
} from "next/font/google";
import type { ShirtFont } from "./design/palette";

// The site itself uses two typefaces. The others appear only on shirts, so they load when needed.
export const marcellus = Marcellus({ weight: "400", subsets: ["latin"], variable: "--font-marcellus", display: "swap" });
export const anek = Anek_Latin({ weight: ["400", "500", "600"], subsets: ["latin"], variable: "--font-anek", display: "swap" });

const graduate = Graduate({ weight: "400", subsets: ["latin"], preload: false });
const anton = Anton({ weight: "400", subsets: ["latin"], preload: false });
const pacifico = Pacifico({ weight: "400", subsets: ["latin"], preload: false });
const caveat = Caveat({ weight: "700", subsets: ["latin"], preload: false });
const bungee = Bungee({ weight: "400", subsets: ["latin"], preload: false });
const rye = Rye({ weight: "400", subsets: ["latin"], preload: false });
const fredoka = Fredoka({ weight: "500", subsets: ["latin"], preload: false });
const abril = Abril_Fatface({ weight: "400", subsets: ["latin"], preload: false });
const elite = Special_Elite({ weight: "400", subsets: ["latin"], preload: false });
const pixel = Press_Start_2P({ weight: "400", subsets: ["latin"], preload: false });

/** The CSS family to use for each lettering a customer can choose. */
export const FONT_FACE: Record<ShirtFont, string> = {
  Graduate: graduate.style.fontFamily,
  Anton: anton.style.fontFamily,
  Pacifico: pacifico.style.fontFamily,
  Caveat: caveat.style.fontFamily,
  Marcellus: marcellus.style.fontFamily,
  Bungee: bungee.style.fontFamily,
  Rye: rye.style.fontFamily,
  Fredoka: fredoka.style.fontFamily,
  "Abril Fatface": abril.style.fontFamily,
  "Special Elite": elite.style.fontFamily,
  "Press Start 2P": pixel.style.fontFamily,
  "Anek Latin": anek.style.fontFamily,
};

export const FONT_WEIGHT: Partial<Record<ShirtFont, number>> = { Caveat: 700, Fredoka: 500 };
export const faceOf = (font: string) => FONT_FACE[font as ShirtFont] ?? FONT_FACE.Anton;
export const weightOf = (font: string) => FONT_WEIGHT[font as ShirtFont] ?? 400;
