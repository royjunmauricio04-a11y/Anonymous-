const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'style.css'), 'utf8');

test('song picker presents a fixed 30-second waveform preview', () => {
  assert.match(app, /fixed-preview/);
  assert.match(app, /30-second preview/);
  assert.match(app, /id="segment-playhead"|class="segment-playhead"/);
  assert.match(app, /value="0" tabindex="-1" aria-hidden="true"/);
  assert.match(app, /value="30" tabindex="-1" aria-hidden="true"/);
  assert.match(css, /\.fixed-preview \.segment-range\{display:none\}/);
  assert.match(css, /\.fixed-preview \.segment-selected\{inset:0/);
});
