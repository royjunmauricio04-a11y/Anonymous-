const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'style.css'), 'utf8');

test('song picker presents a 30-second waveform with an editable range', () => {
  assert.match(app, /fixed-preview/);
  assert.match(app, /Choose the part they will hear/);
  assert.match(app, /Drag either handle/);
  assert.match(app, /id="segment-playhead"|class="segment-playhead"/);
  assert.match(app, /aria-label="Preview start time"/);
  assert.match(app, /aria-label="Preview end time"/);
  assert.match(css, /\.fixed-preview \.segment-range\{display:block\}/);
  assert.match(css, /\.fixed-preview \.segment-selected\{inset:0/);
  assert.match(app, /liveSeekSegment/);
  assert.match(app, /au\.play\(\)\.catch/);
  assert.match(app, /if \(pick && pb && pb\.classList\.contains\('play-pick'\)\) paintSegmentUI\(\);/);
});
