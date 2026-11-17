/**
 * A disc of small type that turns slowly: the piece's key facts, set like the
 * rim of a CD. It repeats what the page already says, so it is hidden from
 * screen readers; it stops while pointed at, and stays still for reduced motion.
 */
export function SpinBadge({ text, center }: { text: string; center: string }) {
  const ring = `${text} \u2022 `.repeat(2);
  return (
    <div aria-hidden className="relative grid size-28 shrink-0 place-items-center rounded-full bg-[var(--chrome-soft)] ring-1 ring-ink/50 shadow-[inset_0_1px_0_#fff,0_8px_18px_-10px_rgb(20_20_23/0.6)]">
      <svg viewBox="0 0 100 100" className="spin-slow absolute inset-0 hover:[animation-play-state:paused]">
        <defs><path id="spin-ring" d="M50,50 m-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0" /></defs>
        <text className="fill-ink" style={{ fontFamily: "var(--label)", fontStretch: "62%", fontWeight: 700, fontSize: 9.5, letterSpacing: "0.12em", textTransform: "uppercase" }}>
          <textPath href="#spin-ring" textLength="236">{ring}</textPath>
        </text>
      </svg>
      <span className="sticker grid size-12 place-items-center rounded-full bg-[var(--pink)] text-center text-sm">{center}</span>
    </div>
  );
}
