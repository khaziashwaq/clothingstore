type ProductFrameProps = {
  label?: string;
  className?: string;
};

/** The SSNCEE line from the store's posts, for photos that don't already carry it. */
export function ProductFrame({
  label = "WINTER COLLECTION / SEASON 7",
  className = "",
}: ProductFrameProps) {
  const [first, second] = label.split(" / ");

  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute inset-x-3 bottom-2.5 flex items-end gap-1.5 text-white md:inset-x-4 md:bottom-4 ${className}`}
    >
      <span className="frame-text font-subhead text-xs leading-none font-semibold tracking-tight md:text-sm">
        SSNCEE<sup className="text-[0.6em]">*</sup>
      </span>
      <svg
        className="mb-0.5 h-1.5 min-w-0 flex-1 overflow-visible"
        viewBox="0 0 100 10"
        preserveAspectRatio="none"
      >
        <line
          x1="0"
          y1="10"
          x2="100"
          y2="0"
          stroke="currentColor"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <span className="frame-text text-right font-mono text-[6px] leading-[1.2] md:text-[8px]">
        {first}
        <br />
        {second}
      </span>
    </div>
  );
}
