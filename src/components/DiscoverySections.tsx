import { Link } from "@tanstack/react-router";
import { Sparkles, Clock, ChevronRight, Flame } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { CATEGORIES } from "@/data/categories";
import { CATEGORY_PHOTOS } from "@/data/category-photos";
import { ListingCard, ListingCardSkeleton, type ListingCardData } from "@/components/ListingCard";
import {
  useFeaturedListings,
  useRecentlyViewed,
} from "@/hooks/useDiscovery";
import { useAuth } from "@/lib/auth";
import { useFavoriteIds, useToggleFavorite } from "@/hooks/useFavorites";
import { useNavigate } from "@tanstack/react-router";

export function CategoryGrid({ onPickCategory }: { onPickCategory: (id: string) => void }) {
  const { t, locName } = useI18n();

  return (
    <section className="home-category-section">
      <SectionHeader icon={<Flame className="size-4 text-accent" />} title={t("popularCategories")} />
      <div data-testid="home-category-grid" className="grid grid-cols-4 gap-2 px-4 pb-1 pt-3 sm:grid-cols-6 sm:gap-3 lg:grid-cols-8">
        {CATEGORIES.map((c) => (
          <button
            type="button"
            key={c.id}
            onClick={() => onPickCategory(c.id)}
            className="home-category-card group flex min-w-0 flex-col overflow-hidden border border-border/60 bg-card text-card-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {/* Preserve the existing intrinsic card/row size while redistributing its visible content. */}
            <span aria-hidden="true" className="home-category-sizer flex w-full flex-col">
              <span className="aspect-[5/4] w-full" />
              <span className="home-category-size-caption flex w-full flex-1 items-center justify-between gap-1 text-start">
                <span className="min-w-0 flex-1 font-bold">{locName(c)}</span>
                <span className="size-4 shrink-0 sm:size-5" />
              </span>
            </span>
            <img
              src={CATEGORY_PHOTOS[c.id]}
              alt=""
              width={480}
              height={480}
              loading="lazy"
              decoding="async"
              className="home-category-photo w-full object-cover"
            />
            <span className="home-category-caption flex w-full items-center justify-center text-center">
              <span className="min-w-0 font-bold">{locName(c)}</span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

export function DiscoverySections() {
  const { t } = useI18n();
  const { user } = useAuth();
  const featured = useFeaturedListings();
  const viewed = useRecentlyViewed();
  const { data: favIds } = useFavoriteIds();
  const toggleFav = useToggleFavorite();
  const navigate = useNavigate();

  const favorite = (id: string) => toggleFav.toggle(id, !!favIds?.has(id));


  return (
    <div className="flex flex-col gap-6 py-4">
      {/* Featured strip */}
      {(featured.isLoading || (featured.data?.length ?? 0) > 0) && (
        <section>
          <SectionHeader icon={<Sparkles className="size-4 text-accent" />} title={t("featuredListings")} />
          <HorizontalStrip
            loading={featured.isLoading}
            items={featured.data ?? []}
            favIds={favIds}
            onFav={favorite}
          />
        </section>
      )}

      {/* Recently viewed */}
      {user && (viewed.isLoading || (viewed.data?.length ?? 0) > 0) && (
        <section>
          <SectionHeader icon={<Clock className="size-4 text-accent" />} title={t("recentlyViewed")} />
          <HorizontalStrip
            loading={viewed.isLoading}
            items={viewed.data ?? []}
            favIds={favIds}
            onFav={favorite}
          />
        </section>
      )}
    </div>
  );
}

function SectionHeader({ icon, title, href }: { icon: React.ReactNode; title: string; href?: string }) {
  return (
    <div className="flex items-center justify-between px-4">
      <h2 className="flex items-center gap-2 font-display text-base font-black tracking-tight">
        {icon}
        {title}
      </h2>
      {href && (
        <Link to={href} className="flex items-center gap-0.5 text-xs font-semibold text-muted-foreground">
          <ChevronRight className="size-3.5" />
        </Link>
      )}
    </div>
  );
}

function HorizontalStrip({
  loading,
  items,
  favIds,
  onFav,
}: {
  loading: boolean;
  items: ListingCardData[];
  favIds: Set<string> | undefined;
  onFav: (id: string) => void;
}) {
  return (
    <div className="no-scrollbar flex gap-3 overflow-x-auto px-4 pb-1 pt-3">
      {loading &&
        Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="w-40 flex-none">
            <ListingCardSkeleton />
          </div>
        ))}
      {items.map((l, i) => (
        <div key={l.id} className="w-40 flex-none">
          <ListingCard
            listing={l}
            index={i}
            isFavorite={favIds?.has(l.id)}
            onToggleFavorite={() => onFav(l.id)}
          />
        </div>
      ))}
    </div>
  );
}
