import { createFileRoute } from '@tanstack/react-router';
import type {} from '@tanstack/react-start';
import { SITE_URL, browsePath, xmlEscape } from '@/lib/seo';
import { categoryById } from '@/data/categories';
import { provinceById } from '@/data/provinces';

export const Route = createFileRoute('/sitemap.xml')({
  server: { handlers: { GET: async () => {
    try {
      const { seoPublicClient } = await import('@/lib/seo-public.server');
      const client = seoPublicClient();
      const now = new Date().toISOString();
      const readPage = async (from: number) => {
        const result = await client.from('listings').select('id,seller_id,category,province')
          .eq('status','active').or(`expires_at.is.null,expires_at.gt.${now}`)
          .order('id').range(from,from+499);
        if (result.error) throw result.error;
        return result.data ?? [];
      };
      // Fail before returning an apparently successful empty sitemap when public access fails.
      const first = await readPage(0);
      const encoder = new TextEncoder();
      const stream = new ReadableStream<Uint8Array>({ async start(controller) {
        try {
          const emit = (text: string) => controller.enqueue(encoder.encode(text));
          const entry = (path: string) => emit(`<url><loc>${xmlEscape(SITE_URL+path)}</loc></url>\n`);
          emit('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n');
          for (const path of ['/', '/about', '/faq', '/help', '/contact', '/privacy', '/terms']) entry(path);
          const browse = new Set<string>(), sellers = new Set<string>();
          let page = first, from = 0, urls = 7;
          while (page.length) {
            for (const l of page) {
              if (++urls > 48000) throw new Error('Sitemap needs splitting');
              entry(`/listing/${l.id}`);
              if (categoryById(l.category)) browse.add(browsePath(l.category));
              if (provinceById(l.province)) {
                browse.add(browsePath('',l.province));
                if (categoryById(l.category)) browse.add(browsePath(l.category,l.province));
              }
              sellers.add(l.seller_id);
            }
            if (page.length < 500) break;
            from += 500;
            page = await readPage(from);
          }
          for (const path of browse) entry(path);
          // Include only publicly visible sellers with live content, never empty account pages.
          const ids = [...sellers];
          for (let i=0;i<ids.length;i+=500) {
            const result = await client.from('profiles').select('id').eq('is_banned',false).in('id',ids.slice(i,i+500));
            if (result.error) throw result.error;
            for (const seller of result.data ?? []) entry(`/seller/${seller.id}`);
          }
          // updated_at also tracks counters/actions, not necessarily significant page edits; omit lastmod.
          emit('</urlset>'); controller.close();
        } catch (error) { controller.error(error); }
      } });
      return new Response(stream, { headers: { 'Content-Type':'application/xml; charset=utf-8', 'Cache-Control':'public, max-age=300' } });
    } catch {
      return new Response('Sitemap temporarily unavailable', { status:503, headers:{ 'Cache-Control':'no-store' } });
    }
  } } },
});
