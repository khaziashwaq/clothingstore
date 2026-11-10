type ProductFrameProps = {
  label?: string;
  className?: string;
};

/** The thin frame from the store's posts. Sits on top of any positioned photo. */
export function ProductFrame({
  label = "WINTER COLLECTION / SEASON 7",
  className = "",
}: ProductFrameProps) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute inset-2 font-mono text-[8px] text-ink/70 md:inset-3 md:text-[9px] ${className}`}
    >
      <div className="absolute inset-0 border border-ink/30" />
      <svg
        className="absolute inset-0 size-full"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <line
          x1="0"
          y1="100"
          x2="100"
          y2="0"
          stroke="currentColor"
          strokeOpacity="0.4"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <span className="absolute bottom-1.5 left-2 font-bold">SSNCEE*</span>
      <span className="absolute right-2 bottom-1.5 max-md:hidden">{label}</span>
    </div>
  );
}
