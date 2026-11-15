/** The SE monogram on the brand circle. */
export function Logo({ size = 32 }: { size?: number }) {
  return (
    <span
      role="img"
      aria-label="SSNCEE"
      className="flex items-center justify-center rounded-full bg-brand text-white"
      style={{ width: size, height: size }}
    >
      <span className="logo-mark w-[78%]" />
    </span>
  );
}
