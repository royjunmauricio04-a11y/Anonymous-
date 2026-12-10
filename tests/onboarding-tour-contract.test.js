const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'style.css'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');

test('onboarding dialog is accessible and has all navigation controls', () => {
  assert.match(html, /id="tourOverlay"[^>]*hidden/);
  assert.match(html, /role="dialog"/);
  assert.match(html, /aria-modal="true"/);
  assert.match(html, /aria-labelledby="tourTitle"/);
  assert.match(html, /aria-describedby="tourBody"/);
  assert.match(html, /role="progressbar"[^>]*aria-valuemin="1"[^>]*aria-valuemax="6"/);
  assert.match(html, /QUICK START/);
  assert.match(html, /Skip tour/);
  for (const id of ['tourTitle', 'tourBody', 'tourStep', 'tourProgress', 'tourSkip', 'tourBack', 'tourNext']) assert.match(html, new RegExp(`id="${id}"`));
});

test('tour teaches six steps and persists completion for new users only', () => {
  assert.match(app, /var TOUR_STEPS = \[/);
  assert.equal((app.match(/\{ icon:/g) || []).filter(Boolean).length >= 6, true);
  assert.match(app, /anon-tour-v1/);
  assert.match(app, /localStorage\.setItem\(TOUR_KEY, 'done'\)/);
  assert.match(app, /if \(tourSeen\(\)/);
  assert.match(app, /maybeStartTour\(\)/);
  assert.match(app, /open Profile and tap “Claim your link\.”[\s\S]*Inbox appears in navigation after you claim it/);
  assert.match(app, /target: '#home #inboxHomeTile'/);
});

test('tour supports next, back, skip, finish, escape, focus cleanup, and responsive styling', () => {
  assert.match(app, /tourIndex\+\+|tourIndex\+\+;/);
  assert.match(app, /tourIndex--/);
  assert.match(app, /closeTour\(true\)/);
  assert.match(app, /e\.key === 'Escape'/);
  assert.match(app, /tour-focus/);
  assert.match(app, /tourReturnFocus = document\.activeElement/);
  assert.match(app, /e\.key !== 'Tab'/);
  assert.match(app, /aria-valuenow/);
  assert.match(app, /private Inbox goes|private Inbox/i);
  assert.match(css, /\.tour-overlay/);
  assert.match(css, /\.tour-card/);
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)/);
  assert.match(css, /@media \(max-width:380px\)/);
  assert.match(sw, /anon-shell-v20-32/);
});
