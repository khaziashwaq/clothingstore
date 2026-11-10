type ArrowButtonProps = {
  direction: "previous" | "next";
  label: string;
  onClick: () => void;
  className?: string;
};

export function ArrowButton({ direction, label, onClick, className = "" }: ArrowButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`flex size-11 items-center justify-center border border-current/30 hover:border-current ${className}`}
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        aria-hidden
        className={direction === "previous" ? "rotate-180" : ""}
      >
        <path d="M2 8h11M9 4l4 4-4 4" />
      </svg>
    </button>
  );
}
