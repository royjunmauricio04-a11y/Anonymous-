# Anonymous platform polish plan

## Requirements
- Gawing kapareho ng main platform ang song picker sa personal link/send page.
- Ayusin ang link-page send failure para hindi generic ang error at ma-handle ang current Supabase RPC safely.
- Ayusin ang main-page navigation buttons para mas malinaw, mobile-friendly, at consistent ang hierarchy.
- Ilapit sa main page ang Love Letter/animated features na available na sa platform.
- Gamitin ang existing Supabase schema/RPCs; huwag magpatakbo ng destructive SQL nang walang confirmed schema need.

## Implementation
- Reuse the main `app.js` picker interaction model in `send.js`: recommendation list, search results, "Use typed song" fallback, outside-tap dismissal, album artwork, preview play button, and removable picked card.
- Keep direct-link media and message behavior unchanged; improve `send_message` error parsing and add a guarded compatibility retry only for RPC-shape errors.
- Polish main home CTA grouping and bottom navigation active state without changing route semantics or accessibility behavior.
- Add a compact Love Letter feature card/action on the main home/profile surfaces using the already-existing `love-create.html` route and RPC-backed feature set.
- Bump the service-worker cache version so mobile clients receive the changed static assets.

## Project structure
- `index.html`: main page markup and feature entry points.
- `send.html` / `send.js`: personal link form and anonymous send behavior.
- `style.css`: shared/main/link-page visual system and responsive states.
- `love-create.html`: existing Love Letter creator route.
- `app.js`: main navigation, composer, profile, and feature initialization.
- `sw.js`: static cache versioning.
- `sql/`: existing Supabase migrations; no new migration planned unless validation proves one is needed.

## Design
Candidate styles: editorial scrapbook (0.08), soft glass gradient (0.06), quiet music-room utility (0.07). Chosen: soft glass gradient.

- **Design Movement:** mobile-first glassmorphism with warm editorial music-app cues.
- **Core Principles:** clear hierarchy, shared interaction patterns, forgiving touch targets, readable contrast.
- **Color Philosophy:** retain the existing coral/red brand gradient while using translucent surfaces to make photo-backed link pages legible.
- **Layout Paradigm:** vertical story flow with a floating bottom navigation rail and compact action clusters.
- **Signature Elements:** rounded song cards, circular preview controls, gradient primary actions.
- **Interaction Philosophy:** recommendations appear on focus, typed songs remain usable, selected songs are always visible and removable.
- **Animation:** restrained press/selection feedback; respect reduced motion.
- **Typography System:** existing Plus Jakarta Sans for UI with Caveat for expressive prompts/headlines.
- **Brand Essence:** anonymous song messages for people who want to say what they cannot say directly; intimate, playful, safe.
- **Brand Voice:** short, warm, direct. Example: “Pick the song that says it better.” / “Your identity stays hidden.”
- **Wordmark & Logo:** preserve existing Anonymous mask mark.
- **Signature Brand Color:** coral red `#E5334B`.
