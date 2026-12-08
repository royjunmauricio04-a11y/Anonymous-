# Anonymous app upgrade roadmap

## Product direction

Anonymous should feel like a private music message, not a generic posting form. The recipient should understand the song, play it immediately, open the note without confusion, and know what to do next.

The screenshot points to the strongest direction: a focused recipient page with a large song card, clear 30-second preview, readable message area, and one obvious reply action.

## Phase 1 — Recipient experience redesign

This is the highest-value upgrade because every shared personal link and every opened Inbox message passes through this flow.

### New flow

1. Open the recipient link.
2. Show the recipient name and a short context line.
3. Show a polished song card with artwork, title, artist, and `30s preview`.
4. Use one large play button with a visible playing state and progress ring or bar.
5. Show the message in a readable card below the song.
6. If the message has an open animation, show a clear `Tap to open` instruction.
7. Place `Reply with a song` directly after the message.
8. Keep `Share as image` secondary so it does not compete with Reply.

### Changes to make

- Redesign `#detail` to match the visual hierarchy in the reference screenshot.
- Improve artwork loading and fallback states.
- Add a clear play progress state for the 30-second preview.
- Make the message card readable on small screens and long messages.
- Add a sticky or clearly visible bottom action area for Reply and Share.
- Keep original user-post language unchanged.
- Keep private messages private. Do not add public metadata to private deliveries.

### Acceptance criteria

- A first-time visitor knows what to tap within three seconds.
- The song card does not require horizontal scrolling.
- Play, pause, and replay states are obvious.
- The message is readable without being hidden below excessive decoration.
- Reply starts a song reply without losing the original message context.
- Share never exposes the sender identity or private Inbox details.

## Phase 2 — Composer flow cleanup

The composer currently has many optional controls. Keep the first path short and move advanced options behind an expandable area.

- Step 1: recipient or nickname.
- Step 2: message.
- Step 3: choose a song.
- Step 4: preview and send.
- Move card style, photo, and optional From name into `Customize post`.
- Keep the fixed 30-second preview visible after a song is selected.
- Update the onboarding copy because it still says users can drag two handles, while the picker is now fixed to 30 seconds.
- Save drafts locally and show a recovery prompt after an interrupted send.
- Keep public Browse and private personal-link sending visibly different.

## Phase 3 — Inbox and Browse clarity

### Inbox

- Add unread styling and a clear `New` badge.
- Show the song card before the message preview.
- Add filters for unread, replied, and all.
- Add a safe archive action. Do not add destructive delete unless recovery is implemented.

### Browse

- Keep posts hidden until nickname search, as requested.
- Improve empty states and search guidance.
- Make public/private labels clearer before a user sends.
- Add a lightweight report and block path directly from the opened post.

## Phase 4 — Language and accessibility

Translate the interface only. Never automatically rewrite the user's post, reply, nickname, song title, or artist.

- Detect browser language on first visit.
- Add a manual Language setting.
- Start with English and Filipino, then add Spanish, Portuguese, Japanese, Korean, and Simplified Chinese.
- Store the selected language locally.
- Translate onboarding, navigation, buttons, validation, errors, support, and accessibility labels.
- Keep the original post text visible exactly as written.
- Add an optional future `Translate` action without changing the original text.

## Phase 5 — Trust, safety, and reliability

- Add a visible privacy explanation before sending.
- Add rate-limit and abuse feedback that explains what happened without exposing security rules.
- Keep private Inbox access server-authorized through Supabase RLS.
- Add safer image validation and clear public-photo warnings.
- Add offline draft recovery and better retry behavior for weak mobile connections.
- Add basic event logging for failed sends, failed previews, and broken links without logging message content.

## Phase 6 — Admin and growth tools

Only add these after the recipient and composer flows are stable.

- Admin dashboard for delivery failures, reports, blocked users, and preview errors.
- Feature flags for experiments instead of hard-coding UI switches.
- Share-card templates that preserve privacy.
- Optional install prompt and notification education after the user has a profile.
- Product metrics based on anonymous events, not message text.

## Immediate fixes before Phase 1

1. Update the onboarding step that still says `drag the two handles`; the current picker is fixed to 30 seconds.
2. Confirm that all recipient page actions use the current 30-second playback behavior.
3. Test long messages, missing artwork, unavailable preview URLs, private links, and Android back navigation.
4. Keep Love Letter Creator separate and beta-only for `Dreamy`.

## Recommended implementation order

Start with Phase 1. It improves the most visible screen and uses the existing detail view, reply flow, share flow, artwork, and playback code. Then implement Phase 2 so new messages are easier to create. Phase 3 should follow after those two flows are stable.
