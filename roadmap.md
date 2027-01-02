- [x] Google Search Console setup (SEO finding gsc:gsc): connect, META verify, submit sitemap
- [x] Polish Chat list and thread presentation without changing messaging behavior
- [x] Verify Chat presentation on mobile and desktop, including floating controls
- [x] Polish only Home presentation while preserving existing behavior and shared-page styling
- [x] Verify Home search, location/category filters, cards, favorites, navigation and mobile RTL/LTR
- [x] Polish only Notifications presentation, preserving existing handlers and data flow
- [x] Verify Notifications filters and read/dismiss actions with intercepted requests in mobile RTL/LTR; preserve destination handlers unchanged
- [x] Remove image-start delays and adapt optional loading to connection quality without changing photo security
- [x] Verify fast/weak Android loading, listing navigation, reconnect and image security tests
- [x] Unify all Share controls with native sharing and explicit clipboard fallback without design changes
- [x] Verify share payloads, cancellation, blocked/unsupported browsers and Android-emulated flows
- [x] Replace unavailable/blocked share errors with direct WhatsApp, Telegram and explicit copy choices
- [x] Verify all share entry points and mobile browser capability scenarios in Android-sized browser simulation
- [x] Implement and test Median Google callback sign-in only; leave credentials, nonce verification and APK publishing unchanged
- [x] Upgrade shared sharing to Median sharePage, browser sharing and explicit Copy Link only; verify payloads, cancellation and duplicate taps
- [ ] Real Android/iOS native sharing verification — requires installed Median apps on physical devices unavailable in this environment
- [x] Fix only the selected private block-status disclosure and verify lookup denial plus message enforcement.

- [x] Confirm owner downloaded and secured a full database export before taxonomy changes
- [x] Apply only approved category/subcategory changes and two property/garden transfers; preserve rollback
- [x] Verify taxonomy translations, listing preservation, guest filters and non-destructive create/edit payloads (real writes deliberately intercepted)

- [x] Add Gemini-first assistant routing with secure Lovable Gateway fallback, preserving tools, photos and languages
- [x] Verify provider success, quota/key/service fallback, cancellation, and existing Android chat interface (25 chatbot tests; live Gemini response)
- [ ] Verify a successful live Lovable fallback response — currently blocked by Gateway HTTP 402; requires available workspace AI usage credits
- [x] Replace the shared logo and favicon/install icons with the owner-uploaded artwork; verify mobile and desktop display without layout changes (36 route/language/viewport checks)
- [x] Enforce the selected suspended-account publication finding across creation, reactivation and renewal; preserve normal seller behavior
- [x] Run rollback-only suspended-publication regression checks using the privileged Cloud SQL tool and mark only that selected finding fixed; no test rows remain
- [ ] Selected create/republish review findings and staff self-approval finding — await owner confirmation of mandatory review and independent staff review policy
- [x] Selected deleted-chat-photo finding: replace automatic signed links in chat thumbnails/lightboxes with authenticated no-store streaming and session-scoped blobs; preserve existing files, public/owner previews, uploads, audio, account deletion and permissions.
- [x] Verify live authorized photo streaming, guest/nonparticipant denials, mobile/desktop thumbnails/lightboxes and simulated deleted-account/removed-message checks; 227 tests pass and independent review found no critical/high issues. Publishing is needed for live UI; already-issued links retain their original lifetime, and saved/downloaded copies cannot be revoked.
- [x] Add the owner-uploaded full-screen first-visit welcome artwork with localized entry/close controls
- [x] Verify welcome coverage, first-visit dismissal, subsequent visits and mobile/desktop languages (15 browser scenarios and 4 preference tests; physical Median app not available)

- [x] Update vulnerable dependencies through supported dependency ranges and verify the resolved lockfile (73 production dependencies; no known vulnerabilities)
- [x] Verify dependency-update production build, 100 regression tests, MCP manifest and running Home at Android/desktop sizes
- [x] Replace the shared logo with the latest owner artwork without added margins or blur; verify 45 route/language/viewport cases and four favicon/install icons (physical native apps unavailable)
- [x] Owner confirmed the logo frame must be filled without added margins or blur; personal photos and welcome remain unchanged
- [x] Improve only Home photo-header readability with dark green glass controls and subtle shading; verified 18 mobile/desktop language/theme cases, province sheet and sign-in navigation (physical Android app unavailable)

- [x] Redesign only Home category grid with unique realistic photo cards; preserve taxonomy and selection
- [x] Verify photo loading, card selection, mobile/desktop and three languages in light/dark modes (18 browser scenarios; physical Android app unavailable)
- [x] Adjust only category interiors to 67% photo / 33% label and remove green arrows; verified identical before/after dimensions at 360/414/1280px in three languages, image loading, dark mode and category selection (physical Android app unavailable).

- [x] Verify Android-first Notifications visual polish and system-status localization in 18 browser scenarios (360/414/1280px, three languages, two themes); 100 existing tests pass. Real-device delivery is not part of this visual change.

- [x] Professional SEO: public server rendering and localized metadata on existing Home/category/province URLs
- [x] Professional SEO: listing metadata/schema, sitemap/robots and internal links
- [x] Professional SEO: verify tests, Android-sized browser, published baseline and Google evidence

- [x] Inspect Android-first push prerequisites and link Firebase Messaging.
- [x] Verify Stage 1 native Android token/outbox tables, secure RPC permissions, participant validation and preservation of existing message notifications.
- [x] Implement Stages 2–4: secure FCM outbox dispatcher, managed two-minute schedule, Median token lifecycle and notification-tap navigation; preserve chat, authentication and in-app notifications.
- [x] Verify dispatcher security, real Firebase invalid-token cleanup, rollback-only trigger/lease tests, 125 regression tests and Android-sized simulated Median registration/navigation/logout with no test rows left.
- [ ] Physical Android APK verification — real FCM token, visible delivery and notification taps in foreground, background and terminated states require an installed Median app; no physical device is available here and the app has not been published.
- [x] Add noindex,follow to /auth and allow crawling it without changing sign-in links or handlers.
- [ ] Real listing HTTP 404 — held under owner's instruction not to apply potentially disruptive changes: anonymous SEO reads cannot distinguish a nonexistent listing from an existing private listing; requires an approved approach preserving owner access and failure handling.

- [x] Add separate 1200×630 Home share cover and active/public-only listing OG/Twitter images without modifying existing artwork or APIs.
- [x] Verify cover dimensions, initial HTML, photo privacy, regression tests and Android-sized/desktop browsing; do not publish.

- [x] Apply only the approved global light/dark color palette and accessible foregrounds; preserve all layout, artwork and behavior.
- [x] Verify color contrast (all eight tested text pairs ≥4.5:1), identical Home/auth geometry and existing theme switching; 40 Android-sized/desktop route-theme checks and 148 regression tests pass. Physical Android APK not available; not published.

- [x] Restore immediate seller publication across all entry points; preserve bans, ownership and moderation restrictions.
- [x] Verify publication and 365-day activation, and activate existing pending ads for all non-banned users (owner confirmed).

- [x] Improve only Home listing word search and suggestions for Persian/Arabic kaf/yeh, spaces/half-spaces and reordered words; preserve distinct Pashto letters, original text and existing filters/access.
- [x] Verify live guest searches and suggestions at Android/desktop sizes and run 163 regression tests; physical Android APK unavailable; do not publish.

- [x] Extend Android push to owner listing-status and expiry notifications, preserving chat and in-app behavior; private queue/owner trigger and rollback-only lease checks passed.
- [x] Add native permission status/retry and listing-tap navigation; three-language Android browser simulations, desktop isolation, unauthorized callback 401 and 176 tests passed; independent review found no critical/high issues.
- [ ] Verify real Android closed-app delivery — requires owner’s installed Median APK and physical device; do not publish automatically.

- [x] Add private five-minute chat voice recording, preview/cancel, stable retry, playback, deletion and notification previews; preserve text/image chat.
- [x] Verify three-language 360/414px and desktop recording/cancel/retry/playback, five-minute auto-stop without auto-send, permission failures, and existing text/photo sends using intercepted app requests; 185 unit tests pass, rollback-only invalid-duration/path/missing-file checks pass, and independent review found no critical/high issues.
- [ ] Verify real voice delivery and microphone permission on owner’s installed Android APK — requires physical phone and two app accounts; do not publish automatically.

- [x] Moderation stage 1: additive protected review/verification tables and exclusive confirmed main admin; grants/RLS and ordinary-user denials verified.
- [x] Moderation stage 2: durable background signals, seller-owned photo hashes and three-language reports; publication/duplicates/report forgery/rate-limit rollback checks and protected dispatcher verified.
- [x] Moderation stage 3: prioritized review, mandatory reasons, warnings, reversible removal/restoration, history and moderator controls; live owner panel and intercepted mobile/desktop actions verified; chat/seller false report success fixed.
- [x] Moderation stage 4: real-review verification/revocation and audit dates; 209 unit tests, rollback-only security tests and three-language Android-sized/desktop checks pass; seller initial-render stability verified. No real seller was marked verified and app not published.

- [x] Fix previous-price delivery to Favorites and Related listing cards only; preserve pricing, card styling and saved ordering.
- [x] Verify discounted, undiscounted and equal-price saved cards in three languages and related cards at mobile/desktop sizes using intercepted read-only fixtures; 209 tests pass.
- [x] Fix Notifications account-wide unread count and filter-before-pagination; preserve read/dismiss actions and push delivery.
- [x] Verify older unread rows, matching tab pagination and account-wide Mark all read in three languages at 414px/1280px with intercepted fixtures; 233 tests pass, no real notifications changed. Physical Android APK not available; not published.

- [x] Localize all existing city/district choices in 34 provinces for Dari/Pashto/English, preserving stored values, custom text and filters.
- [x] Verify all 34 province lists, language switching, canonical filters, listing detail and create/edit city selection at 414px/1280px in three languages with intercepted writes; 236 tests pass. Physical Android APK not available; not published.

- [x] Lighten existing logo/welcome/header media (6,134,936 → 851,804 bytes, 86.1% reduction) and remove touch-screen card entrance animation, image transitions and heart-button blur; preserve layout and photo security.
- [x] Verify native hydration-safe welcome, edge-to-edge coverage, dismissal/return visits and touch scrolling in three languages at 360/390/414/1280px; limited-network/4×CPU repeat visit and 236 regression tests pass. Cold throttled preview did not hydrate within the 15-second check; production/native device timing remains unverified.
- [ ] Verify startup and sustained scrolling on a physical budget Android phone with the published version — requires the owner's phone; no physical device available and not published automatically.
- [x] Fix first-tap native Google sign-in with bounded cancellable bridge readiness waiting; preserve browser login and account security.
- [x] Verify delayed/missing bridge, cancellation, retry and browser isolation in three-language Android-sized checks; 241 tests pass, build OK and independent review clean.
- [ ] Verify cold-start Google account selection on the owner's installed Android app after publication — physical device unavailable; no live Google account selection was performed here.

- [ ] Add paired lightweight listing-card photos while preserving originals, legacy files and per-request visibility checks.
- [ ] Verify uploads, fallback, revocation and Android-sized strong/weak-network card/detail display.
