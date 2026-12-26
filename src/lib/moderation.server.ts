import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { moderationSignals, ownedModerationPhoto } from "./moderation";
type Client = SupabaseClient<Database>;
type Context = { listing: Database["public"]["Tables"]["listings"]["Row"]; images: string[]; duplicate_title: boolean; duplicate_path: boolean; reports: number; reference_count: number; median_price: number | null };
export async function dispatchModeration(admin: Client, worker: string) {
  const { data: jobs, error } = await admin.rpc("claim_moderation_jobs", { _worker: worker, _limit: 2 });
  if (error) throw new Error("Review queue unavailable");
  let processed = 0;
  for (const job of jobs ?? []) {
    try {
      const result = await admin.rpc("moderation_context", { _listing_id: job.listing_id });
      if (result.error || !result.data) throw new Error("Review source unavailable");
      const source = result.data as unknown as Context;
      const l = source.listing;
      // Download only validated seller-owned storage paths. Never fetch arbitrary
      // listing URLs or another seller's upload using privileged credentials.
      const hashes: { path: string; sha256: string }[] = [];
      for (const path of source.images) {
        if (!ownedModerationPhoto(path, l.seller_id)) continue;
        const info = await admin.storage.from("listings").info(path);
        if (info.error || !info.data || typeof info.data.size !== "number") throw new Error("Review photo metadata unavailable");
        if (info.data.size > 8 * 1024 * 1024) continue;
        const download = await admin.storage.from("listings").download(path);
        if (download.error || !download.data) throw new Error("Review photo unavailable");
        if (download.data.size > 8 * 1024 * 1024) continue;
        const sha256 = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", await download.data.arrayBuffer()))).map(b => b.toString(16).padStart(2,"0")).join("");
        hashes.push({ path, sha256 });
      }
      const remove = await admin.from("listing_photo_hashes").delete().eq("listing_id", l.id);
      if (remove.error) throw new Error("Photo index unavailable");
      if (hashes.length) {
        const save = await admin.from("listing_photo_hashes").insert(hashes.map(h => ({ ...h, listing_id: l.id, seller_id: l.seller_id })));
        if (save.error) throw new Error("Photo index unavailable");
      }
      const duplicate = await admin.rpc("moderation_duplicate_photo", { _listing_id: l.id });
      if (duplicate.error) throw new Error("Photo comparison unavailable");
      const flags = moderationSignals({ price: Number(l.price), negotiable: l.negotiable, duplicateTitle: source.duplicate_title, duplicatePhoto: source.duplicate_path || duplicate.data, reports: source.reports, referenceCount: source.reference_count, medianPrice: source.median_price, title: l.title, description: l.description, contact: `${l.contact_phone ?? ""} ${l.contact_whatsapp ?? ""}` });
      const signature = JSON.stringify([l.title,l.description,l.price,l.negotiable,l.contact_phone,l.contact_whatsapp,source.images,hashes,source.reports,flags]);
      const settled = await admin.rpc("settle_moderation_job", { _listing_id: l.id, _worker: worker, _revision: job.revision, _reasons: flags, _signature: signature, _success: true });
      if (settled.error) throw new Error("Review acknowledgement unavailable");
      processed++;
    } catch {
      await admin.rpc("settle_moderation_job", { _listing_id: job.listing_id, _worker: worker, _revision: job.revision, _reasons: [], _signature: "", _success: false });
      console.error("Listing review postponed");
    }
  }
  return { processed, claimed: jobs?.length ?? 0 };
}
