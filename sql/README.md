# SQL files — tamang pagkakasunod

Patakbuhin sa **Supabase > SQL Editor**, isang beses lang, sunod-sunod:

1. `setup.sql` — ang base ng database (kailangan muna bago lahat)
2. `admin-upgrade.sql` — tools ng Maintenance Center
2a. `security-hardening.sql` — admin-only audit log at RLS isolation
3. `admin-user.sql` — idagdag ang sarili mong admin account
4. `profile-upgrade.sql` — profile, stats, page designs
5. `safety-upgrade.sql` — safety center, blocking, reports
6. `card-share-upgrade.sql` — shared card designs (mabilis na Browse)
7. `premium-upgrade.sql` — Premium + trial *(opsyonal, kung gagamitin)*
8. `chat-pause.sql` — pause ng Support chat *(opsyonal)*
9. `reply-upgrade.sql` — anonymous replies: sagot ang nagpadala sa'yo ng private song, papunta sa Inbox nila *(recommended)*
10. `bot-upgrade.sql` — feed bots: extra cute lines, buhay agad ang Browse, at naka-ON na sila *(recommended para lively ang feed)*
11. `love-letter-upgrade.sql` — Love Letter templates (12 designs, 4 Premium). **v2, secure** — i-run ulit kahit na-run na dati, papalitan nito ang lumang hindi secure na bersyon
12. `animated-messages-upgrade.sql` — Animated Messages templates (12 animations, 4 Premium). **v2, secure** — i-run ulit kahit na-run na dati
13. `love-sites.sql` — Love Letter Creator: sariling love letter page na may link, quiz, reply, at expiration *(bagong feature, kailangan i-run para gumana)* **v17.2 update: secure na ang quiz — server-side unlock, 5 mali = 10-min lock, 128-bit slug. I-run ulit kahit na-run na dati.**
14. `open-style-upgrade.sql` — Open Styles + photo sa messages: ang **sender** ang pipili kung paano bubuksan ang message (Classic, Unfold, Envelope, Tear, Postcard, Scroll) at pwede siyang mag-attach ng picture *(bagong feature, kailangan i-run para gumana)*
15. **deep-features.sql** → opened receipts, PRIVATE voice messages (msg-voice bucket: signed URL lang para sa recipient/sender), Wall of Fame, at card_id fix sa send_message (v17.1) **v17.2 update: ayos na ang mark_message_opened param, array na ang receipts, may GRANT na sa can_read_media, tanggal na ang shared_by sa wall_list. I-run ulit.**

> **v17.2:** i-run ulit din ang `setup.sql` — kasama na rito ang account-recovery migration (hindi na mawawala ang Premium, blocks, sender history, love sites, at Wall shares kapag nag-recover sa bagong device).
16. `private-pics.sql` — **v17.3: PRIVATE na ang photo bucket (msg-pics)** — signed URL lang para sa recipient/sender, katulad ng voice. I-run AFTER deep-features.sql (step 15). Safe i-run ulit.
17. `chat-rate-limit.sql` — **v17.4: shared rate limit ng Support Buddy** (database-backed, may auto-cleanup). I-run kasama ng bagong Edge Function deploy. Safe i-run ulit.
18. `reaction-privacy-hardening.sql` — alisin ang direct SELECT sa raw reaction rows (may auth ID, emoji, at timestamp); public feed counts ay patuloy na dumadaan sa `reaction_counts` RPC. Safe i-run ulit; walang data na binubura.
19. `public-card-media.sql` — hiwalay na private bucket para sa photos na sadyang ikinakabit sa public Browse cards, may public-read check lang pagkatapos mailathala ang post, at per-post gradient presets. Patakbuhin lamang pagkatapos ng steps 6, 15, at 16; hindi nito binabago ang private `msg-pics` access.
20. `push-notifications.sql` — **v20: Web Push notifications**: `push_subscriptions` table na may per-account RLS. I-run kasama ng bagong `send-push` Edge Function deploy at VAPID secrets (tingnan ang README). Safe i-run ulit.
21. `admin-storage-status.sql` — admin-only, read-only RPC para makita sa Maintenance Center ang Storage buckets, access level, file limits at bilang ng files. Kailangan ang `setup.sql` at `admin-user.sql`; hindi ito naglilista ng file names o paths. Safe i-run ulit.
22. `admin-donation-links.sql` — admin-only save function para sa donation links, at public read-only list para maipakita sa Settings ang mga link na na-configure ng admin. Tumatanggap lamang ng HTTPS URLs. Safe i-run ulit.
23. `love-studio-beta.sql` — hiwalay na one-time paid-beta access para sa Love Letter Studio, manual payment-reference review ng Admin, bounded code-site storage, at owner publish/unpublish. Kailangan ang `setup.sql`, `security-hardening.sql`, at `admin-donation-links.sql`. **Walang price na preset**; sarado muna ang requests hanggang magtakda ang Admin ng presyo at Donate channel. Safe i-run ulit.
24. `love-studio-beta-hardening.sql` — admin-only ang Studio habang sarado ang beta, at hindi puwedeng gamitin muli sa parehong payment channel ang pending o approved na reference. Patakbuhin pagkatapos ng `love-studio-beta.sql`.

> **v17.4:** i-run ulit din ang `love-sites.sql`, `setup.sql`, at `safety-upgrade.sql` — may bagong server-side field validation, https-only song URLs, reply caps, per-device ticket limits, at server-side view dedupe.

## Diagnosis / pag-aayos
- `check-card.sql` — tseke kung kumpleto ang card design setup (print ng OK o MISSING)
- `check-login.sql` — tseke ang login/RLS problems

## Mga one-time fix (luma, hindi na kailangan sa bagong install)
- `fix-300.sql`, `fix-login.sql` — mga patch na ginamit noon

> Note: may mga nauna nang split files dito (`safety-upgrade-01..04`) — ginawa iyon noon para sa mga limitasyon ng SQL Editor. Ang buong `safety-upgrade.sql` ang gamitin kung sariwang install.
