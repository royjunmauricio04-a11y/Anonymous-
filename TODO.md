# Anonymous — Platform TODO

## Love Letter Studio — Phases 1–6 (all in `main`)

- [x] Phase 1: PR #8 foundation merged into `main` (2026-11-18): responsive studio workspace, stationery preview, five-step tools, preview dialog, bounded undo/redo, account-scoped 14-day local draft recovery, quiz-answer exclusion, preserved RPC/recipient behavior.
- [x] Phase 2: selectable text/image/shape/sticker/decoration objects with drag, resize, rotate, align, lock, visibility, duplicate, delete, z-order; keyboard + touch controls; lightweight DOM canvas.
- [x] Server-side document persistence implemented: publishing goes through `create_love_site_with_document` / `update_love_site_with_document` (additive `sql/love-studio-v3.sql`), with automatic legacy-RPC fallback while the migration is not applied yet.
- [x] Phase 3: multi-page letters with add/delete/duplicate/reorder, thumbnails, per-page backgrounds/durations/transitions, legacy conversion.
- [x] Phase 4: multiple text objects, HTTPS image objects, shapes/stickers/decorations/backgrounds/presets. (Authenticated media upload for studio objects remains a future storage task.)
- [x] Phase 5: page timeline, transitions, looping playback, HTTPS audio preview, reduced-motion handling.
- [x] Phase 6: recipient multi-page rendering, mobile optimization, Performance/Balanced/Quality modes, regression + syntax + privacy checks.
- [ ] Production step (owner action): run `sql/love-studio-v3.sql` in Supabase > SQL Editor. Until then, multi-page publishing keeps using the legacy scalar RPCs and extra pages stay on the creator's device.

## Phase 7 — Web Push notifications (v20)

- [x] `sql/push-notifications.sql`: `push_subscriptions` table with per-account RLS, unique endpoint, safe to re-run.
- [x] `supabase/functions/send-push`: verifies the sender's session, respects blocks, rate-limits per sender (30/10 min), encrypts payloads (RFC 8291 aes128gcm + VAPID ES256), deletes dead (404/410) endpoints, never exposes the sender identity.
- [x] `push.js`: subscribe/unsubscribe/status helpers on the app's own session store; subscribes only after the user turns notifications on.
- [x] `sw.js`: `push` event handler; taps open the Inbox; cache bumped to `anon-shell-v20-3`.
- [x] Settings: the existing "Turn on notifications" button now also registers the push subscription.
- [x] Direct sends trigger the recipient's push (fire-and-forget).
- [ ] Production steps (owner action): generate VAPID keys (`npx web-push generate-vapid-keys`), paste the public key into `config.js` (`VAPID_PUBLIC_KEY`), set secrets `VAPID_PUBLIC_KEY` + `VAPID_PRIVATE_KEY` (+ optional `VAPID_SUBJECT`) in Supabase, run `sql/push-notifications.sql`, and deploy `supabase/functions/send-push`.
- [ ] Reply-push: also notify on anonymous replies to a message (needs parent-sender resolution server-side).

## Cleanup

- [x] TODO/plan refreshed against `main`: PR #8 is merged and the editable-templates branch work (mobile Studio improvements, editable full-page frame, template prompt) is already in `main` history.
