import { DigitalCloset } from "@/components/closet/DigitalCloset";
import { DropBanner } from "@/components/sections/DropBanner";
import { Hero } from "@/components/sections/Hero";
import { Preloader } from "@/components/sections/Preloader";
import { HowToBuy } from "@/components/sections/HowToBuy";
import { Reviews } from "@/components/sections/Reviews";
import { ShopGrid } from "@/components/shop/ShopGrid";

export default function HomePage() {
  return (
    <main id="main" tabIndex={-1}>
      <Preloader />
      <Hero />
      <DropBanner />
      <DigitalCloset />
      <ShopGrid />
      <HowToBuy />
      <Reviews />
    </main>
  );
}
