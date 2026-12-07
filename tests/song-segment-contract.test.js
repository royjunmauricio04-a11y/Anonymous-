const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'style.css'), 'utf8');
const migration = fs.readFileSync(path.join(root, 'sql', 'song-segment-upgrade.sql'), 'utf8');

test('main composer exposes a bounded dual-handle song segment selector', () => {
  assert.match(html, /id="picked"/);
  assert.match(app, /id="pickStart"/);
  assert.match(app, /id="pickEnd"/);
  assert.match(app, /normalizePickSegment/);
  assert.match(app, /selectedSegmentForMessage/);
  assert.match(css, /\.segment-wave/);
  assert.match(css, /\.segment-range::-webkit-slider-thumb/);
});

test('song offsets are included in send and reply payloads', () => {
  assert.match(app, /p_song_start: selectedSegmentForMessage\(\)\.start/);
  assert.match(app, /p_song_end: selectedSegmentForMessage\(\)\.end/);
  assert.match(app, /songStart: selectedSegmentForMessage\(\)\.start/);
  assert.match(app, /songEnd: selectedSegmentForMessage\(\)\.end/);
  assert.match(app, /payload\.p_song_start = m\.songStart/);
  assert.match(app, /payload\.p_song_end = m\.songEnd/);
});

test('recipient playback carries offsets and stops at the selected end', () => {
  assert.match(app, /data-start=/);
  assert.match(app, /data-end=/);
  assert.match(app, /au\.ontimeupdate/);
  assert.match(app, /au\.currentTime = au\._segmentEnd/);
  assert.match(app, /playAudioSegment\(u, b\.dataset\.start, b\.dataset\.end/);
});

test('migration adds bounded offsets and exact RPC overloads without removing legacy RPCs', () => {
  assert.match(migration, /add column if not exists song_start numeric/i);
  assert.match(migration, /add column if not exists song_end numeric/i);
  assert.match(migration, /messages_song_segment_bounds/i);
  assert.match(migration, /song_start >= 0/i);
  assert.match(migration, /song_end <= 300/i);
  assert.match(migration, /song_end > song_start/i);
  assert.match(migration, /p_song_start numeric/i);
  assert.match(migration, /p_song_end numeric/i);
  assert.match(migration, /invalid_song_segment/i);
  assert.match(migration, /grant execute on function public\.send_message/i);
  assert.match(migration, /grant execute on function public\.send_reply/i);
});
