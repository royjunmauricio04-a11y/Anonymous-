# Developer Implementation Prompt: Anonymous Love Letter Studio — Editable Template System

You are a senior frontend engineer working inside the existing repository `/home/ubuntu/Anonymous-`. Implement this with normal frontend code only.

## Budget constraint

Do not add AI features, AI APIs, paid services, new external APIs, or new infrastructure. Do not call OpenAI or any image, text, music, or design-generation service. Use the existing HTML, CSS, JavaScript, Supabase RPCs, local storage, and already available browser APIs only. The result must work without per-request AI cost.

## Objective

Upgrade the Love Letter Studio into a Canva/CapCut-style editor where the **entire page layout can be switched**, while every content element remains editable. Do not treat the decorative circle/frame as the main feature. The main feature is a **whole-page template/layout switcher**.

## Product behavior

Users should be able to:

1. Choose a complete page template:
   - Romantic
   - Minimal
   - Scrapbook
   - Polaroid
   - Journal
   - Cinematic

2. Apply a template to the current page without losing user content:
   - title
   - recipient name
   - message
   - sender/signature
   - photos
   - stickers
   - songs
   - page duration
   - animation settings

3. Tap any visible object on the canvas and edit it:
   - text content
   - color
   - image URL/replacement
   - opacity
   - position
   - size
   - rotation
   - visibility
   - lock/unlock

4. Add, duplicate, delete, reorder, and edit multiple pages.

5. Preview the exact recipient result before publishing.

## Implementation rules

- Inspect the existing code before editing. Do not rewrite unrelated files.
- Preserve all existing Phase 1–6 behavior, Supabase RPC compatibility, legacy scalar recipient fallback, local drafts, quiz/expiry/privacy behavior, songs, pages, animations, and document persistence.
- Reuse the existing DOM canvas and document model where possible.
- Implement templates as data/config objects, not duplicated HTML pages.
- Each template should define layout metadata and object presets. Applying a template should remap layout objects while preserving content by semantic role (`title`, `recipient`, `message`, `signature`, `meta`, `image`, `sticker`).
- Keep the current document version compatible. If a schema change is unavoidable, make it additive and backward compatible.
- Do not add a new database migration unless absolutely necessary.
- Keep security rules: accept only HTTPS media URLs, escape recipient-rendered text, and do not expose quiz answers.
- Keep the mobile-first editor usable at 320px width.
- The optional decorative frame may remain an addable object, but it must not be the default or the primary implementation.

## Recommended UI

Add a `Templates` or `Layouts` control to the Design sheet. Show compact preview chips/cards. Selecting a template should immediately update the current canvas and preserve content. Include an Undo action for template changes.

Template data should be similar to:

```js
{
  id: 'scrapbook',
  name: 'Scrapbook',
  background: '#fff7f0',
  objects: [
    { role: 'title', type: 'text', x: 50, y: 14, w: 80, h: 10, ... },
    { role: 'recipient', type: 'text', x: 50, y: 28, w: 80, h: 10, ... },
    { role: 'message', type: 'text', x: 50, y: 52, w: 82, h: 32, ... },
    { role: 'signature', type: 'text', x: 50, y: 80, w: 78, h: 10, ... }
  ]
}
```

Use stable semantic roles or IDs. Do not overwrite user-entered text when applying a template.

## Likely files

Start with these files and only touch others when required:

- `love-create.html`
- `love-studio-canvas.js`
- `love-studio-runtime.js`
- `love-recipient-document.js`
- relevant tests under `tests/`

## Acceptance criteria

- The Design sheet contains a working template/layout picker.
- Switching templates changes the whole page composition, not just the background or one frame.
- Existing text and media content survive template switching.
- Every template object remains selectable and editable.
- Saved documents reload with the selected layout intact.
- Recipient rendering matches the creator preview.
- Existing Phase 1–6 tests still pass.
- Add focused contract tests for template definitions, template switching, content preservation, and recipient compatibility.
- Run:
  - `node --check love-studio-canvas.js`
  - `node --check love-studio-runtime.js`
  - `node --check love-recipient-document.js`
  - `node --test tests/*.test.js`
  - `git diff --check`

## Token-saving execution instructions

- Do not print entire large files. Read only relevant ranges and search with `grep` first.
- Make one implementation plan, then execute it without repeating the explanation.
- Prefer small targeted patches over full-file rewrites.
- Do not re-read files that were just written unless validation requires it.
- Do not inspect unrelated pages, SQL, or assets unless a test or dependency requires it.
- Use existing tests and APIs; do not invent a new framework or dependency.
- Report only: changed files, key behavior, test result, and any blocker.

Start by inspecting the existing canvas object model, template/design controls, runtime page state, and recipient renderer. Then implement the smallest complete version of the template switcher and validate it.
