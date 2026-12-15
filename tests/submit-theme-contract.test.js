const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'style.css'), 'utf8');

test('Submit redesign keeps all existing composer hooks and adds accessible guidance', () => {
  for (const id of ['submit', 'submitIntro', 'submitTitle', 'directHead', 'to', 'promptChips', 'text', 'q', 'advancedOptions', 'postPhotoFile', 'subPv', 'send', 'sentActions']) {
    assert.ok(html.includes(`id="${id}"`), `Submit hook ${id} is missing`);
  }
  assert.match(html, /class="submit-steps" aria-label="How to send a message"/);
  assert.match(html, /class="box submit-form-card"/);
  assert.match(css, /#submit #directHead:not\(\[hidden\]\)\+\.submit-intro\{display:none\}/);
});

test('manual and system dark modes use the same neutral charcoal tokens', () => {
  const explicit = Array.from(css.matchAll(/:root\[data-theme="dark"\]\{([^}]+)\}/g)).pop();
  const system = Array.from(css.matchAll(/@media \(prefers-color-scheme:dark\)\{:root:not\(\[data-theme="light"\]\)\{([^}]+)\}\}/g)).pop();
  assert.ok(explicit, 'explicit dark theme tokens are missing');
  assert.ok(system, 'system dark theme tokens are missing');
  for (const token of ['--bg:#0B0B0D', '--surface:#151518', '--border:#38383F', '--text:#F4F4F5', '--muted:#A1A1AA', '--dcard:#101013']) {
    assert.ok(explicit[1].includes(token), `explicit dark theme lacks ${token}`);
    assert.ok(system[1].includes(token), `system dark theme lacks ${token}`);
  }
  assert.doesNotMatch(explicit[1] + system[1], /#1D1813|#26201A|#B0A48F|#F3EDE0|#0F0C09/i);
});

test('Submit component colors come from shared theme variables, not one-off hex values', () => {
  const submitStart = css.indexOf('/* Submit composer:');
  const desktopStart = css.indexOf('/* Desktop window layout:', submitStart);
  const submitStyles = css.slice(submitStart, desktopStart);
  assert.ok(submitStyles.length > 0, 'scoped Submit styles are missing');
  assert.doesNotMatch(submitStyles, /#[\da-f]{3,8}\b/i);
  assert.match(submitStyles, /#submit \.submit-form-card[^}]*var\(--surface\)/);
  assert.match(submitStyles, /#submit \.privacy-note::before[^}]*var\(--accent\)/);
});
