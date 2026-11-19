import Image from "next/image";
import { ViewTransition } from "react";
import Link from "next/link";
import { discountPercent, formatPaise } from "@/lib/money";
import { getStorefront, imageUrl, type ProductCard as Card } from "@/lib/storefront/catalog";
import { CONDITION_LABELS } from "@/lib/storefront/filters";
import { Tilt } from "./motion/Tilt";
import { Price } from "./Price";
import { QuickView } from "./QuickView";
import { WishlistHeart } from "./WishlistHeart";

type CardProps = { product: Card; storeId: string; saved: boolean; back: string; priority?: boolean; feature?: boolean; aspect?: string; look?: "y2k" | "sleaze" | "archive" | "default"; index?: number };

const WEEK = 7 * 24 * 60 * 60 * 1000;
/** True when the piece was listed in the last seven days. */
export const isNew = (publishedAt: Card["publishedAt"], now = Date.now()) =>
  !!publishedAt && now - new Date(publishedAt).getTime() < WEEK;

/** "M" reads as "Size M"; a size written as words ("Fits S", "W32 L30") stands alone. */
const sizeLabel = (size: string) => (/^(\d+|[A-Z]{1,4})$/i.test(size) ? `Size ${size}` : size);

/** The listing date as a 2000s camera would burn it into the corner: '26 11 15. */
export function cameraDate(publishedAt: Card["publishedAt"]) {
  if (!publishedAt) return null;
  const d = new Date(publishedAt);
  const two = (n: number) => String(n).padStart(2, "0");
  return `'${two(d.getFullYear() % 100)} ${two(d.getMonth() + 1)} ${two(d.getDate())}`;
}

/**
 * A product as an editorial photograph: the image leads, the second photo slips
 * in on hover, and condition is always visible, because second-hand it decides the sale.
 */
export function ProductCard(props: CardProps) {
  return props.look === "y2k" ? <Y2KCard {...props} /> : props.look === "sleaze" ? <SleazeCard {...props} />
    : props.look === "archive" ? <ArchiveCard {...props} /> : <EditorialCard {...props} />;
}

function EditorialCard({ product, storeId, saved, back, priority = false, feature = false, aspect = "aspect-[3/4]" }: CardProps) {
  const off = discountPercent(product.price, product.originalPrice);
  return (
    <article className="group relative flex flex-col gap-3 transition-transform duration-300 hover:-translate-y-1 motion-reduce:hover:translate-y-0">
      <Tilt>
      <ViewTransition name={`piece-${product.id}`}>
      <div data-cursor={product.available ? "View" : "Sold"} className={`relative overflow-hidden rounded-[var(--card-radius)] bg-paper-raised ${aspect}`}>
        {product.image && (
          <Image
            src={imageUrl(product.image)}
            alt=""
            fill
            priority={priority}
            sizes={feature ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 25vw, 50vw"}
            className={`object-cover transition duration-700 ease-out group-hover:scale-[1.04] motion-reduce:transition-none ${product.hoverImage ? "group-hover:opacity-0" : ""} ${product.available ? "" : "grayscale-[60%]"}`}
          />
        )}
        {product.hoverImage && (
          <Image src={imageUrl(product.hoverImage)} alt="" fill sizes={feature ? "50vw" : "25vw"} className="object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100 motion-reduce:transition-none" />
        )}
        <div className="absolute top-2 left-2 z-10 flex flex-col items-start gap-1">
          {!product.available && <span className="label bg-sold px-2 py-0.5 text-paper">Sold</span>}
          {product.available && off !== null && <span className="label bg-highlight px-2 py-0.5 text-paper">{off}% off</span>}
        </div>
        <WishlistHeart productId={product.id} saved={saved} back={back} title={product.title} />
        {product.available && (
          <div className="absolute bottom-2 left-2 z-10 opacity-100 transition-opacity [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:group-hover:opacity-100">
            <QuickView slug={product.slug} title={product.title} storeId={storeId} />
          </div>
        )}
      </div>
      </ViewTransition>
      </Tilt>
      <div className="flex flex-col gap-1">
        <div className="flex items-baseline justify-between gap-3">
          {product.brand ? <p className="label text-ink-soft">{product.brand}</p> : <span />}
          <p className="label text-ink-soft">{CONDITION_LABELS[product.condition]}</p>
        </div>
        <h3 className={feature ? "display text-3xl leading-tight" : "leading-snug"}>
          <Link href={`/products/${product.slug}`} className="after:absolute after:inset-0 after:z-0">{product.title}</Link>
        </h3>
        <Price price={product.price} original={product.originalPrice} />
      </div>
    </article>
  );
}

/**
 * Y2K Archive: each piece as a flash photo pinned to the wall. The real listing
 * date is burned into the corner; stickers appear only when they are true (listed
 * this week, the only unit, reduced); the price sits on a chrome tag.
 */
function Y2KCard({ product, storeId, saved, back, priority = false, feature = false, aspect = "aspect-[3/4]", index = 0 }: CardProps) {
  const off = discountPercent(product.price, product.originalPrice);
  const stamp = cameraDate(product.publishedAt);
  const fresh = product.available && isNew(product.publishedAt);
  const lastOne = product.available && product.units === 1;
  const tilt = ["-rotate-[0.8deg]", "rotate-[0.6deg]", "rotate-[1deg]", "-rotate-[0.4deg]"][index % 4];
  return (
    <article className={`group relative flex flex-col ${tilt} transition-transform duration-300 hover:rotate-0 motion-reduce:transition-none`}>
      <Tilt>
      <ViewTransition name={`piece-${product.id}`}>
      <div data-cursor={product.available ? "View" : "Sold"}
        className={`flash-photo relative overflow-hidden rounded-[var(--card-radius)] bg-paper-raised ring-1 ring-ink/70 shadow-[0_14px_30px_-18px_rgb(20_20_23/0.7)] ${aspect}`}>
        {product.image && (
          <Image src={imageUrl(product.image)} alt="" fill priority={priority}
            sizes={feature ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 25vw, 50vw"}
            className={`object-cover transition duration-700 ease-out group-hover:scale-[1.05] motion-reduce:transition-none ${product.hoverImage ? "group-hover:opacity-0" : ""} ${product.available ? "" : "grayscale"}`} />
        )}
        {product.hoverImage && (
          <Image src={imageUrl(product.hoverImage)} alt="" fill sizes={feature ? "50vw" : "25vw"}
            className="object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100 motion-reduce:transition-none" />
        )}
        {/* One sticker at most, the most useful one, so each still means something. */}
        <div className={`absolute top-3 left-3 z-10 ${["-rotate-12", "rotate-6", "-rotate-3", "rotate-12"][index % 4]}`}>
          {!product.available ? <span className="sticker block bg-ink px-3 py-1.5 text-sm text-paper">Sold</span>
            : off !== null ? <span className="sticker grid size-14 place-items-center rounded-full bg-[var(--ice)] text-sm">{off}% off</span>
            : fresh ? <span className="sticker grid size-14 place-items-center rounded-full bg-[var(--pink)] text-base">New</span>
            : lastOne ? <span className="sticker block rounded-sm bg-[var(--ice)] px-2 py-1 text-xs">1 of 1</span>
            : null}
        </div>
        <WishlistHeart productId={product.id} saved={saved} back={back} title={product.title} />
        {stamp && <span aria-hidden className="date-stamp absolute right-3 bottom-[13%] z-10 text-xl md:text-2xl">{stamp}</span>}
        {product.available && (
          <div className="absolute bottom-3 left-3 z-10 opacity-100 transition-opacity [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:group-hover:opacity-100">
            <QuickView slug={product.slug} title={product.title} storeId={storeId} />
          </div>
        )}
      </div>
      </ViewTransition>
      </Tilt>
      <p className="chrome-tag relative z-10 -mt-4 ml-3 inline-flex w-fit -rotate-2 items-baseline gap-2 px-3.5 py-1 text-base font-bold transition-transform group-hover:-rotate-4 motion-reduce:transition-none">
        {formatPaise(product.price)}
        {off !== null && product.originalPrice !== null && (
          <s className="text-sm font-normal text-ink-soft"><span className="sr-only">Was </span>{formatPaise(product.originalPrice)}</s>
        )}
      </p>
      <div className="mt-3 flex flex-col gap-1.5">
        <p className="label flex items-center justify-between gap-3 text-[0.8rem] text-ink-soft">
          <span className="inline-flex items-center gap-1.5">
            {product.available ? <><span aria-hidden className="status-light" />Available</> : "Gone"}
            {product.sizes.length > 0 && <span>· {product.sizes.length === 1 ? sizeLabel(product.sizes[0]) : `${product.sizes.length} sizes`}</span>}
          </span>
          <span>{CONDITION_LABELS[product.condition]}</span>
        </p>
        <h3 className={`font-bold leading-tight uppercase [font-stretch:110%] ${feature ? "text-xl md:text-2xl" : "text-[0.95rem]"}`}>
          <Link href={`/products/${product.slug}`} className="after:absolute after:inset-0 after:z-0">{product.title}</Link>
        </h3>
        {product.brand && <p className="font-[family-name:var(--font-bodoni)] text-ink-soft italic">by {product.brand}</p>}
      </div>
    </article>
  );
}

/**
 * Indie Sleaze: the photograph, then the facts a thrift buyer checks, in order.
 * Nothing sits on the photo except Sold or a reduction; one-of-one and stock are
 * stated in words under it, in cherry when there is only one.
 */
function SleazeCard({ product, storeId, saved, back, priority = false, feature = false, aspect = "aspect-[3/4]" }: CardProps) {
  const off = discountPercent(product.price, product.originalPrice);
  const units = product.units ?? 0;
  const stock = !product.available ? "Sold" : units === 1 ? "One of one" : `${units} left`;
  return (
    <article className="group relative flex flex-col gap-3">
      <ViewTransition name={`piece-${product.id}`}>
      <div className={`relative overflow-hidden bg-paper-raised ${aspect}`}>
        {product.image && (
          <Image src={imageUrl(product.image)} alt="" fill priority={priority}
            sizes={feature ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 25vw, 50vw"}
            className={`object-cover transition duration-700 ease-out group-hover:scale-[1.035] motion-reduce:transition-none ${product.hoverImage ? "group-hover:opacity-0" : ""} ${product.available ? "" : "grayscale"}`} />
        )}
        {product.hoverImage && (
          <Image src={imageUrl(product.hoverImage)} alt="" fill sizes={feature ? "50vw" : "25vw"}
            className="object-cover opacity-0 transition duration-500 group-hover:scale-[1.035] group-hover:opacity-100 motion-reduce:transition-none" />
        )}
        {(!product.available || off !== null) && (
          <span className={`absolute top-0 left-0 z-10 px-2.5 py-1.5 text-xs font-semibold ${product.available ? "bg-[var(--pop)] text-paper" : "bg-ink text-paper"}`}>
            {product.available ? `${off}% off` : "Sold"}
          </span>
        )}
        <WishlistHeart productId={product.id} saved={saved} back={back} title={product.title} />
        {product.available && (
          <div className="absolute bottom-2 left-2 z-10 opacity-100 transition-opacity [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:group-hover:opacity-100">
            <QuickView slug={product.slug} title={product.title} storeId={storeId} />
          </div>
        )}
      </div>
      </ViewTransition>
      <div className="flex flex-col gap-1 border-t border-ink pt-2">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className={feature ? "display text-2xl leading-none md:text-3xl" : "font-medium leading-snug"}>
            <Link href={`/products/${product.slug}`} className="after:absolute after:inset-0 after:z-0">{product.title}</Link>
          </h3>
          <p className="shrink-0 font-semibold tabular-nums">
            {off !== null && product.originalPrice !== null && <s className="mr-1.5 font-normal text-ink-soft"><span className="sr-only">Was </span>{formatPaise(product.originalPrice)}</s>}
            {off !== null && <span className="sr-only">now </span>}{formatPaise(product.price)}
          </p>
        </div>
        {product.brand && <p className="caption-italic text-ink-soft">{product.brand}</p>}
        <p className="label flex flex-wrap gap-x-3 text-ink-soft">
          {product.sizes.length > 0 && <span>{product.sizes.length === 1 ? sizeLabel(product.sizes[0]) : `${product.sizes.length} sizes`}</span>}
          <span>{CONDITION_LABELS[product.condition]}</span>
          <span className={product.available && units === 1 ? "font-semibold text-[var(--pop)]" : ""}>{stock}</span>
        </p>
      </div>
    </article>
  );
}

/** A short catalogue reference derived from the product's id: the same on its card and its page. */
export const archiveRef = (id: string) => `Ref. ${id.replace(/-/g, "").slice(0, 6).toUpperCase()}`;

/** The labels a piece has earned, most important first; at most two are shown. */
export function archiveLabels(product: Card, now = Date.now()) {
  const off = discountPercent(product.price, product.originalPrice);
  const units = product.units ?? 0;
  const labels: { text: string; tone: "ink" | "rust" | "paper" | "denim" }[] = [];
  if (!product.available) labels.push({ text: "Sold", tone: "ink" });
  else {
    if (isNew(product.publishedAt, now)) labels.push({ text: "New drop", tone: "rust" });
    if (off !== null) labels.push({ text: `${off}% off`, tone: "rust" });
    if (units === 1) labels.push({ text: "One of one", tone: "paper" });
    else if (units > 1 && units <= 3) labels.push({ text: "Low stock", tone: "denim" });
  }
  return labels.slice(0, 2);
}

const TONES = { ink: "bg-ink text-paper", rust: "bg-[var(--rust)] text-paper", paper: "bg-paper text-ink ring-1 ring-ink", denim: "bg-[var(--denim)] text-paper" } as const;

/**
 * Underground Archive: the photograph as it was shot, labels only when the data
 * earns them (new this week, reduced, one of one, low stock, sold), then the
 * facts a thrift buyer checks, set like an archive index card.
 */
function ArchiveCard({ product, storeId, saved, back, priority = false, aspect = "aspect-[3/4]" }: CardProps) {
  const off = discountPercent(product.price, product.originalPrice);
  const labels = archiveLabels(product);
  const size = product.sizes.length === 1 ? sizeLabel(product.sizes[0]) : product.sizes.length ? `${product.sizes.length} sizes` : null;
  return (
    <article className="group relative flex flex-col gap-2.5">
      <ViewTransition name={`piece-${product.id}`}>
      <div className={`relative overflow-hidden bg-paper-raised ${aspect}`}>
        {product.image && (
          <Image src={imageUrl(product.image)} alt="" fill priority={priority} sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw"
            className={`object-cover transition duration-700 ease-out group-hover:scale-[1.04] motion-reduce:transition-none ${product.hoverImage ? "group-hover:opacity-0" : ""} ${product.available ? "" : "grayscale"}`} />
        )}
        {product.hoverImage && (
          <Image src={imageUrl(product.hoverImage)} alt="" fill sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw"
            className="object-cover opacity-0 transition duration-500 group-hover:scale-[1.04] group-hover:opacity-100 motion-reduce:transition-none" />
        )}
        {labels.length > 0 && (
          <ul aria-label="Labels" className="absolute top-2.5 left-2.5 z-10 flex flex-col items-start gap-1.5">
            {labels.map((l) => <li key={l.text} className={`ua-sticker ${TONES[l.tone]}`}>{l.text}</li>)}
          </ul>
        )}
        <WishlistHeart productId={product.id} saved={saved} back={back} title={product.title} />
        {product.available && (
          <div className="absolute bottom-2 left-2 z-10 opacity-100 transition-opacity [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:group-hover:opacity-100">
            <QuickView slug={product.slug} title={product.title} storeId={storeId} />
          </div>
        )}
      </div>
      </ViewTransition>
      <div className="flex flex-col gap-1">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-semibold leading-snug [text-wrap:pretty]">
            <Link href={`/products/${product.slug}`} className="after:absolute after:inset-0 after:z-0 group-hover:underline group-hover:decoration-[var(--rust)] group-hover:decoration-2 group-hover:underline-offset-4">{product.title}</Link>
          </h3>
          <p className="shrink-0 font-semibold tabular-nums">
            {off !== null && product.originalPrice !== null && <s className="mr-1.5 font-normal text-ink-soft"><span className="sr-only">Was </span>{formatPaise(product.originalPrice)}</s>}
            {off !== null && <span className="sr-only">now </span>}{formatPaise(product.price)}
          </p>
        </div>
        <p className="ua-mono flex flex-wrap gap-x-2.5 gap-y-0.5 text-[0.6875rem] text-ink-soft">
          {size && <span>{size}</span>}
          <span>{CONDITION_LABELS[product.condition]}</span>
          {product.categoryName && <span>{product.categoryName}</span>}
          {product.brand && <span className="text-ink">{product.brand}</span>}
        </p>
      </div>
    </article>
  );
}

/** Masonry proportions: they repeat in a fixed order, so the feed looks curated rather than random. */
const ARCHIVE_ASPECTS = ["aspect-[3/4]", "aspect-[4/5]", "aspect-[2/3]", "aspect-[4/5]", "aspect-square", "aspect-[3/4]", "aspect-[2/3]"] as const;

/**
 * Where each piece sits in the editorial grid. Six placements repeat: widths,
 * proportions and drops all differ, so a page of pieces reads like a lookbook
 * spread, while the order still follows reading order. Phones get a staggered
 * two-up with every fifth piece full width.
 */
const PLACEMENTS = [
  { cell: "col-span-2 lg:col-span-5", aspect: "aspect-[4/5]", feature: true },
  { cell: "lg:col-span-3 lg:mt-24", aspect: "aspect-[3/4]", feature: false },
  { cell: "mt-10 lg:col-span-4 lg:mt-8", aspect: "aspect-square", feature: false },
  { cell: "lg:col-span-3", aspect: "aspect-[3/4]", feature: false },
  { cell: "mt-10 lg:col-span-4 lg:mt-20", aspect: "aspect-[4/5]", feature: false },
  { cell: "col-span-2 lg:col-span-5 lg:mt-6", aspect: "aspect-[5/4]", feature: true },
] as const;

export async function ProductGrid({ products, storeId, savedIds = [], back = "/", priorityCount = 0, editorial = true }: {
  products: Card[]; storeId: string; savedIds?: string[]; back?: string; priorityCount?: number; editorial?: boolean;
}) {
  const theme = (await getStorefront())?.settings.theme;
  const look = theme === "y2k_archive" ? "y2k" : theme === "indie_sleaze" ? "sleaze" : theme === "underground_archive" ? "archive" : "default";
  const saved = new Set(savedIds);
  if (look === "archive") {
    // A Pinterest-style feed: columns of mixed proportions, read top to bottom.
    return (
      <ul className="ua-masonry columns-2 gap-x-3 md:columns-3 md:gap-x-5 xl:columns-4">
        {products.map((product, index) => (
          <li key={product.id} className="mb-9 md:mb-12">
            <ProductCard product={product} storeId={storeId} saved={saved.has(product.id)} back={back} priority={index < priorityCount}
              aspect={ARCHIVE_ASPECTS[index % ARCHIVE_ASPECTS.length]} look="archive" index={index} />
          </li>
        ))}
      </ul>
    );
  }
  // Indie Sleaze keeps an even grid: the photographs carry the page, not the layout.
  const asymmetric = editorial && look !== "sleaze" && products.length > 3;
  return (
    <ul className={asymmetric ? `grid grid-cols-2 items-start gap-x-4 ${look === "y2k" ? "gap-y-16" : "gap-y-14"} lg:grid-cols-12 lg:gap-x-6` : "grid grid-cols-2 items-start gap-x-4 gap-y-12 lg:grid-cols-4"}>
      {products.map((product, index) => {
        const place = asymmetric ? PLACEMENTS[index % PLACEMENTS.length] : null;
        return (
          <li key={product.id} className={place?.cell ?? ""}>
            <ProductCard product={product} storeId={storeId} saved={saved.has(product.id)} back={back} priority={index < priorityCount}
              feature={place?.feature ?? false} aspect={place?.aspect} look={look} index={index} />
          </li>
        );
      })}
    </ul>
  );
}
