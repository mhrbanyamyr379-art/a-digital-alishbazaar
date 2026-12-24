import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { moderationText } from "@/lib/moderation";
import { adminErrorKey } from "@/hooks/useAdmin";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
export type ReviewAction = "warning" | "clear" | "remove" | "suspend" | "restore" | "reject";
export function ReviewActionDialog({ target, close }: { target: {id: string; action: ReviewAction}; close: () => void }) {
 const {t,lang}=useI18n(); const m=(k:string)=>moderationText(lang,k);
 const [reason,setReason]=useState(""); const qc=useQueryClient();
 const save=useMutation({ mutationFn: async()=>{ const {error}=await supabase.rpc("admin_review_action",{_listing_id:target.id,_action:target.action,_reason:reason.trim()}); if(error) throw error; },
 onSuccess:()=>{ toast.success(t("actionDone")); for(const key of ["admin-listings","admin-stats","admin-audit","listing","my-listings","home-listings","notifications","unread-notifications","admin-listing-history"]) qc.invalidateQueries({queryKey:[key]}); close(); }, onError:e=>toast.error(t(adminErrorKey(e))) });
 return <Dialog open onOpenChange={open=>{if(!open && !save.isPending) close();}}><DialogContent><DialogHeader><DialogTitle>{m(target.action)}</DialogTitle></DialogHeader>
 {target.action==="remove" && <p className="text-sm text-muted-foreground">{m("removeNote")}</p>}
 <label htmlFor="review-action-reason" className="text-sm font-semibold">{m("actionReason")}</label><textarea id="review-action-reason" value={reason} onChange={e=>setReason(e.target.value)} rows={4} maxLength={1000} className="w-full rounded-lg border border-border bg-background p-3 text-sm" />
 <DialogFooter><Button variant="outline" disabled={save.isPending} onClick={close}>{t("cancel")}</Button><Button disabled={reason.trim().length<3 || save.isPending} onClick={()=>save.mutate()}>{t("submit")}</Button></DialogFooter></DialogContent></Dialog>;
}
