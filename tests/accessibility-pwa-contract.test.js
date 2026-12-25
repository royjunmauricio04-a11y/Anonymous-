const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'style.css'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');

function luminance(hex) {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrast(foreground, background) {
  const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

test('message cards support Enter and Space without hijacking nested controls', () => {
  assert.match(app, /e\.key !== 'Enter' && e\.key !== ' '/);
  assert.match(app, /button,a,input,textarea,select,\[contenteditable="true"\]/);
  assert.match(app, /\.card\[role="button"\]\[data-id\]/);
});

test('main navigation tabs have programmatic panels and arrow-key support', () => {
  assert.match(app, /setAttribute\('aria-controls', b\.dataset\.t\)/);
  assert.match(app, /panel\.setAttribute\('role', 'tabpanel'\)/);
  assert.match(app, /panel\.setAttribute\('aria-labelledby', b\.id\)/);
  assert.match(app, /e\.key === 'ArrowRight'/);
  assert.match(app, /e\.key === 'ArrowLeft'/);
  assert.match(app, /e\.key === 'Home'/);
  assert.match(app, /e\.key === 'End'/);
  assert.match(app, /if \(!hasActiveTab && \$\('tabs'\)\.firstElementChild\)/, 'Home must retain a keyboard-reachable nav entry point');
});

test('Support Buddy has modal semantics, Escape close, focus trap, and focus restoration', () => {
  assert.match(html, /role="dialog" aria-modal="true" aria-labelledby="supportTitle"/);
  assert.match(app, /if \(e\.key === 'Escape'\).*closeSupport\(\)/);
  assert.match(app, /if \(!this\.contains\(document\.activeElement\)/);
  assert.match(app, /returnFocus\.focus\(\)/);
});

test('muted text meets WCAG AA for the default light surfaces and policy pages', () => {
  assert.match(css, /--muted:#6A5F50/);
  assert.ok(contrast('#6A5F50', '#F7F3EA') >= 4.5);
  assert.ok(contrast('#6A5F50', '#FFFCF4') >= 4.5);
  assert.ok(contrast('#6A5F50', '#FFF7F8') >= 4.5);
  for (const page of ['privacy.html', 'terms.html', 'community-guidelines.html']) {
    const source = fs.readFileSync(path.join(root, page), 'utf8');
    assert.match(source, /color:#C91F3A/);
    assert.match(source, /color:#6A5F50/);
    assert.ok(contrast('#C91F3A', '#FFF7F8') >= 4.5);
  }
});

test('reduced-motion disables custom card and sealed-letter movement', () => {
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  for (const selector of [
    '.card.anim-heart::before',
    '.card.anim-confetti::before',
    '.card.anim-sparkle::before',
    '.card.anim-typewriter .text',
    '.lwrap.open .lbody',
  ]) assert.ok(css.includes(selector), `missing reduced-motion coverage for ${selector}`);
  assert.match(css, /clip-path: none !important/);
});

test('offline /install maps to install.html and service-worker cleanup is app-scoped', () => {
  assert.match(sw, /anon-shell-v20-41/);
  assert.match(sw, /love-studio-templates\.js/);
  assert.match(sw, /k\.indexOf\('anon-shell-'\) === 0 && k !== CACHE/);
  assert.ok(sw.includes(String.raw`/^\/install\/?$/`));
  assert.match(sw, /caches\.match\('\.\/install\.html'\)/);
});
