import { beforeEach, describe, it, expect, vi } from 'vitest';
const { batches, queryError, profileError, ranges, mockClient } = vi.hoisted(()=>{
  const batches: unknown[][] = [];
  const queryError = { value:false }, profileError={value:false}, ranges:number[]=[];
  const mockClient = { from: (table:string)=>{
    const q:any={select:()=>q,eq:()=>q,or:()=>q,order:()=>q,
      range:(from:number)=>{ranges.push(from);return Promise.resolve({data:batches[Math.floor(from/500)] ?? [],error:queryError.value ? new Error('denied'):null});},
      in:()=>Promise.resolve({data:[{id:'seller'}],error:profileError.value ? new Error('denied'):null})};return q;
  }};
  return {batches,queryError,profileError,ranges,mockClient};
});
vi.mock('@tanstack/react-router',()=>({createFileRoute:()=> (config:unknown)=>config}));
vi.mock('./seo-public.server',()=>({seoPublicClient:()=>mockClient}));
import { Route } from '@/routes/sitemap[.]xml';
const get = () => (Route as any).server.handlers.GET() as Promise<Response>;
beforeEach(()=>{batches.length=0;ranges.length=0;queryError.value=false;profileError.value=false;});
describe('public sitemap',()=>{
  it('keeps real existing browse URLs and omits auth and empty pages',async()=>{
    batches.push([{id:'listing',seller_id:'seller',category:'cars',province:'kabul'}]);
    const response=await get(), xml=await response.text();
    expect(response.status).toBe(200);
    expect(xml).toContain('/?cat=cars&amp;prov=kabul');
    expect(xml).toContain('/seller/seller');
    expect(xml).not.toContain('/auth');
    expect(xml).not.toContain('nuristan');
    expect(xml).not.toContain('cat=baby');
    expect(xml).not.toContain('<lastmod>');
  });
  it('paginates instead of silently truncating the listing source',async()=>{
    batches.push(Array.from({length:500},(_,i)=>({id:'a'+i,seller_id:'seller',category:'cars',province:'kabul'})),[{id:'last',seller_id:'seller',category:'cars',province:'kabul'}]);
    const xml=await (await get()).text();
    expect(ranges).toEqual([0,500]);expect(xml).toContain('/listing/last');
  });
  it('does not report an empty valid sitemap when public read fails',async()=>{
    queryError.value=true; const response=await get();expect(response.status).toBe(503);
    expect(await response.text()).not.toContain('<urlset');
  });
  it('aborts instead of completing partial XML on a later read failure',async()=>{
    batches.push([{id:'listing',seller_id:'seller',category:'cars',province:'kabul'}]);profileError.value=true;
    await expect((await get()).text()).rejects.toThrow('denied');
  });
});
