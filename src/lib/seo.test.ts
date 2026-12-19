import { describe, it, expect } from 'vitest';
import { CATEGORIES } from '@/data/categories';
import { PROVINCES } from '@/data/provinces';
import { browseSeo, browsePath, listingIndexable, listingShareImage, HOME_SHARE_IMAGE, SITE_URL, jsonLd, xmlEscape } from './seo';
describe('Alish organic search policy',()=>{
  const now = Date.parse('2026-12-19T00:00:00Z');
  const path = '709a737e-4943-4302-8aac-03a865af22df/listing/main.jpg';
  it('shares the primary active public photo through the protected public handler',()=>{
    const image = listingShareImage({status:'active', expires_at:'2027-01-01T00:00:00Z', listing_images:[{url:path.replace('main','second'),position:1},{url:path,position:0}]},now);
    expect(image).toBe(SITE_URL+'/api/public/photo?bucket=listings&path='+encodeURIComponent(path));
  });
  it.each(['draft','pending','sold','expired','rejected','inactive'])('never emits a photo for %s listings',(status)=>{
    expect(listingShareImage({status,listing_images:[{url:path,position:0}]},now)).toBeNull();
  });
  it('never emits photos for expired active listings',()=>{
    expect(listingShareImage({status:'active',expires_at:'2026-12-18T00:00:00Z',listing_images:[{url:path,position:0}]},now)).toBeNull();
  });
  it('never emits photos for deleted, missing or private rows absent from anonymous reads',()=>{
    expect(listingShareImage(null,now)).toBeNull();
  });
  it('uses the generic cover only for active public listings without a usable photo',()=>{
    expect(listingShareImage({status:'active',listing_images:[]},now)).toBe(HOME_SHARE_IMAGE);
    expect(listingShareImage({status:'active',listing_images:[{url:'https://example.com/private.jpg',position:0}]},now)).toBe(HOME_SHARE_IMAGE);
  });
  it('keeps 15 existing category URLs and distinct Dari titles',()=>{
    expect(CATEGORIES).toHaveLength(15);
    const titles = CATEGORIES.map(c=>browseSeo({cat:c.id},1).title);
    expect(new Set(titles).size).toBe(15);
    for(const c of CATEGORIES) expect(browsePath(c.id)).toBe('/?cat='+c.id);
  });
  it('indexes provinces only with real content, for all 34 provinces',()=>{
    expect(PROVINCES).toHaveLength(34);
    for(const p of PROVINCES){
      expect(browseSeo({prov:p.id},0).indexable).toBe(false);
      expect(browseSeo({prov:p.id},null).indexable).toBe(false);
      expect(browseSeo({prov:p.id},1).indexable).toBe(true);
    }
  });
  it('does not index empty category or combination pages',()=>{
    expect(browseSeo({cat:'baby'},0).indexable).toBe(false);
    expect(browseSeo({cat:'cars',prov:'kabul'},0).indexable).toBe(false);
    expect(browseSeo({cat:'cars',prov:'kabul'},1).url).toContain('/?cat=cars&prov=kabul');
  });
  it('does not index duplicate search and detailed filter pages',()=>{
    for(const p of [{q:'موتر'},{sub:'sedan'},{city:'Kabul City'},{cond:'new'},{days:1},{rating:4},{min:1},{max:10},{sort:'price_low'},{cat:'invalid'},{prov:'invalid'}]) expect(browseSeo(p,3).indexable).toBe(false);
    expect(browseSeo({},null).indexable).toBe(true);
  });
  it('excludes missing, inactive and expired listings',()=>{
    const now = Date.parse('2026-12-13T00:00:00Z');
    expect(listingIndexable(null,now)).toBe(false);
    expect(listingIndexable({status:'sold'},now)).toBe(false);
    expect(listingIndexable({status:'active',expires_at:'2026-12-12T00:00:00Z'},now)).toBe(false);
    expect(listingIndexable({status:'active',expires_at:null},now)).toBe(true);
    expect(listingIndexable({status:'active',expires_at:'2026-12-14T00:00:00Z'},now)).toBe(true);
  });
  it('escapes query combinations in sitemap XML',()=>expect(xmlEscape('/?cat=cars&prov=kabul')).toBe('/?cat=cars&amp;prov=kabul'));
  it('cannot turn seller text into executable JSON-LD markup',()=>{
    const text = jsonLd({name:'</script><script>alert(1)</script>'});
    expect(text).not.toContain('<');
    expect(JSON.parse(text).name).toBe('</script><script>alert(1)</script>');
  });
});
