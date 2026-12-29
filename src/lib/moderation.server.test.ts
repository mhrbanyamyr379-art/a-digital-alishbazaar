import { describe,expect,it,vi } from "vitest";
import type {SupabaseClient} from "@supabase/supabase-js";
import type {Database} from "@/integrations/supabase/types";
import {dispatchModeration} from "./moderation.server";
function fixture(images:string[]=[]) {
 const seller="83fcbcbd-9f26-41f5-804a-b7c62cc7b3a7";
 const info=vi.fn(async()=>({data:{size:10},error:null}));
 const download=vi.fn(async()=>({data:new Blob(["photo data"]),error:null}));
 const from=vi.fn((_table:string)=>({delete:()=>({eq:async()=>({error:null})}),insert:async()=>({error:null})}));
 const rpc=vi.fn(async(name:string)=> {
  if(name==="claim_moderation_jobs")return {data:[{listing_id:"listing-fixture",revision:7}],error:null};
  if(name==="moderation_context")return {data:{listing:{id:"listing-fixture",seller_id:seller,title:"Clean موټر car",description:"Good condition",price:100,negotiable:false,contact_phone:null,contact_whatsapp:null},images,duplicate_title:false,duplicate_path:false,reports:0,reference_count:0,median_price:null},error:null};
  if(name==="moderation_duplicate_photo")return {data:false,error:null};
  return {data:null,error:null};
 });
 return {client:{rpc,from,storage:{from:()=>({info,download})}} as unknown as SupabaseClient<Database>,rpc,from,info,download,seller};
}
describe("durable review worker",()=>{
 it("only updates private review data, never listing publication",async()=>{const f=fixture();expect(await dispatchModeration(f.client,"test")).toEqual({processed:1,claimed:1});expect(f.from.mock.calls.every(([name])=>name==="listing_photo_hashes")).toBe(true);expect(f.rpc).toHaveBeenCalledWith("settle_moderation_job",expect.objectContaining({_success:true,_revision:7,_reasons:[]}));});
 it("never downloads another seller's photo",async()=>{const f=fixture(["00000000-0000-0000-0000-000000000000/photo.webp"]);await dispatchModeration(f.client,"test");expect(f.info).not.toHaveBeenCalled();expect(f.download).not.toHaveBeenCalled();});
 it("hashes an owned photo only after checking its size",async()=>{const path="83fcbcbd-9f26-41f5-804a-b7c62cc7b3a7/photo.webp";const f=fixture([path]);await dispatchModeration(f.client,"test");expect(f.info).toHaveBeenCalledWith(path);expect(f.download).toHaveBeenCalledWith(path);});
 it("does not load oversized photo bodies",async()=>{const path="83fcbcbd-9f26-41f5-804a-b7c62cc7b3a7/photo.webp";const f=fixture([path]);f.info.mockResolvedValue({data:{size:9*1024*1024},error:null});await dispatchModeration(f.client,"test");expect(f.download).not.toHaveBeenCalled();});
});
