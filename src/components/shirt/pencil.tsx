/** The one pencil of the brand. Its tip is at 0 0 and it points along the x axis. */
export function PencilShape() {
  return (
    <>
      <g opacity=".3">
        <path d="M10 16L64 2H330V40H62Z" fill="#0f2e25" style={{ filter: "blur(6px)" }} />
      </g>
      <path d="M0 0L60 -17C56 -12 56 -8 62 -6C56 -2 56 3 62 6C56 9 56 13 60 17Z" fill="#eddcae" />
      <path d="M0 0L60 17C56 13 56 9 62 6Z" fill="#c9b27a" />
      <path d="M0 0L19 -5.4V5.4Z" fill="#0f2e25" />
      <path d="M60 -17H278V-6H62C56 -8 56 -12 60 -17Z" fill="#e8cd84" />
      <path d="M62 -6H278V6H62C56 3 56 -2 62 -6Z" fill="#d8b24a" />
      <path d="M62 6H278V17H60C56 13 56 9 62 6Z" fill="#b08e34" />
      <path d="M278 -17.5H306V17.5H278Z" fill="#5a4a1f" />
      <path d="M278 -17.5H306V-8H278Z" fill="#83723f" />
      <path d="M306 -17H325Q330 -17 330 -11V11Q330 17 325 17H306Z" fill="#17644c" />
      <path d="M306 -17H325Q330 -17 330 -11V-7H306Z" fill="#4c8a75" />
    </>
  );
}

/** Upright, with the tip at the bottom left: it marks a place on a line. */
export function StandingPencil() {
  return (
    <svg aria-hidden="true" viewBox="0 0 330 330">
      <g transform="translate(0 330) rotate(-56) scale(1.02)">
        <PencilShape />
      </g>
    </svg>
  );
}
