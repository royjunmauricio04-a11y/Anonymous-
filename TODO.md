# TODO

## Personal link song picker matches main platform
- [ ] On the `/Dreamy` send page, the song picker uses the same recommendations/search layout and interaction style as the main composer.
- [ ] The picker supports recommendations on focus, iTunes search results, a safe typed-song fallback, album artwork, 30-second preview playback, remove, and outside-tap dismissal.

## Anonymous send reliability
- [ ] A failed send no longer collapses every server response into only `Could not send right now (error 400)`; known Supabase errors are explained in the UI.
- [ ] The request remains compatible with the current `send_message` RPC and does not silently drop attachments or style data.

## Main page navigation and feature access
- [ ] Main navigation buttons remain accessible and route-compatible while receiving clearer mobile visual hierarchy.
- [ ] Love Letter and other existing platform features are surfaced from the main page without duplicating their backend logic.

## Validation and delivery
- [ ] Existing automated tests and JavaScript syntax checks pass.
- [ ] The changed static assets are cache-busted for mobile/service-worker clients.
- [ ] The completed change is committed and pushed to `origin/main`.
