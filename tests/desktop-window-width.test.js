const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');
const css = fs.readFileSync(path.join(root, 'style.css'), 'utf8');
const desktopStart = css.lastIndexOf('/* Desktop window layout:');
const desktop = css.slice(desktopStart);

test('desktop window expands the app shell and navigation while preserving mobile defaults', () => {
  assert.ok(desktopStart >= 0, 'desktop width rules are present');
  assert.match(css, /main\{max-width:480px;margin:0 auto;padding:0 18px 56px\}/, 'mobile main width remains unchanged');
  assert.match(desktop, /@media \(min-width:900px\)\{/);
  assert.match(desktop, /body:not\(\.lp\) main\{max-width:1180px/);
  assert.match(desktop, /body:not\(\.lp\) \.tabs\{width:min\(820px,calc\(100% - 64px\)\)/);
  assert.match(desktop, /body:not\(\.lp\) #submit\{max-width:820px/);
  assert.match(desktop, /grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/, 'wide feeds use two columns instead of stretching cards');
  assert.match(desktop, /@media \(min-width:1440px\)/, 'ultrawide shell remains bounded');
});

test('mobile navigation keeps five existing routes in a touch-friendly, theme-aware dock', () => {
  const mobileStart = css.lastIndexOf('/* Mobile navigation refinement:');
  const mobile = css.slice(mobileStart);
  assert.ok(mobileStart > desktopStart, 'mobile navigation refinement follows the desktop rules');
  assert.match(mobile, /@media \(max-width:899px\)\{/);
  assert.match(mobile, /body:not\(\.lp\) \.tabs button\{[\s\S]*?height:60px/);
  assert.match(mobile, /button\[aria-selected="true"\][\s\S]*?color:var\(--bg\);[\s\S]*?background:var\(--text\)/);
  assert.match(mobile, /button\[data-t="submit"\]:not\(\[aria-selected="true"\]\)/);
  assert.match(mobile, /@media \(max-width:359px\)/, 'small phones get a compact dock');
  assert.doesNotMatch(mobile, /#[\da-f]{3,8}\b/i, 'mobile navigation uses theme tokens, not one-off colors');
});
