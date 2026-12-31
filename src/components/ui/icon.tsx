const PATHS = {
  back: "M15 5l-7 7 7 7",
  undo: "M8 5L4 9l4 4M4 9h10a5 5 0 0 1 0 10h-4",
  redo: "M16 5l4 4-4 4M20 9H10a5 5 0 0 0 0 10h4",
  bag: "M4 8h16l-1.5 12h-13zM8.5 8a3.5 3.5 0 0 1 7 0",
  menu: "M4 7h16M4 12h16M4 17h16",
  close: "M5 5l14 14M19 5L5 19",
  plus: "M6 12h12M12 6v12",
  minus: "M6 12h12",
  check: "M4 12.5l5 5L20 6.5",
  alert: "M12 4v10M12 18v1.5",
  pause: "M8 5v14M16 5v14",
  play: "M7 5l12 7-12 7z",
  picture: "M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 5M17.6 9a1.6 1.6 0 1 1-3.2 0a1.6 1.6 0 1 1 3.2 0",
  draw: "M4 20l1.5-5L16.5 4l3.5 3.5L9 18.5zM14 6.5l3.5 3.5",
  words: "M4 7V4h16v3M12 4v16M9 20h6",
  graphics: "M12 3l2.6 5.6 6.1.6-4.6 4 1.4 6L12 16l-5.5 3.2 1.4-6-4.6-4 6.1-.6z",
  shirt: "M8 4L3 7l2 5 2-1v9h10v-9l2 1 2-5-5-3c-1 2.6-7 2.6-8 0z",
  items: "M12 3l9 5-9 5-9-5zM3 12.5l9 5 9-5M3 17l9 5 9-5",
  up: "M5 14l7-7 7 7M12 7v13",
  bin: "M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13",
  zoom: "M16.5 10.5a6 6 0 1 1-12 0a6 6 0 1 1 12 0M15 15l5 5M8 10.5h5",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" aria-hidden="true" className={className}>
      <path d={PATHS[name]} />
    </svg>
  );
}
