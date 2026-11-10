import { DigitalCloset } from "@/components/closet/DigitalCloset";
import { DropBanner } from "@/components/sections/DropBanner";
import { Hero } from "@/components/sections/Hero";
import { HowToBuy } from "@/components/sections/HowToBuy";
import { Reviews } from "@/components/sections/Reviews";
import { ShopGrid } from "@/components/shop/ShopGrid";

export default function HomePage() {
  return (
    <main id="main" tabIndex={-1}>
      <Hero />
      <DropBanner />
      <DigitalCloset />
      <ShopGrid />
      <HowToBuy />
      <Reviews />
    </main>
  );
}
