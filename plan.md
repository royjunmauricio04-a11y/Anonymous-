# Love Letter Studio Roadmap — Phase 1–6

## Scope

This roadmap extends the existing Love Letter Studio without replacing its routes, RPC contracts, saved letters, privacy protections, or recipient experience. The current work is based on the open PR #8 foundation at commit `15a2ed7`.

## Phase 1 — Studio foundation

Status: implemented in PR #8; merge pending.

- Responsive Love Letter Studio workspace and stationery preview.
- Existing five-step editor and tool navigation.
- Preview dialog and recipient-facing preview.
- Bounded undo/redo without hijacking native text-field undo.
- Account-scoped local draft recovery with 14-day expiration.
- Quiz answers excluded from local drafts.
- Existing create/edit/pause/resume RPC payloads preserved.
- Existing routes, saved-letter compatibility, and recipient experience preserved.
- Privacy copy explains unpublished device-only drafts.

## Phase 2 — Visual canvas and object editing

Status: implemented locally on the Phase 1 foundation branch; merge/release pending.

- Selectable text, image, shape, sticker, and decoration objects.
- Drag, resize, rotate, position, align, lock, visibility, duplicate, delete, and z-order controls.
- Keyboard and touch editing with accessible selection states.
- Performance-safe DOM canvas foundation before introducing heavier rendering dependencies.
- Canvas document state is versioned and account-scoped in local storage for the current phase; server document persistence remains a later migration decision.

## Phase 3 — Multi-page letters

Status: implemented locally on the review branch; persisted publishing requires the additive `sql/love-studio-v3.sql` migration.

- Add, delete, duplicate, and reorder pages.
- Page thumbnails and active-page navigation.
- Independent page backgrounds, objects, durations, and transitions.
- Backward-compatible conversion of existing single-page letters.

## Phase 4 — Text, media, backgrounds, and reusable assets

Status: implemented in the editor foundation; secure server-side media storage remains intentionally separate from the HTTPS URL object path.

- Multiple editable text objects with font, size, color, alignment, spacing, opacity, and basic effects.
- Photo upload, placement, resizing, cropping, and positioning.
- Shapes, stickers, decorations, backgrounds, and reusable presets.
- Secure media ownership and privacy-preserving storage paths.

## Phase 5 — Timeline, animation, transitions, and audio

Status: implemented locally with page timing, transitions, audio preview, and performance modes; document-aware RPCs are migration-gated.

- Page and object durations with a compact timeline.
- Configurable entrance, exit, looping animations, delay, speed, easing, and page transitions.
- Audio selection/upload, play/pause, volume, trimming, timing, fade, and looping where supported.
- Respect browser autoplay restrictions and reduced-motion preferences.

## Phase 6 — Recipient delivery, mobile performance, and hardening

Status: implemented with optional document rendering and legacy fallback; final production verification remains pending migration review.

- Recipient route renders legacy and Phase 2+ documents without editor controls.
- Active-page rendering with lightweight inactive thumbnails.
- Desktop workspace and compact mobile canvas/touch controls.
- Performance, Balanced, and Quality modes where practical.
- Lazy-loaded media, paused inactive animations, and graceful effect fallback.
- Regression, syntax, privacy, accessibility, and backward-compatibility verification.

## Phase 7 — Web Push notifications (v20)

Status: implemented on `main`; production enablement requires the owner-run setup steps.

- Subscription storage: `push_subscriptions` (additive migration, per-account RLS, unique endpoint).
- Delivery: `send-push` edge function verifies the sender session, respects recipient blocks, rate-limits per sender, encrypts payloads per RFC 8291 with VAPID (RFC 8292), and removes dead endpoints.
- Client: `push.js` subscribes only after the user enables notifications; `sw.js` renders pushes and opens the Inbox on tap; direct sends notify fire-and-forget.
- No sender identity is included in any push payload.
- Remaining: owner sets VAPID secrets, runs the migration, deploys the function. Reply-push is future work.

## Delivery rule

Deployment authorization for the studio phases and the Web Push phase was granted by the owner on 2026-12-01, and this work is now on `main`. Future merges, production SQL changes, or publishes still require explicit authorization, and each phase should be implemented and verified incrementally on a reviewable branch.
