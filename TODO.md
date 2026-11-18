# Love Letter Studio TODO — Phase 1–6

## Phase 1 — Studio foundation

- [x] PR #8 foundation exists at commit `15a2ed7`: responsive studio workspace, stationery preview, five-step tools, preview dialog, bounded undo/redo, account-scoped 14-day local draft recovery, quiz-answer exclusion, privacy disclosure, and preserved existing RPC/recipient behavior.
- [ ] Merge PR #8 only after explicit approval and final review.

## Phase 2 — Visual canvas and object editing

- [x] Add selectable text, image, shape, sticker, and decoration objects.
- [x] Support drag, resize, rotate, position, align, lock, visibility, duplicate, delete, and z-order operations.
- [x] Support keyboard and touch controls with accessible selection states.
- [x] Keep the first canvas implementation lightweight and performance-safe.
- [ ] Decide and implement server-side document persistence before Phase 3 multi-page publishing.

## Phase 3 — Multi-page letters

- [x] Add, delete, duplicate, and reorder pages with thumbnails.
- [x] Give pages independent backgrounds, objects, durations, and transitions.
- [x] Convert legacy single-page letters without breaking existing saved data through the editor's default page model.

## Phase 4 — Text, media, backgrounds, and assets

- [x] Add multiple editable text objects with position, rotation, opacity, color, and basic object controls.
- [x] Add HTTPS image-object placement, resizing, and positioning; authenticated media-upload storage remains a separate future storage task.
- [x] Add shapes, stickers, decorations, backgrounds, and reusable local presets.

## Phase 5 — Timeline, animation, transitions, and audio

- [x] Add a page timeline with duration, transition, play, stop, and page sequencing controls.
- [x] Implement fade, slide, zoom, none, looping page playback, and reduced-motion/performance handling.
- [x] Add HTTPS audio preview, play/stop, volume, and looping while respecting autoplay restrictions.

## Phase 6 — Recipient, mobile, performance, and hardening

- [x] Render optional multi-page documents on the recipient route while preserving legacy letters and hiding editor tools.
- [x] Optimize the active-page path for mobile with reduced-motion handling, lightweight DOM objects, and graceful scalar fallback.
- [x] Add Performance, Balanced, and Quality modes in the editor runtime.
- [x] Run syntax, regression, accessibility, privacy, and backward-compatibility checks.
- [ ] Review and apply `sql/love-studio-v3.sql` before enabling persisted multi-page publishing in production.
- [ ] Do not merge, deploy, modify production SQL, or publish without explicit authorization.
