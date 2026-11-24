const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const creator = fs.readFileSync(path.join(__dirname, '..', 'love-create.html'), 'utf8');
const runtime = fs.readFileSync(path.join(__dirname, '..', 'love-studio-runtime.js'), 'utf8');
const recipient = fs.readFileSync(path.join(__dirname, '..', 'love.html'), 'utf8');
const renderer = fs.readFileSync(path.join(__dirname, '..', 'love-recipient-document.js'), 'utf8');
const sql = fs.readFileSync(path.join(__dirname, '..', 'sql', 'love-studio-v3.sql'), 'utf8');

test('Phase 3 creator has multi-page navigation and legacy-safe page controls', () => {
  for (const id of ['pageTabs', 'pageActions', 'deletePage', 'pageName', 'pageDuration', 'pageTransition']) assert.match(creator, new RegExp(`id="${id}"`));
  for (const action of ['add', 'duplicate', 'left', 'right', 'delete', 'play', 'stop']) assert.match(creator, new RegExp(`data-page-action="${action}"`));
  assert.match(runtime, /version: 3/);
  assert.match(runtime, /pages\.push/);
  assert.match(runtime, /switchPage/);
});

test('Phase 5 timeline supports transitions, audio controls, and quality modes', () => {
  for (const id of ['audioUrl', 'audioTitle', 'audioVolume', 'audioPlay', 'qualityMode']) assert.match(creator, new RegExp(`id="${id}"`));
  assert.match(runtime, /playAudio/);
  assert.match(runtime, /https:/);
  assert.match(runtime, /quality/);
  assert.match(creator, /data-transition=fade/);
});

test('Phase 6 recipient renders optional documents and preserves scalar fallback', () => {
  assert.match(recipient, /id="recipientDocument"/);
  assert.match(recipient, /LoveRecipientDocument\.render\(d\.document\)/);
  assert.match(renderer, /recipient-page-tabs/);
  assert.match(renderer, /prefers-reduced-motion/);
  assert.match(renderer, /recipient-object/);
  assert.match(renderer, /shapeStyle/);
  assert.match(renderer, /data-shape-style|shapeStyle/);
  assert.match(renderer, /audio/);
});

test('Document persistence migration is additive and blocks document leakage while quiz-locked', () => {
  assert.match(sql, /ADD COLUMN IF NOT EXISTS document JSONB/);
  assert.match(sql, /create_love_site_with_document/);
  assert.match(sql, /update_love_site_with_document/);
  assert.match(sql, /'document',s\.document/);
  const lockedPart = sql.slice(sql.indexOf("'locked',true"), sql.indexOf("'locked',true") + 240);
  assert.doesNotMatch(lockedPart, /document/);
  assert.match(creator, /apiWithDocument/);
  assert.match(creator, /create_love_site_with_document/);
});
