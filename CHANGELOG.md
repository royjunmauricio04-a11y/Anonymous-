# Unreleased — 2026-12-01: Web Push notifications (v20)

- Admin dashboard (v21): bagong bento Overview na may animated KPI tiles, interactive 7-day chart (messages + new usernames, may hover tooltips), quick-control tiles (maintenance/bot toggle, inline announcement editor), Ctrl+K command palette, People detail drawer, at CSV exports (Posts, People, Support tickets).

- Push kahit sarado ang app: kapag may bagong direct anonymous song sa Inbox mo, may notification na galing sa server (Web Push + VAPID). Ang tap ay diretso sa Inbox. Walang laman ang payload na nagpapakilala sa sender.
- Setup: i-run ang `sql/push-notifications.sql`; generate VAPID keys (`npx web-push generate-vapid-keys`), i-paste ang public key sa `config.js` (`VAPID_PUBLIC_KEY`); i-set ang secrets `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, optional `VAPID_SUBJECT`; i-deploy ang `supabase/functions/send-push`. Hangga't walang VAPID key, gumagana pa rin ang lumang in-app notification behavior.
- Settings: ang "Turn on notifications" button ay nagre-register na rin ng push subscription pagkatapos ng permission.
- Sender side: direct sends trigger the push (fire-and-forget). The edge function verifies the sender session, respects blocks, rate-limits per sender (30/10 min), and cleans dead endpoints (404/410).
- Privacy: bagong `push_subscriptions` table na may per-account RLS; endpoint unique; subscriptions ay nakikita lang ng may-ari.
- sw.js: bagong `push` handler; cache bumped to `anon-shell-v20-3`.
- Docs: TODO/plan refreshed — PR #8 merged, Studio phases 1–6 all in main, document persistence implemented with `sql/love-studio-v3.sql` (owner step: i-run ito sa Supabase para gumana ang persisted multi-page publishing).

---
# Unreleased — 2026-11-16: Per-post card looks, Browse photos, and Love Letter polish

- Main composer: choose the saved, recipient, original, or one of six preset card looks; preview the post; optionally attach a compressed JPEG to a public Browse post. The upload bucket stays private, and signed reads are allowed only after the image is attached to a public message. Direct-message photos and voice remain private.
- Personal-link page: improve contrast and spacing for open-style/photo/voice controls, and clarify that its attachments are private to the sender and recipient.
- Love Letter Creator: add an editable page title, accessible step progress, early message/quiz validation, visible errors across steps, field limits aligned with SQL, and a clearer busy state. The recipient view shows the title, supports keyboard envelope opening, respects reduced motion, and avoids a multi-minute typewriter effect on long letters.
- Main send flow: hide public-only options for direct messages/private replies and guard against stale photo-compression results.
- Love Letter Studio foundation: reorganize the existing creator into a responsive workspace with a live stationery canvas, direct Write/Design/Music/Privacy/Publish navigation, preview dialog, bounded undo/redo, and account-scoped 14-day local draft recovery. Quiz answers are excluded from local drafts. Existing single-page RPCs, saved data, routes, and recipient experience are preserved; multi-page editing, object layers, and a timeline remain future stages rather than placeholder controls.

**Migration:** run `sql/public-card-media.sql` after `card-share-upgrade.sql`, `deep-features.sql`, and `private-pics.sql`. Then deploy the static site and hard-refresh/update the PWA. Regression and JavaScript syntax checks run with `node --test tests/*.test.js`.

---

# v17.3: Love Letter Creator para sa lahat + private na photo bucket

**Desisyon mo:** buksan sa lahat ang Creator, at gawing private ang photos.

## 1. Love Letter Creator — bukas na sa lahat 💌
- Tanggal na ang owner-only BETA lock (config.js OWNER_USERNAMES). Lahat ng naka-login ay pwede nang gumawa ng love letter page.
- Naka-check pa rin sa server ang free/premium limits (2 vs 20 active pages, premium themes, expiration).

## 2. Private na photo bucket (msg-pics) 🔒
- Katulad ng voice messages: **private na ang bucket**, at ang message ay nag-iimbak ng **storage path** na lang. Ang recipient at sender LANG ang makakakuha ng signed URL (valid sa 1 oras) para makita ang photo.
- Migration: awtomatikong gagawing path ng SQL ang mga lumang public photo URLs.
- **Tradeoff sa Wall of Fame:** dahil private na ang photos, hindi na ipapakita ang photo sa Wall cards (kanta at message pa rin ang makikita). Ito ang mas private at mas ligtas na desisyon.

## Paano i-update
1. Supabase > SQL Editor: i-run ang **`sql/private-pics.sql`** (bagong file; i-run AFTER `deep-features.sql`). Safe i-run ulit.
2. Sa Render: Manual Deploy, tapos hard refresh.
3. Test: mag-send ng message na may photo mula sa ibang device (dapat lumabas pa rin ang photo sa Inbox mo), at mag-login sa ibang account (dapat visible na ang Love Letter Creator sa Profile).

---

# v17.2: Security Fixes mula sa Full Source Audit

Galing sa audit (Anonymous_Full_Source_Audit_v2), inayos ang mga critical at high na problema:

**Sa SQL (i-run ulit sa Supabase > SQL Editor — safe kahit ilang beses):**
- `sql/love-sites.sql` — **AYOS NA ANG QUIZ BYPASS (critical)**: hindi na ibinabalik ng `get_love_site` ang message kapag may quiz; bagong `unlock_love_site` RPC ang nagbibigay ng letter lang kapag tama ang sagot. 5 maling sagot = 10 minutong lock. Mas malakas na random slug (128-bit). Tinatanggihan na rin ang negatibong days.
- `sql/deep-features.sql` — tama na ang param name ng `mark_message_opened` (kaya gagana ang Opened ✓), **array** na ang `get_my_sent_receipts` (kaya gumagana ang receipts sa History), may `GRANT EXECUTE` na sa `can_read_media` (para gumana ang private voice), at tinanggal na ang `shared_by` sa `wall_list` (mas private ang Wall).
- `sql/setup.sql` — **account recovery migration**: kapag nag-recover sa bagong device/session, kasama na sa paglipat ang Premium, blocks, message_senders, love_sites, at wall_of_fame. Hindi na sila mawawala.

**Sa code (kasama sa deploy):**
- **app.js** — gagana na ang ▶ Play voice button kahit path-based (private) ang voice file; ang "Share to Wall" ay may **"Remove from Wall"** na (unshare); mas tapat na anonymity wording sa safety note ng private messages.
- **wall.html** — tanggal na ang "shared by @username" (anonymous talaga ang lahat sa Wall).
- **send.js** — normalized voice MIME type (para hindi ma-reject ng storage policy ang `audio/webm;codecs=opus` na tipo ng ibang browser) at may babala na kapag hindi na-upload ang photo o voice (hindi na ito tahimik na ia-drop).
- **sw.js** — kapag ni-tap ang notification, diretso na sa Inbox (hindi lang ifo-focus ang tab); cache bump sa `anon-shell-v17-2`.
- **supabase/functions/support-chat/index.ts** — **server-side pause enforcement** (hindi na ma-bypass ang chat pause sa direct na tawag) at **crisis fallback**: kahit down ang AI provider, may deterministic na sagot pa rin na may hotlines (911, NCMH 1553, Hopeline 0917-558-4673).

**Update steps:**
1. Sa Supabase > SQL Editor: i-run ulit ang `sql/love-sites.sql`, `sql/deep-features.sql`, at `sql/setup.sql` (lahat safe to re-run).
2. **MAHALAGA:** i-deploy ulit ang Support Buddy Edge Function (Supabase Dashboard > Edge Functions > support-chat, o `supabase functions deploy support-chat`) para tumakbo ang bagong pause + crisis code. Hindi sapat ang git push dito.
3. Sa Render: Manual Deploy.
4. Hard refresh sa phone/browser.
5. Test: buksan ang quiz letter (hindi dapat lumabas ang message bago sagutan), mag-send ng voice message (dapat may Play button sa Inbox), i-share sa Wall (walang ipapakitang pangalan), i-check ang Opened ✓ sa History, at subukan ang Remove from Wall.

**Hindi pa inayos (sunod):** server-side owner-only check sa Love Letter Creator (A10), at ang desisyon kung public o private ang msg-pics photo bucket (B3).

---

# v17.1: Security Fix — Private voice messages + card design fix

**Petsa:** Nobyembre 2026

Dalawang critical na problema ang inayos sa v17.0 SQL:

## 1. Private na voice messages 🔒
- **Problema:** Public ang `msg-voice` bucket, kaya kahit sino may hawak ng URL ay pwedeng makinig kahit hindi siya ang recipient.
- **Ayos:** Private na ang bucket. Ang message ay nag-iimbak ng **storage path** na lang (hindi public URL), at may bagong `media_files` table + RLS na nagsasabi kung sino ang may-ari. Ang **recipient at sender LANG** ang makakakuha ng signed URL (valid sa 1 oras) para pakinggan.
- Migration: kung may naipadala nang voice sa ilalim ng v17.0, awtomatikong ililipat ng SQL ang mga iyon sa bagong sistema.

## 2. Card designs, inayos 🎨
- **Problema:** Ang bagong `send_message` ay gumamit ng lumang inline card system (kopya ng buong design sa bawat message), na sumasapaw sa `card_id` + `card_styles` system.
- **Ayos:** Ibinalik ang tamang logic mula sa card-share-upgrade.sql: ang design ay stored once sa `card_styles` at linked via `messages.card_id`.

## Paano i-update
1. Sa Supabase SQL Editor, i-run ang **`sql/deep-features.sql`** (v17.1 na; safe kahit na-run mo na ang v17.0).
2. Sa dulo ng SQL, may check query: dapat **EXACTLY ONE** `send_message` ang lumabas.
3. Sa Render dashboard, i-click ang **Manual Deploy**.
4. Hard refresh, tapos i-test: mag-send ng may voice, at tingnan kung gumagana pa ang card designs sa Browse.

# v17.0: Deep Features (Opened receipts, Voice messages, Wall of Fame)

**Petsa:** Nobyembre 2026

Tatlong bagong deep features, lahat galing sa ating site review:

## 1. Opened ✓ receipts
- Kapag binuksan na ng recipient ang sealed (open style) message mo, makikita mo sa **History** kung ilan ang "opened ✓".
- Server-side ito (RPC `mark_message_opened` + `get_my_sent_receipts`), 7-day window, at hindi nito sinasabi kung sino ang nagbukas.

## 2. Voice messages (hanggang 15 segundo)
- Sa send page: bagong **🎙️ Add a voice message** button. Pindutin para mag-record, pindutin ulit para itigil. Max 15 segundo, hanggang 5MB.
- Ang recipient ay nakakakita ng **▶ Play voice message** button sa loob ng message (kahit sealed o hindi).
- Naka-upload sa `msg-voice` bucket (public read, authenticated insert lang, audio types lang). Kung mag-fail ang upload, mapapadala pa rin ang message na walang voice.

## 3. Wall of Fame
- Kapag natanggap mo ang private na song message, may bagong button sa detail page: **🌟 Share to Wall of Fame**.
- **Ikaw lang ang pwedeng mag-share** ng natanggap mo (sinusuri ng database). Ang pangalan mo at ng nagpadala ay mananatiling lihim.
- Public wall page: **/wall.html**. Sinasabi lang doon ang kanta, message, at kung sino (username) ang nag-share.

## Paano i-update
1. Sa Supabase SQL Editor, i-run ang **`sql/deep-features.sql`** (safe kahit na-run mo na dati).
2. Sa Render dashboard, i-click ang **Manual Deploy**.
3. Pagkatapos ng deploy, i-hard refresh ang site (o isara at buksan ulit).
4. Subukan: mag-send ng may voice + open style sa sarili mong link mula sa ibang device, tapos buksan at tingnan ang History para sa "opened ✓" at ang /wall.html page.

# v16.4: Fix sa sealed letter opening 💌

- **Ayos na ang giant pink box** — dati, kapag sealed pa ang letter, malaking blangkong kahon ang lumalabas dahil nakatago lang sa transparency ang laman. Ngayon, compact na envelope ang nakikita (may 💌 at "Tap to open"), tapos saka lalabas ang message kapag pinindot.
- **Ang photo ay may limit na sa taas** (max 420px) para hindi sakupin ng picture ang buong letter.
- Mas maganda na rin ang itsura ng sealed state bago buksan.

**Paano i-update:**
1. Render > Manual Deploy > Deploy latest commit > hard refresh. (Walang bagong SQL.)

---

# v16.3: Mas ligtas na photo uploads 🔒

- **Authenticated users na lang ang pwedeng mag-upload** ng photo sa msg-pics (hindi na basta anonymous).
- **Max 5 MB** per photo, at **JPEG, PNG, WebP, GIF** lang ang pwede.
- **Public viewing** pa rin ng mga photo (para makita ng recipient).
- Napanatili rin ang **card_styles** functionality para hindi mawala ang dating message card feature.
- Ang frontend (6 open styles, photo upload, p_open_style + p_image sa RPC, sealed letter sa Inbox) ay kumpleto na mula v16.2 — kailangan na lang i-deploy at i-test.

**Paano i-update:**
1. Kung na-run mo na ang adjusted SQL mo, wala nang gagalawin sa Supabase. Kung gusto mong tugma ang repo, i-run ulit ang `sql/open-style-upgrade.sql` (safe).
2. Render > Manual Deploy > Deploy latest commit > hard refresh.
3. I-test: mag-send ng message na may style at photo mula sa link mo (ibang device/incognito), tapos buksan ang Inbox mo.

---

# v16.2: Open Styles + Photo sa mga message 💌📷

- **Sa send page (link mo)**: may bagong **"💌 Customize open style"** button ang magpapadala. Pipili siya sa 6 styles, kagaya ng LovePaper: **Classic** (bumubukas mag-isa), **Unfold** (bubuksan ang paper), **Envelope** (lulurin ang letter), **Tear** (pupunitin ang strip), **Postcard** (ififlip ang card), **Scroll** (bubuksin pababa ang scroll).
- **Photo**: pwede na ring mag-attach ng picture ang sender (📷 Add a photo). Naka-compress at naka-upload sa Supabase Storage (bucket: msg-pics). **Restricted uploads**: authenticated senders lang, max 5MB, JPEG/PNG/WebP/GIF lang, public viewing.
- **Sa Inbox mo**: ang message na may piniling style ay bubukas bilang sealed letter na may animation ng napiling style, kasama ang photo at ang kanta. May 💌 badge din sa card.
- Gumagana pa rin ang lahat kahit hindi pa na-run ang bagong SQL (padadalhan pa rin ang message, walang style muna).

**Paano i-update:**
1. Supabase > SQL Editor > New query > i-paste ang buong `sql/open-style-upgrade.sql` > Run. Ligtas i-run ulit.
2. Render > Manual Deploy > Deploy latest commit > hintayin 1-2 minuto > hard refresh.
3. I-test: buksan ang link mo sa ibang device/incognito, mag-send ng message na may napiling style at photo, tapos tingnan ang Inbox mo dito sa app.

---

# v16.1: Kasama na ang Love Letter Templates sa Love Letter Creator 🎨

- Ang 12 Love Letter Templates (Classic, Pink Rose, Golden, Purple, Blue, Vintage, Sunset, Moonlight, Royal, Diamond, Eternal, Secret) ay pwede na ring piliin bilang theme sa **Step 2 (Design)** ng Love Letter Creator.
- May sariling seal icon na ang envelope depende sa template (❤️ 🌹 💍 💜 💙 📜 🌙 👑 ✨ ∞ 👁️).
- Premium na themes sa Creator: Royal, Diamond, Eternal, Secret, Aurora (👑).
- **Hindi tinanggal** ang Love Letter Templates sa Profile — iyon ang para sa mga love letter na natatanggap mo sa Inbox. Hiwalay na feature pa rin iyon.

**Paano i-update:**
1. Supabase > SQL Editor > New query > i-paste ang buong `sql/love-sites.sql` (v3.1) > Run. Ligtas i-run ulit kahit na-run mo na ang dati.
2. Render > Manual Deploy > Deploy latest commit > hintayin 1-2 minuto > hard refresh.
3. I-test: mag-login bilang Carlisle090117, buksan ang Love Letter Creator, tingnan ang Step 2 (Design) — makikita doon ang lahat ng template styles.

---

# v16.0: Bagong Love Letter Creator — step-by-step na parang LovePaper 💌
## Anong bago (inspired by lovepaper.app/create)
- **Step-by-step builder na may live preview** — 5 steps: (1) Write (para kanino, pipirma ka, message), (2) Design (theme + animation), (3) Music, (4) Extras (quiz + expiration), (5) Preview & Publish. Habang nagta-type ka, live na nagbabago ang preview ng letter.
- **Pipirma na ang sender** — may "Your name" field na, kaya lalabas sa letter ang "— Alex" o kahit anong gusto mong pangalan (o blank = secret admirer).
- **Animation picker — kasama na sa Creator!** Inilipat na rito ang Animated Messages picker (Floating Hearts, Confetti, Sparkle, Typewriter, Fade, Slide, Bounce, Rose Petals, Fireworks, Golden Letter, Vintage Scroll). **Naka-tagong ang Animated Messages section sa Profile** — iisang love letter feature na lang ang makikita.
- Sa recipient page: ang napiling animation ang tumatakbo pagbukas ng letter (confetti, petals, fireworks, typewriter effect, gold shimmer, scroll unfurl, atbp.), kasama ang theme song at sender name.
## KAILANGAN MONG GAWIN
1. Supabase > SQL Editor > New query > i-paste ang LAHAT ng bagong `sql/love-sites.sql` (v3) > Run. Ligtas i-run ulit kahit na-run mo na ang v2.
2. Render > Manual Deploy > Deploy latest commit > i-hard refresh.
## Paalala
BETA pa rin ito: ang Love Letter Creator ay nakikita lang ng mga username sa `config.js` > `OWNER_USERNAMES` (Carlisle090117).

---

# v15.6: BETA mode ang Love Letter Creator (owner lang muna) 🧪
## Anong bago
- Naka-**BETA** na ang Love Letter Creator: may dilaw/pink na "BETA" tag sa tabi ng pangalan nito sa Profile.
- **Nakatago ito sa lahat ng normal na users.** Ang makakakita lang ay ang mga username na naka-lista sa `config.js` > `OWNER_USERNAMES` (kasalukuyan: **Carlisle090117**). Para magdagdag ng iba, i-edit lang ang linya na yan sa config.js.
- Bakit BETA muna: para matuloy ang mga feature (quiz, replies, expiration, theme song, custom audio link) nang hindi pa nakikita ng publiko habang nire-reset at tinitest.
## Kung paano i-test bilang owner
1. Mag-login sa app gamit ang username na nasa OWNER_USERNAMES.
2. Puntahan ang Profile > **Love Letter Creator [BETA]** > Open Love Letter Creator.
3. Gumawa ng test letter, kopyahin ang link, at buksan sa private/incognito tab.
## Tungkol sa 404
Kapag 404 ang lumabas sa love-create.html o love.html, ibig sabihin hindi pa na-deploy sa Render ang mga bagong files. Iwasan din ang luma ng cache: i-hard refresh o i-clear ang site data. Pagkatapos ng bawat update, mag-Manual Deploy sa Render bago mag-test.

---

# v15.5: Theme Song sa Love Letter Creator 🎵
## Anong bago
Pwede nang maglagay ang users ng **theme song** sa love letter page nila — sila ang bahala kung anong kanta.
- **Quick picks** — 8 ready-made OPM hits (Tingin, Multo, Dilaw, Binibini, Sana, Raining in Manila, Kathang Isip, Pantropiko). Pindutin lang, magse-search agad.
- **Search** — pwedeng maghanap ng kahit anong kanta (iTunes Search API: libre, walang API key na kailangan).
- **Sariling audio link** — pwede ring mag-paste ng sariling .mp3/.m4a link kung ayaw nila ng search results.
- **Sa recipient page** — kapag binuksan ang letter, automatic na tumutugtog ang song (naka-loop, may play/pause button, at nakikita ang title at artist sa maliit na player).
- **Sa Creator** — makikita ang 🎵 song tag sa bawat love letter sa listahan, at pwedeng palitan ang song sa Edit.
## KAILANGAN MONG GAWIN (1 minuto)
1. Supabase > SQL Editor > New query.
2. I-paste ang LAHAT ng bagong `sql/love-sites.sql` (v2, may theme song na), tapos Run. Ligtas i-run ulit kahit na-run mo na ang v1 — automatic nitong idadagdag ang song columns.
3. I-deploy ulit sa Render (Manual Deploy > Deploy latest commit), tapos i-hard refresh.
Note: walang API key na kailangan — ang song search ay iTunes Search API na libre at keyless.

---

# v15.4: Love Letter Creator — gumawa ng sariling love letter page na may link! 💌
## Anong bago
Bagong feature ang **Love Letter Creator**: hindi na basta templates lang — pwede ka nang gumawa ng BUO mong love letter page at ipasa ang link sa special someone.
- **Sariling page na may secret link** — gumawa ng letter (title, para kanino, message), tapos bigyan ka ng link tulad ng `anonymous-ztsp.onrender.com/love.html?s=abc123`. I-send mo yan kahit kanino.
- **Quiz gate (opsyonal)** — pwede kang maglagay ng tanong (hal. "Anong petsa tayo nag-kilala?"). Tama ang sagot, saka lang mabubuksan ang letter. Ang tamang sagot ay hindi lumalabas sa browser — naka-check sa server.
- **Reply box** — pwedeng mag-reply ang recipient sa letter mo, at makikita mo ang mga reply sa Creator page.
- **Expiration** — pwede mong takdaan kung kailan mag-e-expire ang letter (1 araw hanggang 1 taon, o never para sa Premium). Kapag expired, "This letter has expired" na ang makikita.
- **7 themes** — Rose, Midnight, Ocean, Sunset (libre) + Royal, Aurora, Eternal (Premium lang, naka-check sa server).
- **Views counter** — makikita mo kung ilang beses nabuksan ang bawat letter.
- **Pause / Resume / Edit / Delete** — kontrolado mo ang bawat page mo.
## Limits (para patas)
- Free: hanggang **2 active** love letter pages, expiration hanggang **30 days**.
- Premium: hanggang **20 active** pages, expiration hanggang **1 year o never**, at Premium themes.
## Saan ito makikita
- Sa **Profile**, bagong section: **Love Letter Creator** > "Open Love Letter Creator". Dodoon ang `love-create.html` (gumawa/manage) at ang `love.html` (ang page na nakikita ng recipient, may envelope, hearts animation, quiz, at reply box).
## KAILANGAN MONG GAWIN (1 minuto)
1. Supabase > SQL Editor > New query.
2. I-paste ang LAHAT ng bagong `sql/love-sites.sql`, tapos Run. Hintayin ang Success.
3. I-deploy ulit sa Render (Manual Deploy > Deploy latest commit), tapos i-hard refresh.
Security note: ang mga bagong table ay may RLS (sarili mo lang ang data mo), at ang pag-view/reply ng bisita ay dadaan sa secure na server functions — hindi direktang access sa tables.

---

# v15.3: Security fix sa Love Letter at Animated Messages (IMPORTANTE: i-run ang SQL)
## Ano ang problema
May butas sa seguridad ang dalawang SQL files na ginawa noong v15 (`love-letter-upgrade.sql` at `animated-messages-upgrade.sql`):
- Kahit sino na hindi naka-login ay pwedeng i-unlock ang mga **Premium** templates (Royal Love, Diamond, Eternal Love, Secret Admirer, Rose Petals, Fireworks, Golden Letter, Vintage Scroll) para sa KAHIT ANONG account, gamit lang ang tamang utos. Hindi naka-check ng server kung totoong Premium ang user.
- Kahit sino ay pwedeng direktang magbago ng laman ng mga table (i-unlock ang lahat, baguhin ang mga naka-save na template ng ibang tao).
## Ano ang inayos (sql/love-letter-upgrade.sql at sql/animated-messages-upgrade.sql, bagong bersyon)
- **RLS (Row Level Security):** ang bawat user ay nakakakita lang at nakakagalaw lang ng sarili niyang data. Bawal na ang direktang pagsulat ng bisita sa mga table.
- **auth.uid() sa server:** ang mga function (unlock, activate, get, record) ay gumagamit na ng tunay na naka-login na user mula sa server, hindi na tinatanggap ang sinasabi ng app. Walang malay na bisita = wala siyang makukuha.
- **Totoong Premium check sa server:** bago i-unlock ang Premium template, tinitingnan ng server ang `premium` table (galing sa `premium-upgrade.sql`). Kung hindi active ang Premium o trial, hindi matutuloy ang unlock.
- Idinagdag din sa `sql/README.md` ang dalawang files na ito sa tamang pagkakasunod (steps 11-12).
## KAILANGAN MONG GAWIN (1-2 minuto)
1. Supabase > SQL Editor > New query.
2. I-paste ang LAHAT ng bagong `sql/love-letter-upgrade.sql`, tapos Run. Hintayin ang Success.
3. I-paste ang LAHAT ng bagong `sql/animated-messages-upgrade.sql`, tapos Run. Ligtas i-run ulit kahit na-run na dati.
4. I-deploy ulit sa Render (Manual Deploy > Deploy latest commit), tapos i-hard refresh.
Walang binago sa app.js, index.html o style.css: pareho pa rin ang itsura at takbo ng app, secure na lang ang likod.

---

# v15.2: Inalis ang link box sa Profile (mas malinis)
## Ano ang binago (index.html, app.js)
- Inalis sa Profile tab ang lumang link box: ang "This is your link..." na teksto, ang link mismo, at ang Facebook / "Share to IG, Messenger, more" / "Share link as story" na buttons.
- Mas malinis ngayon ang Profile. Ang pag-copy at pag-share ng link ay nasa Copy at Share buttons sa tabi ng username mo (at ang mismong link text ay pwedeng pindutin para i-share). Inayos ko rin ang Share popup: dati, walang ginagawa ang mga button sa loob nito; ngayon gumagana na ang "Share link as story" at "Share to IG".
- Ang "Add a PIN" na paalala ay nandiyan pa rin (lalabas lang kapag wala ka pang PIN).
- Walang SQL na kailangan. I-deploy ulit sa Render tapos i-hard refresh.

---

# v15.1: Fix - nawala ang mga button, ayaw gumana ang site
## Ano ang nangyari
Pagkatapos ng v15 (Animated Messages at Love Letters), ay lumabas na ayaw mag-click ng kahit anong button, at tulog ang site (red na bilog na may clock). Hindi load ang Browse, Inbox, Submit - parang frozen.
## Ano ang sanhi (isang maliit na `}` lang!)
Sa `app.js`, sa code ng copy button sa Profile, may kulang na closing brace (`}`) sa `if ($('copy')) {` block na nilikha ng v15 update. Dahil sa kulang na brace, may SYNTAX ERROR ang buong app.js ("Unexpected token ')'"), kaya hindi tumakbo ang JavaScript SA BUONG PAGE. Kaya nga hindi gumagana ang LAHAT ng button kahit na isa lang ang sira.
## Ano ang inayos (app.js)
Idinagdag ang kulang na `}`, inayos ang indentation, at na-verify na maganda ang buong code bago i-push (compile check: OK). Buong v15 features (Animated Messages, Love Letters, copy/share buttons sa Profile) ay buo pa rin at gumagana, kasama ang mga naunang fixes (Settings tab, PH iTunes store, spinner, Enter key sa login).
## Paano ayusin sa phone mo
I-deploy ulit sa Render (Manual Deploy > Deploy latest commit), maghintay ng 1-2 minuto, tapos buuin mong isara ang browser/app at buksan ulit. Kung luma pa rin ang itsura, i-clear ang site data (v15 na ang service worker, kaya kusang magpapalit ang mga file pagkatapos ng deploy).
## Aral (para sa mga susunod na update)
Ang app mo ay ISANG malaking JavaScript file: kung may maliit na syntax error man lang, humihinto ANG LAHAT (hindi lang ang bahagi na may mali). Kaya bago bawat push, ginagawa ko ng compile check ang buong file.

---

# v14: premium pass - SVG icons lahat, spinner, mas mabilis (walang SQL na kailangan)
Mga pagbabago sa code lang ito (app.js, send.js, index.html, send.html, style.css). I-deploy ulit sa Render, tapos i-hard refresh. WALANG SQL na kailangang i-run.

## Mga icon: lahat SVG na, perpekto ang alignment
- Bago: may mga text character pa na icons (↻, ✎, ×, ›, ↗) na iba ang tayo sa bawat phone. Ngayon: lahat ay tunay na SVG drawings na nasa gitnang-gitna sa lahat ng device.
- Pinalitan: refresh button sa Browse, pencil sa profile photo, close sa Support Buddy, chevron sa Settings rows, arrow sa "Open in Spotify", at ang × sa remove-song (Submit at link page).
- Kasama na rito ang dating SVG play/pause icons (v10 alignment layer) - naka-merge lahat, hindi na text glyph ang natitira.

## Core systems
- **Login/Signup:** pindutin ang Enter sa keyboard = agad mag-submit (gumagana sa username, PIN, email, password). Auto-focus sa tamang field kapag lumipat ng tab. Sa mobile, "Go" ang lalabas sa keyboard.
- **Song preview:** habang naglo-load ang 30-second preview, may spinning icon (hindi na blank). Kung walang preview, bumabalik agad sa play icon.
- **Bilis:** preconnect sa iTunes servers (mabilis mag-load ang album covers at previews), lazy-loading ang mga cover art (tipid data, smooth scroll).

## Fix: song previews (kabilangan ng PH)
- Ang preview search ayun sa **Philippine iTunes store** (may fallback sa US store kung wala sa PH).
- **iOS audio unlock:** may silent sound na pinapatugtog sa unang tap, para gumana agad ang susunod na preview sa iPhone.
- Kapag na-block ang autoplay, may "Tap Play again" na paalala at hindi na ito error.
- Gumagana ito sa main app at sa personal link page (send.js).

## Bots at replies (server-side, 24/7)
- **bot-upgrade.sql + reply-upgrade.sql** (naka-run na): may `bot_tick()` na tumatakbo kada minuto via pg_cron (`anonymous-bot` job), kaya nagpo-post ang bots kahit walang bukas na app.
- 8 seed posts ng bots sa Browse, may cute **BOT badge** sa feed cards.
- **send_reply():** pwedeng magsagot ng anonymous song reply sa nagpadala sa Inbox mo (hindi mo matutukoy kung sino).

## Round 2 features
- **Trending songs chart** (Browse), **sender streaks at badges** (naka-save sa device), **anonymous replies**, at **AdSense slots** (ilagay ang publisher ID sa config.js para magka-live ads).

## Settings page (v13)
- Bagong Settings tab: theme picker (light/dark/system), notifications toggle, copy link, feedback, logout.

## Paano i-deploy ang v14
1. Render Dashboard > ang Static Site mo > **Manual Deploy** > Deploy latest commit (o awtomatiko na kapag naka-auto-deploy sa GitHub).
2. Maghintay ng 1-2 minuto, tapos **i-hard refresh** (Ctrl+Shift+R sa computer; sa mobile, isara nang buo ang browser/app then buksan ulit).
3. Subukan: pindutin ang Enter sa login (dapat mag-submit agad), mag-play ng preview (dapat may spinner habang naglo-load), at tingnan ang mga icon sa Browse at Settings (pare-pareho ang tayo sa lahat ng phone).

---

# v13: Settings page
- Bagong **Settings tab** sa navigation: theme picker (light / dark / system), notifications toggle, **Copy link** button, Send feedback, at shortcut sa Support & FAQ.
- May **Account** box: Log out button at paalala na kailangan ang PIN (o email login) para bumalik, pero ligtas ang Inbox sa username mo.
- Naka-wire na lahat: buong Settings page gumagana kasama ng logout, theme picker, at notifications.

# v12: precision pass - drawn icons + song preview fix
- **Icon alignment system:** centered play/pause buttons, `.ico` sizing layer sa style.css, hindi na gumagalaw ang bottom navigation sa tap. Pro polish sa buong app.
- **SVG play/pause icons:** drawn na SVG (hindi text character) sa main app at sa personal link page, nasa gitnang-gitna sa lahat ng phone.
- **Song preview fix:** ang preview search ay **PH iTunes store** na (may US fallback), may **iOS silent-audio unlock** para gumana agad ang preview sa iPhone, at may "Tap Play again" na paalala kapag na-block ang autoplay (hindi na error).
- Kasama sa fix ang link page (send.js) at Settings copy-link bug (double-backslash regex na nag-freeze ng app).

# v11: bots + BOT badge
- **bot-upgrade.sql** (naka-run na): may `bot_tick()` na tumatakbo **kada minuto** via pg_cron (job name `anonymous-bot`), kaya nagpo-post ang bots 24/7 kahit walang bukas na app. 90-minuto ang interval ng bawat bot.
- 8 seed posts ng bots sa Browse, may cute pool lines.
- **BOT badge chip** sa feed cards para kita agad kung alin ang bot posts.
- **reply-upgrade.sql** (naka-run na): `send_reply()` - pwedeng magsagot ng anonymous song reply sa nagpadala sa Inbox mo (walang maturukang sender).

# v10: Trending, badges, AdSense + service worker
- **Trending songs chart** sa Browse (Trending chips) at **sender streaks & badges** (saves sa device mo).
- **AdSense-ready ad slots:** ilagay ang publisher ID sa `config.js` (ADSENSE_ID) para magka-live ads; kung wala, house ads ang lumalabas.
- Bagong **service worker** (mas magaling mag-cache). Kapag luma ang itsura pagkatapos mag-update: i-clear ang site data o i-hard refresh.
- Kasama rito ang Round 2 features: anonymous replies sa Inbox senders, sender badge pills, at Trending styles.

# v9: fun layer + login fix
- **Fun layer:** sticker-style house ads, bouncy spring animations, confetti burst, washi-tape daily card, at party-dot headline.
- **Fix sa "Please log in again to do that.":** token refresh at retry, at naglo-load na bilang guest ang public posts (Browse, search, link page) kahit mag-expire ang login. Hindi ka na rin basta nalolo-logout kapag mahina ang signal.
- (Detalye ng v9 login fix: nakasama pa rin sa ibaba ang buong paliwanag.)

---

# Fix: "Please log in again to do that." sa Browse (v9)

## Ano ang nangyari
Naka-login ka pero walang lumalabas na post sa Browse. Ang lumalabas ay "Please log in again to do that."
Nagawa ko ulit ang problema sa test: kapag **tinanggihan ng server ang naka-save mong login** (nag-expire ang token at hindi ito na-refresh dahil mahina ang signal, VPN, o limit ng server; o kaya ay permission error), ang app ay nagpapakita ng error at **walang laman ang Browse**, kahit public ang mga post at kahit sino ay pwedeng makabasa nito.

## Ano ang inayos (`app.js`, `sw.js`)
1. Kapag tinanggihan ang login, **magre-refresh muna ang app ng token at uulitin ang request** (kusa, hindi mo mapapansin).
2. Kapag hindi pa rin gumana, ang **mga public na bagay (Browse, search, link page, reactions, designs) ay ilo-load bilang guest**. Lalabas pa rin ang mga post.
3. Ang **mga private na bagay ay hindi kailanman nagpapakita ng "no messages" nang mali.** Ang Inbox ay magpapakita ng error, hindi ng walang laman.
4. Ang **mahina o nawawalang signal ay hindi ka nilo-logout.** Ang logout lang ay kung talagang patay na ang login. Kapag nangyari iyon, may lalabas na "Your login ended" at ang Inbox, Submit at Profile ay hihingi ng bagong login. Gumagana pa rin ang Browse.
5. Kung may error pa rin, may **Try again** na button at maliit na teksto (halimbawa "Error 401 PGRST301") para malaman natin ang totoong sanhi.

## Kung may error pa rin
Patakbuhin ang `check-login.sql` sa Supabase SQL Editor (nagbabasa lang ito, walang binabago). Dapat OK ang bawat linya. Ipadala sa akin ang linyang hindi OK.

## Mga disenyo ng card na hindi nakikita ng ibang account
Nasa repo mo na ang `card-share-upgrade.sql`. Siguraduhing na-run mo ito, tapos i-run ang `check-card.sql`. Dapat OK ang lahat. Pagkatapos noon, makikita ng lahat ng account ang background ng card, kasama sa loob ng binuksang message.

## Termux
```
cd ~/Anonymous-
git pull
unzip -o ~/storage/downloads/anonymous-v9-fix.zip
git add -A
git commit -m "v9: public posts always load, token refresh and retry, no false logout"
git push
```
Sa Render, maghintay ng 1 hanggang 2 minuto. Tapos isara ang app/APK nang buo at buksan ulit. Kung luma pa rin, i-clear ang site data (may service worker, v12 na ito ngayon).

---

# Anonymous: v8 (malinis na address, Block at Report, Activity)

## 1. Malinis na address (walang .html)
| Dati | Ngayon |
|---|---|
| `/admin.html` | **`/admin`** |
| `/install.html` | **`/install`** |
| `/index.html` | **`/`** (ang mismong address ng site) |
| `/send.html?to=pangalan` | `/pangalan` (ginagawa na ito dati ng short link) |

Gumagana na ito agad kahit wala kang gagawin: kapag binuksan ang `/admin`, dadalhin ka ng app sa tamang page at ipapakita ang `/admin` sa address bar. Pero para hindi na dumaan sa dagdag na hakbang, magdagdag ng 2 rule sa Render:

1. Render Dashboard, tapos ang Static Site mo, tapos **Redirects/Rewrites**.
2. **Burahin muna ang rule na `/*` -> `/send.html`.** (Ayon sa Render docs, ang bagong rule ay napupunta sa dulo, at ang unang tumugma mula sa itaas ang ginagamit. Kapag nasa itaas ang `/*`, hindi na aabot ang iba.)
3. Magdagdag ng mga rule na ito, ayon sa pagkakasunod. Source, Destination, Action **Rewrite**:
   - `/admin` -> `/admin.html`
   - `/install` -> `/install.html`
4. Idagdag ulit ang huling rule: `/*` -> `/send.html` (Rewrite). Dapat ito ang NASA DULO.
5. Subukan: buksan ang `https://anonymous-ztsp.onrender.com/admin`. Dapat lumabas ang login ng admin, at `/admin` ang nasa address bar.
Tandaan: hindi pwedeng i-redirect ng Render ang mga `.html` na totoong file, kaya ang lumang `/admin.html` ay gumagana pa rin at ginagawa lang itong `/admin` sa address bar.

## 2. Bagong features (v8)
- **Block sender (sa private message):** buksan ang message sa Inbox, tapos **Safety**, tapos **Block sender**. Hindi na makakapag-message ang taong iyon sa iyo. **Hindi mo malalaman kung sino siya.** Kapag nag-block, ang makikita niya ay "This person is not accepting messages from you."
- **Report this message:** pwede na ring i-report ang private message. Ito lang ang paraan para mabasa ito ng admin (ikaw ang pumayag sa pag-report).
- **Recent views / Activity (Profile tab):** listahan ng "New private message" at "Someone opened your link" na may oras. Walang pangalan, lokasyon, o device.
- **Blocked senders:** nakikita kung ilan ang naka-block, at may **Unblock everyone** kung nagkamali ka.
- Ang admin report list ay nagsasabi na kung private ang na-report.

### Hindi ko ginawa (sinadya)
Ang mga "Sender Hints" na gaya ng sa NGL (lokasyon, phone/device details, kung sino ang nagpadala, "watch ad o Pro para i-reveal"). Dahil:
1. Sinira nito ang pangako ng app mo sa nagpapadala: "They will never know it was you."
2. Kukuha ito ng lokasyon at device ng mga taong hindi pumayag.
3. Ang NGL mismo ay pinagbawalan ng US FTC noong 2024 dahil sa mga pekeng mensahe at mapanlinlang na "hints". Kung peke ang hints, panlilinlang ito. Kung totoo, paglabag sa privacy.
Ang pwede at ligtas: Block, Report, Views, Activity (nandito na).

### Paalala sa privacy (nabago na sa FAQ)
Para gumana ang Block, may **nakatagong code** ang bawat private message na nag-uugnay dito sa device account ng nagpadala. Hindi ito nakikita sa app, sa admin page, o sa API, at walang nakalagay na pangalan. Pero ang may hawak ng database (ikaw, sa Supabase) ay teknikal na makakabasa ng table na `message_senders` sa SQL Editor. Huwag mo itong gamitin para alamin kung sino ang nagpadala. Iyon ang pangako mo sa mga user. Ang public posts ay walang ganitong code.
Limitasyon: pwedeng mag-clear ng browser data ang nag-block at gumawa ng bagong anonymous account. Hindi ito perpektong proteksyon, pero sapat laban sa karaniwang pang-aabuso. Ang mga lumang message (bago ang upgrade na ito) ay hindi ma-block dahil walang code.

## 3. SQL para sa database (hinati sa maliliit na parte)
Nasa folder na `sql/`. 4 na parte lang. Sa Supabase, SQL Editor, New query:
1. Buksan ang `sql/safety-upgrade-01-of-04.sql`, kopyahin ang LAHAT, i-paste, Run. Hintayin ang "Success".
2. Gawin ang pareho sa `02`, `03`, at `04`, ayon sa numero.
3. I-run ang `sql/safety-check.sql`. Dapat: `new_tables = 3`, `new_functions = 4`, `send_message_versions = 1`.
Ligtas i-run ulit. Kung "Run this query?" ang tanong dahil may `drop`, pindutin ang Run. (Ang buong bersyon ay nasa `safety-upgrade.sql` at kasama na sa `setup.sql` para sa bagong database.)
Kung hindi mo ito patatakbuhin, gumagana pa rin ang buong site. Hindi lang lalabas ang Block at Recent views.

## 4. Termux: i-upload
```
cd ~/Anonymous-
git pull
unzip -o ~/storage/downloads/anonymous-v8.zip
git add -A
git commit -m "v8: clean URLs, block and report private messages, activity"
git push
```
Sa Render, maghintay ng 1 hanggang 2 minuto. Kung luma pa ang itsura, i-clear ang site data (may service worker).

## 5. Paano subukan
1. `/admin` at `/install` ay bumubukas nang walang `.html`. Ang `/admin.html` ay gumagana pa rin.
2. Gumawa ng 2 account. Magpadala ng private message mula sa isa. Sa kabila, buksan ang message sa Inbox. Dapat may **Safety** (Report, Block sender).
3. Block sender, tapos subukang magpadala ulit mula sa unang account. Dapat lumabas ang "not accepting messages".
4. Profile tab: dapat may Activity, at "Blocked 1 sender" na may Unblock everyone.

---

# Anonymous: gawing app at ipamahagi (v7)

## Ano ang meron ka na
- Ang app mo ay **PWA** (may manifest, service worker, icons) at may **APK** na ginawa mo sa PWABuilder (`com.onrender.anonymous_ztsp.twa`).
- Ang `.well-known/assetlinks.json` mo ay may totoong fingerprint. Ito ang dahilan kung bakit nawawala ang URL bar sa loob ng APK.
- **Tapos na ang pag-check ko:** lahat ng file na kailangan ng manifest at service worker ay nandoon, tama ang format ng fingerprint, at walang error sa pag-load.

## Ano ang bago (v7)
- **`install.html`**: ang pahina na ibibigay mo sa mga tao. May 3 paraan: (1) **Install app** na button (pinakamadali, hindi na kailangan ng APK at walang "unknown apps"), (2) **Download the APK** (ang Linkvertise link mo), (3) steps para sa iPhone. Kapag naka-install na, sasabihin nitong "you're all set".
- **`apk-link.js`**: dito mo ilalagay ang Linkvertise link mo (isang linya lang).
- May link na **Install the app** sa footer ng main app.
- Ang manifest ay may 2 screenshot para mas maganda ang install window ng Chrome. Binago ang service worker (v10).

## Paano ibigay sa iba (APK + Linkvertise)
Ang **Linkvertise ay link lang** (ads bago ang download). Hindi ito pwedeng pag-imbakan ng file. Kaya:

### 1. Kunin ang APK
Sa PWABuilder zip na dina-download mo, ang gagamitin ay `app-release-signed.apk`. **Huwag ibigay kahit kanino ang `signing.keystore` at ang `signing-key-info.txt` (may password).** Itago ang dalawa na iyon sa safe na lugar. Kapag nawala, hindi ka na makakagawa ng update na tatanggapin ng mga naka-install na.

### 2. I-upload ang APK sa GitHub Releases (libre at maaasahan)
1. Buksan ang repo mo sa GitHub (Desktop site sa phone), pindutin ang **Releases**, tapos **Draft a new release**.
2. Tag: `v1.0.0`. Title: `Anonymous app`.
3. I-attach ang `app-release-signed.apk`. Pangalanan itong `Anonymous.apk` bago i-upload.
4. **Publish release.**
5. Sa release page, i-long-press ang `Anonymous.apk` at **Copy link address**. Ito ang direct link.

### 3. Gumawa ng Linkvertise link
Sa linkvertise.com, gumawa ng bagong link at i-paste ang direct link galing sa GitHub bilang destination. Kopyahin ang Linkvertise link na ibibigay nila.

### 4. Ilagay sa app mo
Buksan ang `apk-link.js` at ilagay sa pagitan ng mga quote:
```
window.APK_URL = "https://linkvertise.com/...";
```
Tapos i-push (Termux commands sa baba). Ang ibibigay mo sa mga tao ay ang link ng install page: `https://anonymous-ztsp.onrender.com/install.html`

## Kapag may update
- **Mga update sa site (design, features, SQL):** awtomatiko na ito sa lahat ng naka-install. Ang app ay bintana lang papunta sa website mo, kaya hindi nila kailangang mag-download ulit ng APK.
- **Kailangan lang ng bagong APK** kapag binago mo ang pangalan, icon, o package settings. Sa PWABuilder, piliin ang **Signing key: Use mine** at ilagay ang keystore at password mo (hindi "New"). Dagdagan ang **Version code** (2, 3, ...). Hindi dapat magbago ang Package ID. Kung "New" ang pinili mo, magkakaiba na ang fingerprint, kaya babalik ang URL bar at hindi mag-uupdate ang lumang install.

## Kailangan mong malaman
- **Play Protect:** sa mga APK na hindi galing sa Play Store, maaaring lumabas ang "unrecognized developer". Kaya may steps sa install page (More details, Install anyway). Hindi ito nangangahulugang may virus.
- **Hindi secure ang Linkvertise bilang pintuan:** pwedeng makita ng iba ang direct GitHub link (halimbawa sa Releases page mo, kung public ang repo) at laktawan ang ads. Okay lang kung ang gusto mo ay kita, hindi proteksyon.
- **Tiwala ng users:** maraming ads at paghihintay bago mag-download ang pwedeng magpa-alinlangan sa mga tao. Kaya inuna sa install page ang libreng **Install app** na button.
- **Sa 2027:** simula Setyembre 30, 2026, humihingi na ang Google ng verified developer para sa mga app na ini-install sa Brazil, Indonesia, Singapore at Thailand. Kasunod ang buong mundo sa 2027. Ang Pilipinas ay wala sa unang apat. Ang mga APK na hindi verified ay mas mahirap i-install (may dagdag na hakbang at paghihintay). Hindi ito nakakaapekto sa **Install app** na button o sa pag-gamit ng site.
- **Notifications:** gumagana habang bukas ang app. Wala pang totoong push notification kapag sarado.
- **Kapag mali ang fingerprint:** mawawala ang full-screen at lalabas ang URL bar. Buksan ang `https://anonymous-ztsp.onrender.com/.well-known/assetlinks.json` sa browser. Dapat JSON ang lumabas, hindi isang page. Kung page ang lumabas (dahil sa `/* -> /send.html` rewrite sa Render), magdagdag ng rule sa Render: `/.well-known/*` -> `/.well-known/*` na NASA ITAAS ng catch-all.

## Termux: i-upload ang bagong files
```
cd ~/Anonymous-
git pull
unzip -o ~/storage/downloads/anonymous-v7-app.zip
git add -A
git commit -m "v7: install page, APK link, manifest screenshots"
git push
```
(Kung wala pa ang folder: `git clone https://github.com/royjunmauricio04-a11y/Anonymous-.git` muna, tapos `cd Anonymous-`.)
Pagkatapos ng 1 hanggang 2 minuto sa Render, buksan ang `/install.html`. Kung luma pa ang itsura, i-clear ang site data o i-hard refresh (may service worker).

## Paano subukan
1. Sa Chrome ng Android, buksan ang `/install.html`. Pindutin ang **Install app**. Dapat may Anonymous na sa home screen at bubukas ito full-screen.
2. Ilagay ang Linkvertise link sa `apk-link.js`. Buksan ulit ang install page. Dapat lumabas ang **Download the APK**.
3. I-install ang APK sa ibang phone. Dapat walang URL bar sa taas.
4. Sa iPhone (Safari), dapat ang steps ng Add to Home Screen lang ang nakikita.

---

# Anonymous: gabay sa setup at update (Taglish)

## v6.2: Views at pag-update
- Dalawa na ang pwedeng i-edit sa Profile: **Message card style** (para sa mga card) at **Link page background** (ang itaas ng link page mo). Ang litrato sa background ay lumalabas nang **buo**, hindi naka-crop. **I-run ulit ang `profile-upgrade.sql`** (may bagong `page_bg` column at `set_page_bg`).
- Ang card design ng nag-send ay naka-save na sa mismong post (column `card`), kaya nakikita ito ng lahat sa Browse. Kinukuha ito ng server mula sa saved profile ng nag-send. May checkbox sa Profile para patayin. **I-run ulit ang `profile-upgrade.sql`** (may bagong 10-argument na `send_message`). Hangga't hindi pa na-run, gumagana pa rin ang pag-send at Browse, pero hindi pa nakikita ng iba ang design.
- Sa **Browse** at **History**, ang post para sa taong may card design ay suot ang design niya. Ang post na ipinadala mo mismo (sa device mo) ay suot ang design mo kung walang design ang tatanggap. Kailangan ng `profile-upgrade.sql` ulit (may bagong `public_cards`).
- Hiwalay na ulit ang **Inbox** (mga message lang) at ang **Profile** tab (litrato, stats, checklist, card style, link at PIN). Bumalik ang Profile button sa ibaba.
- Ang card design na ginawa mo sa Profile ay ginagamit sa Inbox, sa Submit preview, at sa link page ng bisita.
- Bumalik na ang **Views** (ilang beses binuksan ang link mo) sa Inbox profile. Para gumana: i-run sa Supabase SQL Editor ang `profile-upgrade.sql` (o ang buong `setup.sql`, kumpleto na ito ulit).
- Ang `setup.sql` ay kasama na ulit ang `admin-upgrade.sql` at `profile-upgrade.sql` sa dulo, kaya hindi na nawawala ang profile photo, card style, views at blocked words kapag ni-run ulit.
- Hindi na tinatakpan ng Support button ang Play button (nawawala ito habang nag-i-scroll), at hindi na natatakpan ng bottom bar ang footer.

## Ano ang bago sa bersyong ito (v5)
- **Na-fix ang bug:** hindi natatanggap ng may-ari ang message galing sa link page. Ang Inbox ay naghahanap gamit ang username na may capital letters (hal. "RoyJun"), pero lowercase ang naka-save, kaya laging walang laman. Ngayon, ang Inbox ay nagpapakita ng lahat ng direct message na para sa account mo, kahit anong spelling.
- **Bagong send.html:** malaking pulang header na may pangalan, mga ideya ng message na pipindutin, bilang ng letra, preview ng kanta bago mag-send, at success screen na may cover ng kanta.
- **Username na may random number:** pwede nang pareho ang napiling pangalan ng maraming tao. Dinadagdagan ng app ang dulo ng 4 na numero, halimbawa `rjay_4821`, kaya laging magkakaiba ang buong username. Ang pangalan mo ay 3 hanggang 15 letra, at ang buong username ay hanggang 20. Ang buong username (kasama ang numero) ang gamit sa link mo at sa pag-log in. Ang mga lumang username na walang numero ay gumagana pa rin at hindi nagbabago.
- **PIN login:** buong username + PIN. Pwede ka nang mag-log in ulit sa bagong phone at kasama ang Inbox mo. May "Add a PIN" na paalala sa mga walang PIN pa.
- **Hindi ka na basta nalolog-out:** kapag mahina ang signal, hindi na buburahin ang session mo (dati, ito ang pinakamalamang na dahilan ng pagkawala ng Inbox).
- **Badge sa Inbox:** may bilang ng bagong message.
- **Logo at icons:** favicon, app icon, at preview image kapag ni-share ang link.
- **Mas matalinong Support Buddy:** mas malakas na model, naaalala ang buong usapan, may kaalaman tungkol sa app, nagmumungkahi ng kanta, at may daily cap para hindi ka mabigla sa bill.

## Ano ang buburahin sa GitHub repo mo
Ang mga lumang SQL na ito ay napalitan na ng `setup.sql`. Burahin para hindi ka malito:
`schema.sql`, `bot.sql`, `account-delivery-migration.sql`, `delivery-mode-migration.sql`
Itira ang `admin-user.sql`. Wala nang ibang buburahin.

## Mga file
| File | Para saan |
|---|---|
| index.html, style.css, app.js | Main platform |
| send.html, send.js | Personal link page |
| admin.html, admin.js | Maintenance Center |
| config.js | Ang keys mo |
| setup.sql | ISANG SQL para sa buong database |
| admin-user.sql | Gawing admin ang account mo |
| supabase/functions/support-chat/index.ts | Chatbot (optional) |
| favicon.svg, favicon.ico, favicon-32/48.png, apple-touch-icon.png, icon-192/512.png, icon-maskable-512.png, site.webmanifest | Logo at icons |
| og-image.png | Larawan kapag ni-share ang link (Facebook, Messenger) |
| robots.txt, sitemap.xml | Para sa search engines |

## PART 1. Supabase (kapag may update, gawin ito ulit)

### Step 1. I-run ulit ang setup.sql (kailangan, may bago itong laman)
SQL Editor, New query, i-paste ang LAHAT ng `setup.sql`, Run. Ligtas ito at hindi binubura ang data mo.
Kasama na rito ang PIN login at ang daily cap ng chatbot.

### Step 2. Anonymous sign-ins
Authentication, Sign In / Providers: ON ang **Allow anonymous sign-ins** at ON ang **Allow new users to sign up**.
Authentication, Rate Limits: itaas ang anonymous sign-ins kung maraming gumagamit sa iisang Wi-Fi (default 30 kada oras kada IP).
Huwag munang i-on ang CAPTCHA sa Supabase (wala pang CAPTCHA box ang app).

### Step 3. Admin account (kung hindi mo pa nagagawa)
Authentication, Users, Add user (tick Auto Confirm). Kopyahin ang UID, ilagay sa `admin-user.sql`, i-Run.

### Step 4. Chatbot (optional, pero ito ang nagpapatalino)
1. console.anthropic.com: gumawa ng API key at maglagay ng credits.
2. Supabase, Edge Functions, `support-chat`: i-paste ang BAGONG `index.ts`, Deploy. (Kung wala ka pa nito, Deploy a new function, pangalan `support-chat`.)
3. Edge Functions, Secrets, idagdag:
   - `ANTHROPIC_API_KEY` = ang key mo (required)
   - `AI_MODEL` = `claude-sonnet-5-5` (default na ito, mas matalino). Mas mura: `claude-haiku-4-5-20251001`
   - `DAILY_CAP` = `400` (ang pinakamaraming chat message kada araw para sa lahat. Bawasan para mas mababa ang gastos.)
4. Kung may error, tingnan ang Edge Functions, Logs.

## PART 2. I-upload gamit ang Termux
I-download ang `anonymous-v5.zip` sa phone (Downloads).
```
pkg update -y && pkg install git unzip -y
termux-setup-storage
cd ~
git clone https://github.com/royjunmauricio04-a11y/Anonymous-.git
cd Anonymous-
git pull
unzip -o ~/storage/downloads/anonymous-v5.zip
git rm -f --ignore-unmatch schema.sql bot.sql account-delivery-migration.sql delivery-mode-migration.sql
git add -A
git commit -m "v5: inbox fix, PIN login, new link page, logo, smarter chatbot"
git push
```
- Kung na-clone mo na dati, laktawan ang `git clone` at `cd Anonymous-` na lang.
- Sa `git push`: username = GitHub username, password = Personal Access Token.
- Maghintay ng 1 hanggang 2 minuto sa Render, tapos i-refresh (kung luma pa rin ang itsura, i-hard refresh o i-clear ang cache).

## PART 3. Logo at search
- Ang icon ay lumalabas agad sa tab ng browser, bookmarks, at kapag ni-add sa home screen.
- Kapag ni-share ang link sa Facebook o Messenger, lalabas ang `og-image.png`. Nakasulat sa HTML ang link na `https://anonymous-ztsp.onrender.com`. Kung magpalit ka ng domain, palitan ang `og:image` at `og:url` sa index.html, send.html, admin.html, at ang robots.txt at sitemap.xml.
- **Google search:** lalabas lang ang icon ng site mo sa resulta pagkatapos ma-index ng Google, na inaabot ng ilang araw o linggo. Gawin ito: search.google.com/search-console, Add property (URL prefix), i-verify, tapos Sitemaps, idagdag ang `sitemap.xml`, tapos URL Inspection, Request indexing para sa homepage. Mas mabilis kung may sarili kang domain kaysa sa onrender.com.

## PART 4. Paano subukan
1. **Bug fix:** gumawa ng username na may capital letters (hal. RoyJun) at PIN. Buksan ang link mo sa private tab, magpadala. Sa Inbox, dapat nandoon ang message. May pulang bilang sa Inbox tab bago mo ito buksan.
2. **Random number:** gumawa ng account sa dalawang browser gamit ang parehong pangalan (hal. rjay). Dapat magkaiba ang numero sa dulo (rjay_4821 at rjay_7302). Lalabas ang buong username sa asul na kahon sa Home. Isulat ito.
3. **PIN login:** sa ibang browser, Send a song, tab na Log in, ilagay ang BUONG username (may numero) at PIN. Dapat nandoon pa rin ang Inbox.
4. **Link page:** pindutin ang mga ideya, pumili ng kanta, pindutin ang play para sa preview, Send.
5. **Chatbot:** Support tab, pindutin ang isang topic. Dapat sumagot na parang kausap, may kasamang mungkahing kanta paminsan-minsan.
6. **Logo:** buksan ang site, dapat may pulang mask sa tab.

## Kung may error
| Sinasabi ng app | Gawin |
|---|---|
| Username login is not switched on yet | Step 2 |
| Create a PIN with 4 to 20 characters | Maglagay ng PIN |
| Wrong username or PIN | Ilagay ang BUONG username na may numero (hal. rjay_4821) at ang tamang PIN |
| That name is very popular right now | Subukan ang bahagyang ibang pangalan |
| Too many wrong tries | Maghintay ng 15 minuto |
| Required database functions / Tables are missing | Step 1 (i-run ulit ang setup.sql) |
| The AI helper is not switched on yet | Step 4 |
| Support Buddy is resting for today | Naabot ang DAILY_CAP. Itaas ito sa Secrets |
| Not allowed. Is your account listed as an admin? | Step 3 |

## Mga limitasyon
- Kapag walang PIN at binura ang data ng browser, hindi na mababawi ang username at Inbox.
- Hindi pa nasubukan ang `setup.sql`, ang `pg_cron` ng bot, at ang chatbot sa totoong Supabase mo. Kung may error, kopyahin ang eksaktong text.

## Admin upgrade (run once)
1. In Supabase > SQL Editor, run `fix-300.sql` if posting shows "Database error (300)". It removes the duplicate `send_message` copy. The last two result tables must show one row and no rows.
2. Run `admin-upgrade.sql` once. It adds reports, blocked words, the announcement banner, the bot pool tools, the People list and the dashboard numbers.
3. Open `/admin.html` and sign in. Until step 2 is done the admin shows a yellow "One step left" card.

Private direct messages are never shown in the admin. Messages do not store who sent them.

## Secrets (important)
Never put the Anthropic key or the Supabase service-role/secret key in any file in this repo.
Set them only as Edge Function secrets (Supabase > Edge Functions > support-chat > Secrets, or `supabase secrets set`).
`config.js` may only contain the public `anon` key.

## Short link na parang NGL (`site.com/username`)
1. Render Dashboard > ang Static Site mo > **Redirects/Rewrites** > Add Rule: Source `/*`, Destination `/send.html`, Action **Rewrite**. (Ang mga totoong file tulad ng style.css at index.html ay gumagana pa rin.)
2. Sa `config.js`, gawing `SHORT_LINKS: true`.
3. I-deploy. Ang link sa Profile ay magiging `https://anonymous-ztsp.onrender.com/dreamy`. Gumagana pa rin ang lumang `send.html?to=dreamy`.

## Card designs that everyone can see
Run these SQL files once, in this order, in Supabase > SQL Editor: `setup.sql`, `admin-upgrade.sql`, `profile-upgrade.sql`, `safety-upgrade.sql`, `card-share-upgrade.sql`.
`card-share-upgrade.sql` stores each design once and links posts by a small id, so Browse stays fast and every account sees the sender's design (also inside the opened message).
If a design is not visible to other accounts, run `check-card.sql`: it prints OK or MISSING for each requirement.
