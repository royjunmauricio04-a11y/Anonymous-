const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'style.css'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');

test('first-run tutorial popup and its automatic trigger have been removed', () => {
  assert.doesNotMatch(html, /tourOverlay|tourTitle|QUICK START|Skip tour/);
  assert.doesNotMatch(app, /TOUR_STEPS|anon-tour-v1|maybeStartTour|openTour|closeTour|renderTour|tourSkip/);
  assert.doesNotMatch(css, /tour-overlay|tour-card|tour-focus|tour-progress|tour-open/);
});

test('tutorial removal and mobile navigation refresh invalidate the cached app shell', () => {
  assert.match(sw, /anon-shell-v20-36/);
});
