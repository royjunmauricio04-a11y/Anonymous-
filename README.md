# Anonymous — anonymous song messages (PWA)

Live site: https://anonymous-ztsp.onrender.com · Stack: static HTML/CSS/JS + Supabase + Render

> Version history: tingnan ang **CHANGELOG.md**. SQL install order: **sql/README.md**.

## Setup mula sa zero
1. Supabase project → SQL Editor → i-run ang mga file sa `sql/` sunod-sunod ayon sa [sql/README.md](sql/README.md).
2. `config.js` — Supabase URL + **anon** key lang (hindi service role), SITE_URL, atbp.
3. Render → Static Site → connect this repo (walang build command; publish directory: `/` o walang laman).
4. Short links (NGL style): Render → Redirects/Rewrites → `/* → /send.html` (Rewrite), tapos `SHORT_LINKS: true` sa config.js.
5. Support Buddy Edge Function: i-deploy ang `supabase/functions/support-chat` (Supabase Dashboard o `supabase functions deploy support-chat`). Secrets (SA Supabase lang, hindi sa repo): `ANTHROPIC_API_KEY`, optional `AI_MODEL`, `DAILY_CAP`, `ALLOWED_ORIGIN`.
6. Web Push notifications (v20): generate VAPID keys (`npx web-push generate-vapid-keys`), i-paste ang public key sa `config.js` (`VAPID_PUBLIC_KEY`), i-set ang secrets `VAPID_PUBLIC_KEY` + `VAPID_PRIVATE_KEY` (+ optional `VAPID_SUBJECT`) sa Supabase, i-run ang `sql/push-notifications.sql`, tapos i-deploy ang `supabase/functions/send-push`.
7. Update workflow: bagong SQL → i-run sa Supabase; code changes → Manual Deploy sa Render; Edge Function changes → redeploy sa Supabase; tapos hard refresh.

## Features (v17.x)
- Anonymous song messages: direct (personal link) + public Browse, text-only post comments, private song replies, reactions
- Per-post card looks and optional public Browse photos; direct-message photos and voice stay private with signed URLs
- Opened receipts (Opened ✓ sa History), Wall of Fame (share/unshare, walang pangalan)
- Love Letter Creator: sariling letter page, server-side quiz unlock, replies, expiry, premium themes
- Premium (limits, themes, walang ads), Support Buddy (AI chat na may crisis fallback, server-side pause, DB rate limits)
- Maintenance Center (admin.html): reports, announcements, bots, premium tools
- PWA install, notifications (diretso sa Inbox ang tap), Web Push kahit sarado ang app (v20), short links

## Security notes
- Voice at photos: private storage buckets; signed URL (1 oras) para lang sa sender at recipient ng message.
- Quiz letters: ang message ay galing lang sa server pagkatapos ng tamang sagot; 5 mali = 10-min lock.
- Rate limits: sends (30/hr per account), support chat (DB-backed per-IP), tickets (3/hr per device + 30/min global), quiz replies (10/hr per letter).
- Views: may server-side dedupe kada anonymous device key (views kada oras/araw), pero hindi ito proof ng unique visitors.
- Policy pages: [privacy.html](privacy.html) · [terms.html](terms.html) · [community-guidelines.html](community-guidelines.html)

## Known limitations
- `app.js` at `style.css` ay malalaking monolithic files (audit C4) — plano hatiin incrementally, hindi sabay-sabay.
- Ang Support Buddy chat ay ipinapadala sa external AI provider (Anthropic) para makasagot; hindi ito naka-store sa app database.
- APK download: wala pang naka-set na URL (install page: "coming soon").
- Multi-page Love Letter publishing ay legacy RPCs pa rin sa production hangga't hindi na-run ang `sql/love-studio-v3.sql` sa Supabase (may graceful fallback ang client).
- Ang `setup.sql` ay dapat i-run ulit pagkatapos ng major migrations (tingnan ang sql/README.md notes).

## Testing
- CI: GitHub Actions — JS syntax check sa bawat push (`.github/workflows/ci.yml`).
- SQL checks: `sql/check-card.sql`, `sql/check-login.sql`.
- Manual: pagkatapos ng bawat version, i-test ang send → inbox → open → voice/photo → receipts → wall → quiz letter → support chat.
