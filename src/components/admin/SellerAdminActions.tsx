import { useState } from "react";
import { useMutation,useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { moderationText } from "@/lib/moderation";
import { adminErrorKey } from "@/hooks/useAdmin";
import { Button } from "@/components/ui/button";
import { Dialog,DialogContent,DialogHeader,DialogTitle,DialogFooter } from "@/components/ui/dialog";
export type Verification={verified:boolean;verified_at:string|null;revoked_at:string|null;review_reason:string};
export function SellerAdminActions({id,staff,permissions,verification}:{id:string;staff:boolean;permissions:{main_admin:boolean;admin:boolean}|undefined;verification:Verification|undefined}) {
 const {user}=useAuth();const {t,lang}=useI18n();const m=(k:string)=>moderationText(lang,k); const qc=useQueryClient();
 const [action,setAction]=useState<"verify"|"revoke"|"grantModerator"|"revokeModerator"|null>(null);const [reason,setReason]=useState("");const [reviewed,setReviewed]=useState(false);
 const save=useMutation({mutationFn:async()=>{
  if(action==="verify"||action==="revoke") { const {error}=await supabase.rpc("admin_set_seller_verification",{_seller_id:id,_verified:action==="verify",_reason:reason.trim(),_real_review:reviewed});if(error)throw error; }
  else if(action) {const {error}=await supabase.rpc("admin_set_moderator",{_user_id:id,_enabled:action==="grantModerator",_reason:reason.trim()});if(error)throw error;}
 },onSuccess:()=>{for(const key of ["admin-users","admin-verifications","seller-verification","admin-audit"])qc.invalidateQueries({queryKey:[key]});toast.success(t("actionDone"));setAction(null);},onError:e=>toast.error(t(adminErrorKey(e)))});
 const choose=(a:NonNullable<typeof action>)=>{setReason("");setReviewed(false);setAction(a);};
 return <>
 {verification && <div className="mt-2 text-xs text-muted-foreground">{verification.verified && <p className="font-semibold text-primary">{m("verified")}</p>}{verification.verified_at && <p>{m("verifiedAt")}: {new Date(verification.verified_at).toLocaleDateString(lang==="en"?"en-US":"fa-AF")}</p>}{verification.revoked_at && <p>{m("revokedAt")}: {new Date(verification.revoked_at).toLocaleDateString(lang==="en"?"en-US":"fa-AF")}</p>}</div>}
 <div className="mt-2 flex flex-wrap gap-2">{permissions?.admin && <Button size="sm" variant="outline" onClick={()=>choose(verification?.verified?"revoke":"verify")}>{m(verification?.verified?"revoke":"verify")}</Button>}
 {permissions?.main_admin && user?.id!==id && <Button size="sm" variant="secondary" onClick={()=>choose(staff?"revokeModerator":"grantModerator")}>{m(staff?"revokeModerator":"grantModerator")}</Button>}</div>
 {action && <Dialog open onOpenChange={v=>{if(!v&&!save.isPending)setAction(null);}}><DialogContent><DialogHeader><DialogTitle>{m(action)}</DialogTitle></DialogHeader>
 {(action==="verify"||action==="revoke") && <p className="text-xs text-muted-foreground">{m("disclaimer")}</p>}
 <label htmlFor="seller-admin-reason">{m("actionReason")}</label><textarea id="seller-admin-reason" value={reason} onChange={e=>setReason(e.target.value)} maxLength={1000} rows={4} className="rounded-lg border border-border bg-background p-3 text-sm"/>
 {action==="verify"&&<label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={reviewed} onChange={e=>setReviewed(e.target.checked)} />{m("realReview")}</label>}
 <DialogFooter><Button variant="outline" disabled={save.isPending} onClick={()=>setAction(null)}>{t("cancel")}</Button><Button disabled={save.isPending||reason.trim().length<3||(action==="verify"&&!reviewed)} onClick={()=>save.mutate()}>{t("submit")}</Button></DialogFooter></DialogContent></Dialog>}
 </>;
}
