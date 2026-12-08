const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const root = path.join(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'style.css'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');

test('Browse cards show the exact local posting date, time and year with a semantic timestamp', () => {
  const helper = app.match(/function postTimeMarkup\(m\) \{[\s\S]*?\n  \}/);
  assert.ok(helper, 'timestamp formatter exists');
  assert.match(app, /postTimeMarkup\(m\)/, 'Browse card uses the exact timestamp formatter');
  const formatter = vm.runInNewContext(`${helper[0]}; postTimeMarkup`, { esc: (value) => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]) });
  const html = formatter({ t: Date.parse('2026-10-18T09:23:00.000Z'), ts: '2026-10-18T09:23:00.000Z' });
  assert.match(html, /^<time class="when" datetime="2026-10-18T09:23:00\.000Z">/);
  assert.match(html, /2026/);
  const expected = new Date('2026-10-18T09:23:00.000Z').toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  assert.ok(html.includes(expected), `expected exact local date and time ${expected}`);
  assert.equal(formatter({ t: 0, ex: true }), '');
});

test('header places Views on the left, Anonymous in the center, and Settings on the right; theme controls remain in Settings', () => {
  const header = index.slice(index.indexOf('<div class="topbar">'), index.indexOf('<nav class="tabs"'));
  assert.ok(header.indexOf('id="viewsTop"') < header.indexOf('id="homeLink"'));
  assert.ok(header.indexOf('id="homeLink"') < header.indexOf('id="settingsTop"'));
  assert.doesNotMatch(header, /id="themeToggle"/);
  assert.match(index, /id="settings"[\s\S]*?id="stTheme"[\s\S]*?data-th="light"[\s\S]*?data-th="dark"/);
  assert.match(app, /if \(\$\('settingsTop'\)\) \$\('settingsTop'\)\.onclick = function \(\) \{ tab\('settings'\); \}/);
  assert.match(css, /#viewsTop\{grid-column:1/);
  assert.match(css, /#homeLink\{grid-column:2/);
  assert.match(css, /#settingsTop\{grid-column:3/);
  assert.match(css, /@media\(max-width:420px\)\{\.thead\{flex-wrap:wrap\}\.thead \.when\{flex-basis:100%/);
});

test('mobile shell cache is bumped for the Browse timestamp and header UI change', () => {
  assert.match(sw, /anon-shell-v20-26/);
});
