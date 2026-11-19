import type { Metadata } from "next";
import { ViewTransition, type CSSProperties, type ReactNode } from "react";
import { BagDrawer } from "@/components/store/BagDrawer";
import { BottomNav } from "@/components/store/BottomNav";
import { Cursor } from "@/components/store/motion/Cursor";
import { StoreFooter } from "@/components/store/StoreFooter";
import { StoreHeader } from "@/components/store/StoreHeader";
import { getStorefront, imageUrl } from "@/lib/storefront/catalog";

export async function generateMetadata(): Promise<Metadata> {
  const storefront = await getStorefront();
  if (!storefront) return {};
  const { store, settings } = storefront;
  return {
    title: { default: store.name, template: `%s | ${store.name}` },
    description: settings.branding.tagline || undefined,
    icons: settings.branding.favicon_path ? { icon: imageUrl(settings.branding.favicon_path) } : undefined,
  };
}

export default async function StoreLayout({ children }: { children: ReactNode }) {
  const storefront = await getStorefront();
  // The platform's own domain has no store; its pages render without store chrome.
  if (!storefront) return children;

  const { branding, theme } = storefront.settings;
  const overrides = {
    ...(branding.accent ? { "--accent": branding.accent } : {}),
    ...(branding.accent_ink ? { "--accent-ink": branding.accent_ink } : {}),
  } as CSSProperties;

  return (
    <div data-theme={theme} style={overrides} className="min-h-svh">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-paper focus:p-3">
        Skip to content
      </a>
      <StoreHeader storefront={storefront} />
      <main id="main" tabIndex={-1} className="pb-16 md:pb-0">
        {/* Pages cross-fade; a piece's photo travels from the grid to its own page. */}
        <ViewTransition>{children}</ViewTransition>
      </main>
      <StoreFooter storefront={storefront} />
      <BagDrawer storeId={storefront.store.id} />
      <BottomNav storeId={storefront.store.id} />
      {/* Indie Sleaze and Underground Archive keep the plain pointer. */}
      {theme !== "indie_sleaze" && theme !== "underground_archive" && <Cursor />}
    </div>
  );
}
