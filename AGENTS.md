<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->
- Scope Home presentation rules beneath `.alish-home` so shared marketplace components retain their appearance on other pages.
- Scope photo-header contrast to its action and province classes and non-interactive overlay; preserve selected-filter accents and shared controls elsewhere.
- Target Home logo sizing through `.home-brand-logo`, never all header images, so the avatar fills its own circular frame.
- Render the shared logo at its native aspect ratio without added borders or blurred backgrounds; preserve header height and derive square favicon/install icons with transparent padding, so the full approved artwork remains uncropped.
- Keep Notifications presentation in its existing route with shared semantic tokens and Button controls; leave notification queries, subscriptions and action handlers unchanged to isolate visual polish.
- Bind listing photo references and privileged signing to the listing seller's upload folder; a user-writable image reference alone must never authorize private file access.
- Sign public profile photos only when the file's upload-folder owner selected it on their own profile; another user's avatar reference is not authorization.
- Deliver public listing/profile photos through a no-store endpoint that rechecks visibility on every request; never issue reusable storage tokens, so moderation revokes future requests immediately.
- Derive public image URLs during render; reserve asynchronous resolution for private attachments and owner previews, so native image loading starts without a mount-effect waterfall.
- Use passive connection hints with a hydration-safe external store for optional preloading; unknown/slow/data-saving connections keep native lazy loading and no speculative requests.
- Use the shared share utility and hook for all Share controls; invoke native sharing before any awaited work and copy only after an explicit fallback action, so cancellation or browser restrictions never silently copy links.
- Mount one shared Copy Link fallback at the root; prioritize Median sharePage({url, text}), then browser sharing when the bridge is unavailable, and never auto-copy or claim completion from Median's callback-free dispatch. A global in-flight guard and short bridge handoff debounce prevent rapid duplicate menus without inventing dismissal events.

- PWA: public/manifest.json is the manifest; vite-plugin-pwa (generateSW) builds /sw.js; register only via src/lib/register-sw.ts, which refuses dev/iframe/Lovable preview hosts — so previews never get stale cached code.
- Native Google sign-in uses app identity independently of readiness, bounded cancellable capability waiting in `src/lib/median-google.ts` and the existing ID-token exchange; keep browser OAuth gesture-direct and never fall back to embedded web OAuth in a known native app.
- Chat may read only the caller's own blocking choices; keep reverse-block lookups retired and enforce blocked delivery in the database with a generic failure to protect private decisions.

- Keep localized taxonomy in src/data/categories.ts and src/data/subcategories.ts and mirror slug pairs/order in public.subcategories; preserve existing slugs and shared subcategories to protect listing references.

- Keep assistant provider selection and native-to-UI stream adaptation in `assistant-provider.server.ts`; use Gemini with the saved secret first and the Gateway SDK for fallback, so credentials remain server-only and the chat UI stays unchanged.
- Enforce suspended-account publication in listing insert/status/renewal triggers for both caller and seller, so forms, direct writes and privileged activation share the same ban boundary without changing normal moderation policy.
- Mount the welcome once at the root with device-only dismissal and an effect-opened native dialog to avoid mutating hydrating siblings; isolate modal/image styles to preserve navigation and accounts.
- Keep unit tests in the standalone Vitest configuration so framework RPC transforms do not replace mocked server handlers.
- Resolve security updates through supported dependency ranges rather than overrides so every installed copy can be verified by the dependency scanner.

- Keep Home category photography in src/data/category-photos.ts, separate from shared taxonomy, and scope card presentation to .alish-home so filters and other pages remain unchanged.
- Preserve Home category intrinsic dimensions with an aria-hidden, non-interactive sizing shell; position visible photo/label at the approved proportions so row sizes and surrounding layout do not change.

- Localize only exact system listing-status bodies in Notifications; preserve user-authored text and stored rows.

- Keep SEO helpers in seo.ts and public reads in seo-public.server.ts via seo.functions.ts; anonymous projections preserve account privacy.
- Keep category/province SEO on existing query URLs; index only real live content and noindex detailed filters to avoid duplicates.
- Stream paginated public sitemap reads, omit non-content timestamps and fail incomplete reads; never substitute admin access.
- Native Android push uses Median `firebaseMessaging` and authenticated token RPCs; keep chat and owner-validated listing delivery in separate durable queues under the managed cron, so listing failures never change chat, auth or existing in-app notifications.

- Keep immediate publication and exact 365-day activation dates enforced in listing insert/update guards, including legacy pending requests; preserve ownership, banned-account and rejected/suspended-listing boundaries so older clients cannot bypass or diverge from publication policy.

- Keep chat voice uploads in the private chat-audio bucket with sender-folder validation and live participant reads; use stable message IDs for retries and fetch blobs only on playback so private audio never needs public or reusable links.
- Deliver private chat photos as session-scoped blobs from an authenticated no-store stream that checks live accounts, participants and sender-owned message references; never mint storage links, so copied endpoints cannot outlive access.
