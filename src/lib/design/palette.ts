import type { WordShape } from "./types";

export type Swatch = { hex: string; name: string };

export const INKS: readonly Swatch[] = [
  { hex: "#0f2e25", name: "Dark green" },
  { hex: "#17644c", name: "Green" },
  { hex: "#9cbfb1", name: "Mint" },
  { hex: "#ffffff", name: "White" },
  { hex: "#d8b24a", name: "Gold" },
  { hex: "#f4ecd8", name: "Cream" },
  { hex: "#e8684f", name: "Coral" },
  { hex: "#5a4a1f", name: "Brown" },
  { hex: "#b08e34", name: "Dark gold" },
];

export const SHIRTS: readonly Swatch[] = [
  { hex: "#fbfdfc", name: "White" },
  { hex: "#9cbfb1", name: "Mint" },
  { hex: "#d8b24a", name: "Gold" },
  { hex: "#17644c", name: "Green" },
  { hex: "#5a4a1f", name: "Brown" },
  { hex: "#154638", name: "Dark green" },
];

export const SHIRT_FONTS = [
  { family: "Graduate", name: "College" },
  { family: "Anton", name: "Poster" },
  { family: "Pacifico", name: "Script" },
  { family: "Caveat", name: "Handwritten" },
  { family: "Marcellus", name: "Classic" },
  { family: "Bungee", name: "Sign" },
  { family: "Rye", name: "Western" },
  { family: "Fredoka", name: "Rounded" },
  { family: "Abril Fatface", name: "Headline" },
  { family: "Special Elite", name: "Typewriter" },
  { family: "Press Start 2P", name: "Pixel" },
  { family: "Anek Latin", name: "Plain" },
] as const;

export type ShirtFont = (typeof SHIRT_FONTS)[number]["family"];

export type WordStyle = {
  key: string;
  name: string;
  font: ShirtFont;
  shape: WordShape;
  up?: boolean;
  outline?: boolean;
  shadow?: boolean;
  echo?: boolean;
  photo?: boolean;
};

export const WORD_STYLES: readonly WordStyle[] = [
  { key: "college", name: "College arch", font: "Graduate", shape: "arch", up: true, outline: true },
  { key: "poster", name: "Poster", font: "Anton", shape: "line", up: true },
  { key: "block", name: "Block", font: "Bungee", shape: "line", up: true, shadow: true },
  { key: "script", name: "Rising script", font: "Pacifico", shape: "rise" },
  { key: "round", name: "Round badge", font: "Graduate", shape: "round", up: true },
  { key: "echo", name: "Echo", font: "Anton", shape: "line", up: true, echo: true },
  { key: "wave", name: "Wave", font: "Fredoka", shape: "wave" },
  { key: "west", name: "Western bowl", font: "Rye", shape: "bowl", shadow: true },
  { key: "hand", name: "Handwritten", font: "Caveat", shape: "line" },
  { key: "type", name: "Typewriter", font: "Special Elite", shape: "line" },
  { key: "pixel", name: "Pixel", font: "Press Start 2P", shape: "line", up: true, shadow: true },
  { key: "photo", name: "Photo fill", font: "Anton", shape: "line", up: true, photo: true },
];

export const WORD_SHAPES: readonly { key: WordShape; name: string; icon: string }[] = [
  { key: "line", name: "Straight", icon: "M4 20H44" },
  { key: "arch", name: "Arch", icon: "M4 26Q24 2 44 26" },
  { key: "bowl", name: "Bowl", icon: "M4 10Q24 34 44 10" },
  { key: "wave", name: "Wave", icon: "M4 18C14 4 18 4 24 18S36 32 44 18" },
  { key: "rise", name: "Rising", icon: "M4 28L44 8" },
  { key: "round", name: "Round", icon: "M24 4A14 14 0 1 1 23.9 4Z" },
];

export const nameOfShirt = (hex: string) => SHIRTS.find((c) => c.hex === hex)?.name ?? "Your color";
