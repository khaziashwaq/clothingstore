import { Parallax } from "./Parallax";

/** One oversized line between sections that drifts sideways as the page scrolls. Still when motion is reduced. */
export function StatementBand({ text, tone = "plain" }: { text: string; tone?: "plain" | "pink" | "sleaze" }) {
  return (
    <section aria-label={text} className={`overflow-hidden border-y border-ink py-5 md:py-8 ${tone === "pink" ? "bg-[var(--pink)] text-ink [&_p]:text-ink" : ""}`}>
      <Parallax axis="x" strength={0.18}>
        <p aria-hidden className="display whitespace-nowrap text-[clamp(3rem,10vw,10rem)] leading-none text-accent uppercase">
          {text} <span className={tone === "sleaze" ? "caption-italic normal-case text-[var(--cherry)]" : "italic normal-case"}>{text}</span> {text}
        </p>
      </Parallax>
    </section>
  );
}
