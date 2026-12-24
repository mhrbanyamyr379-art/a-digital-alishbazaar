import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { moderationText } from "@/lib/moderation";
import { adminErrorKey } from "@/hooks/useAdmin";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ErrorBox, Pager } from "./AdminListings";
type History={rows:{id:string;action:string;reason:string|null;created_at:string;admin_name:string|null}[];total:number};
export function ListingHistory({id,close}:{id:string;close:()=>void}) {
 const {t,lang}=useI18n(); const [page,setPage]=useState(0);
 const q=useQuery({queryKey:["admin-listing-history",id,page],queryFn:async()=>{const {data,error}=await supabase.rpc("admin_listing_history",{_listing_id:id,_limit:30,_offset:page*30});if(error)throw error;return data as unknown as History;}});
 return <Dialog open onOpenChange={v=>{if(!v)close();}}><DialogContent className="max-h-[85dvh] overflow-y-auto"><DialogHeader><DialogTitle>{moderationText(lang,"history")}</DialogTitle></DialogHeader>
 {q.isLoading && <p>{t("loading")}</p>}{q.isError && <ErrorBox message={t(adminErrorKey(q.error))} retry={t("retry")} onRetry={()=>q.refetch()} />}
 {q.data?.rows.length===0 && <p>{t("noResults")}</p>}
 {q.data?.rows.map(r=><div key={r.id} className="rounded-lg border border-border p-3 text-sm"><p className="font-semibold">{moderationText(lang,r.action.replace(/^review_/,""))}</p><p>{r.reason}</p><p className="text-xs text-muted-foreground">{r.admin_name} · {new Date(r.created_at).toLocaleString(lang==="en"?"en-US":"fa-AF")}</p></div>)}
 <Pager page={page} pages={Math.max(1,Math.ceil((q.data?.total??0)/30))} setPage={setPage} /></DialogContent></Dialog>;
}
