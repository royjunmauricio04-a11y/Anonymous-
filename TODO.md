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

- [ ] Add, delete, duplicate, and reorder pages with thumbnails.
- [ ] Give pages independent backgrounds, objects, durations, and transitions.
- [ ] Convert legacy single-page letters without breaking existing saved data.

## Phase 4 — Text, media, backgrounds, and assets

- [ ] Add multiple editable text objects with typography, alignment, spacing, opacity, and basic effects.
- [ ] Add secure photo upload, placement, resizing, cropping, and positioning.
- [ ] Add shapes, stickers, decorations, backgrounds, and reusable presets.

## Phase 5 — Timeline, animation, transitions, and audio

- [ ] Add a usable timeline for pages, objects, animation timing, and audio.
- [ ] Implement configurable entrance, exit, looping animations, delay, speed, easing, and page transitions.
- [ ] Add compatible audio selection/upload, play/pause, volume, trimming, fade, and looping while respecting autoplay restrictions.

## Phase 6 — Recipient, mobile, performance, and hardening

- [ ] Render new multi-page documents on the recipient route while preserving legacy letters and hiding editor tools.
- [ ] Optimize desktop, tablet, and low-end Android behavior with active-page rendering, lazy media, paused inactive animations, and graceful fallbacks.
- [ ] Add Performance, Balanced, and Quality modes where practical.
- [ ] Run syntax, regression, accessibility, privacy, mobile, and backward-compatibility checks.
- [ ] Do not merge, deploy, modify production SQL, or publish without explicit authorization.
