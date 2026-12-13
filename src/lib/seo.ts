import { CATEGORIES, categoryById } from '@/data/categories';
import { provinceById } from '@/data/provinces';
export const SITE_URL = 'https://a-digital-alishbazaar.lovable.app';
export const SEO_PAGE_SIZE = 24;
export interface BrowseParams { cat?: string; prov?: string; q?: string; sub?: string; city?: string; cond?: string; days?: number; rating?: number; min?: number; max?: number; sort?: string }
const TOPICS: Record<string, string> = {
  cars: 'خرید و فروش موتر نو و دست‌دوم', property: 'خرید، فروش و کرایه خانه و زمین', jobs: 'وظایف و فرصت‌های کاری',
  electronics: 'خرید و فروش لوازم الکترونیکی', mobiles: 'خرید و فروش موبایل نو و دست‌دوم', services: 'خدمات و کارهای مسلکی',
  fashion: 'پوشاک و لوازم زیبایی', home: 'خانه و لوازم آشپزخانه', business: 'تجارت و تجهیزات کسب‌وکار', education: 'تحصیل و خدمات آموزشی',
  agriculture: 'باغ، زراعت و لوازم کشاورزی', animals: 'حیوانات و لوازم نگهداری', others: 'آگهی‌های متفرقه', baby: 'لوازم کودک و نوزاد', sports: 'ورزش و سرگرمی',
};
export function simpleBrowse(p: BrowseParams) {
  return !p.q && !p.sub && !p.city && !p.cond && !p.days && !p.rating && !p.min && !p.max && (!p.sort || p.sort === 'newest');
}
export function browsePath(cat = '', prov = '') {
  const qs = new URLSearchParams();
  if (categoryById(cat)) qs.set('cat', cat);
  if (provinceById(prov)) qs.set('prov', prov);
  return '/' + (qs.size ? '?' + qs.toString() : '');
}
export function browseSeo(p: BrowseParams, count: number | null) {
  const cat = categoryById(p.cat), prov = provinceById(p.prov);
  const invalid = (!!p.cat && !cat) || (!!p.prov && !prov);
  const topic = cat ? TOPICS[cat.id] ?? cat.fa : 'خرید و فروش آنلاین';
  const place = prov ? `ولایت ${prov.fa}` : 'افغانستان';
  const heading = cat || prov ? `${topic} در ${place}` : 'الیش؛ بازار آنلاین خرید و فروش در افغانستان';
  const title = `${heading} | Alish الیش`;
  const description = cat
    ? `آگهی‌های ${cat.fa} در ${place} را در الیش ببینید. ${topic}؛ جست‌وجو و انتخاب آگهی‌های واقعی با قیمت و موقعیت فروشنده.`
    : `در الیش آگهی‌های موتر، املاک، وظایف، موبایل و دیگر کالاها و خدمات در ${place} را جست‌وجو کنید. خرید و فروش محلی با پشتیبانی دری و پشتو.`;
  const indexable = !invalid && simpleBrowse(p) && ((!cat && !prov) || (count !== null && count > 0));
  return { title, description, heading, url: SITE_URL + browsePath(p.cat, p.prov), indexable };
}
export function jsonLd(value: unknown) { return JSON.stringify(value).replace(/</g, '\\u003c'); }
export function xmlEscape(value: string) { return value.replace(/[<>&"']/g, c => ({ '<':'&lt;', '>':'&gt;', '&':'&amp;', '"':'&quot;', "'":'&apos;' }[c]!)); }
export function listingIndexable(l: { status?: string | null; expires_at?: string | null } | null, now = Date.now()) {
  return !!l && l.status === 'active' && (!l.expires_at || Date.parse(l.expires_at) > now);
}
export const CATEGORY_IDS = CATEGORIES.map(c => c.id);
