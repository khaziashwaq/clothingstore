import { FooterWordmark } from "@/components/FooterWordmark";
import { Newsletter } from "@/components/Newsletter";
import { site } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="overflow-hidden border-t border-white/10 bg-carbon px-5 pt-14 pb-6 md:px-10">
      <div className="flex flex-col justify-between gap-10 md:flex-row">
        <Newsletter />
        <ul className="mono-label flex gap-6">
          <li>
            <a href={site.instagram} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-glow">
              Instagram
            </a>
          </li>
          <li>
            <a href={site.threads} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-glow">
              Threads
            </a>
          </li>
        </ul>
      </div>

      <FooterWordmark />
      <p className="mono-label mt-4">India | Shipping Worldwide</p>
    </footer>
  );
}
