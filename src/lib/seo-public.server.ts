import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { categoryById } from '@/data/categories';
import { provinceById } from '@/data/provinces';
import { SEO_PAGE_SIZE, simpleBrowse, type BrowseParams } from './seo';
import type { ListingCardData } from '@/components/ListingCard';
export function seoPublicClient() {
  const key = process.env['SUPABASE_PUBLISHABLE_KEY']!;
  return createClient<Database>(process.env['SUPABASE_URL']!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization');
      headers.set('apikey', key);
      return fetch(input, { ...init, headers });
    } },
  });
}
export async function publicBrowse(p: BrowseParams) {
  if (!simpleBrowse(p) || (p.cat && !categoryById(p.cat)) || (p.prov && !provinceById(p.prov))) return { count: null, page: null };
  let query = seoPublicClient().from('listings')
    .select('id,title,price,original_price,currency,province,city,created_at,is_featured,listing_images(url,position)', { count: 'exact' })
    .eq('status','active').or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`);
  if (p.cat) query = query.eq('category',p.cat);
  if (p.prov) query = query.eq('province',p.prov);
  const { data, error, count } = await query.order('is_featured', { ascending: false }).order('created_at', { ascending: false }).range(0,SEO_PAGE_SIZE-1);
  if (error) throw error;
  const items: ListingCardData[] = (data ?? []).map(l => ({
    id:l.id,title:l.title,price:Number(l.price),original_price:l.original_price == null ? null : Number(l.original_price),currency:l.currency,
    province:l.province,city:l.city,created_at:l.created_at,is_featured:l.is_featured,
    image:[...(l.listing_images ?? [])].sort((a,b)=>a.position-b.position)[0]?.url ?? null,
  }));
  return { count: count ?? 0, page: { items, nextPage: items.length === SEO_PAGE_SIZE ? 1 : null } };
}
export async function publicListingMeta(id: string) {
  const { data, error } = await seoPublicClient().from('listings')
    .select('id,title,description,price,currency,category,province,status,expires_at,listing_images(url,position)')
    .eq('id',id).maybeSingle();
  if (error) throw error;
  return data;
}
