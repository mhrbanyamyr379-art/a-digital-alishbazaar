import { useQuery } from "@tanstack/react-query";
import { BadgeCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { moderationText } from "@/lib/moderation";
export function SellerVerification({sellerId}:{sellerId:string}) {
 const {lang}=useI18n(); const m=(k:string)=>moderationText(lang,k);
 const q=useQuery({queryKey:["seller-verification",sellerId],staleTime:0,queryFn:async()=>{const {data,error}=await supabase.rpc("public_seller_verification",{_seller_id:sellerId});if(error)throw error;return data as {verified:boolean};}});
 if(!q.data?.verified)return null;
 return <div className="mt-2 text-xs"><span className="inline-flex items-center gap-1 font-semibold"><BadgeCheck className="size-4" />{m("verified")}</span><p className="mt-1 opacity-85">{m("disclaimer")}</p></div>;
}
