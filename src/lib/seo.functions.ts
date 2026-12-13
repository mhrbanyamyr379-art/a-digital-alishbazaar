import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
export const getBrowseSeo = createServerFn({ method: 'GET' })
  .inputValidator(z.object({ cat:z.string().max(100).optional(), prov:z.string().max(100).optional(), q:z.string().optional(), sub:z.string().optional(), city:z.string().optional(), cond:z.string().optional(), days:z.number().optional(), rating:z.number().optional(), min:z.number().optional(), max:z.number().optional(), sort:z.string().optional() }))
  .handler(async ({ data }) => {
    try { const { publicBrowse } = await import('./seo-public.server'); return await publicBrowse(data); }
    catch { return { count:null, page:null }; }
  });
export const getListingSeo = createServerFn({ method: 'GET' })
  .inputValidator(z.object({ id:z.string().uuid() }))
  .handler(async ({ data }) => {
    try { const { publicListingMeta } = await import('./seo-public.server'); return await publicListingMeta(data.id); }
    catch { return null; }
  });
