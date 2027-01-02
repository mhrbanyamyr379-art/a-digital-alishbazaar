import { Link } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { formatPrice, timeAgo, toLocalDigits } from "@/lib/format";
import { getDiscount } from "@/lib/discount";
import { provinceById, cityName } from "@/data/provinces";
import { cn } from "@/lib/utils";
import { StorageImage } from "@/components/StorageImage";
import { useNetworkProfile } from "@/lib/network-profile";

export interface ListingCardData {
  id: string;
  title: string;
  price: number;
  original_price?: number | null;
  currency: string;
  province: string;
  city: string | null;
  created_at: string;
  image?: string | null;
  is_featured?: boolean;
  status?: string | null;
}

export function ListingCard({
  listing,
  index = 0,
  isFavorite,
  onToggleFavorite,
}: {
  listing: ListingCardData;
  index?: number;
  isFavorite?: boolean;
  onToggleFavorite?: (id: string) => void;
}) {
  const { lang, locName, t } = useI18n();
  const prov = provinceById(listing.province);
  const isSold = listing.status === "sold";
  const network = useNetworkProfile();
  const discount = getDiscount(listing.price, listing.original_price);

  return (
    <Link
      to="/listing/$id"
      params={{ id: listing.id }}
      preload={network === "fast" ? "intent" : false}
      className="animate-listing group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-lg"
      style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        <StorageImage
          bucket="listings"
          variant="card"
          path={listing.image}
          alt={listing.title}
          className={cn(
            "h-full w-full object-cover transition-transform duration-300 group-hover:scale-105",
            isSold && "opacity-50 grayscale",
          )}
        />
        {isSold && (
          <span className="absolute inset-x-0 bottom-0 bg-destructive/90 py-1 text-center text-[11px] font-black uppercase tracking-wide text-destructive-foreground">
            {t("sold")}
          </span>
        )}
        {listing.is_featured && !isSold && (
          <span className="absolute top-2 end-2 rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-accent-foreground shadow-sm">
            ★
          </span>
        )}
        {onToggleFavorite && (
          <button
            type="button"
            aria-label={t("favorites")}
            onClick={(e) => {
              e.preventDefault();
              onToggleFavorite(listing.id);
            }}
            className="absolute top-2 start-2 flex size-8 items-center justify-center rounded-full bg-black/25 text-white backdrop-blur-md transition-colors hover:bg-black/40"
          >
            <Heart className={cn("size-4", isFavorite && "fill-accent text-accent")} />
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1 p-3">
        <div className="flex items-baseline gap-1.5">
          <span className="font-display text-base font-black leading-none tracking-tight">
            {formatPrice(listing.price, listing.currency, lang)}
          </span>
        </div>
        <h3 className="line-clamp-2 text-xs font-bold leading-snug">{listing.title}</h3>
        {discount && (
          <div className="listing-discount flex items-center justify-between gap-1.5">
            <div className="flex min-w-0 flex-col items-start" dir="ltr">
              <span className="truncate text-[11px] text-muted-foreground line-through">
                {formatPrice(discount.original, listing.currency, lang)}
              </span>
              <span className="truncate text-sm font-black text-primary">
                {formatPrice(listing.price, listing.currency, lang)}
              </span>
            </div>
            <span className="shrink-0 rounded-full bg-destructive px-2 py-0.5 text-[11px] font-black text-destructive-foreground">
              {toLocalDigits(discount.percent, lang)}٪ {t("discountOff")}
            </span>
          </div>
        )}
        <div className="mt-auto flex items-center justify-between border-t border-border pt-2 text-[10px] font-mono text-muted-foreground">
          <span className="truncate">{prov ? locName(prov) : cityName(listing.province, listing.city, lang)}</span>
          <span className="shrink-0 ps-1">{timeAgo(listing.created_at, lang)}</span>
        </div>
      </div>
    </Link>
  );
}

export function ListingCardSkeleton() {
  return (
    <div className="listing-card-skeleton flex flex-col overflow-hidden rounded-xl border border-border/60 bg-card">
      <div className="aspect-[4/3] animate-pulse bg-muted" />
      <div className="flex flex-col gap-2 p-3">
        <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
        <div className="h-3 w-full animate-pulse rounded bg-muted" />
        <div className="mt-2 flex justify-between border-t border-border pt-2">
          <div className="h-2 w-10 animate-pulse rounded bg-muted" />
          <div className="h-2 w-8 animate-pulse rounded bg-muted" />
        </div>
      </div>
    </div>
  );
}
