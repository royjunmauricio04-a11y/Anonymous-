const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '..', 'love-create.html'), 'utf8');
const reader = fs.readFileSync(path.join(__dirname, '..', 'love.html'), 'utf8');
const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
const index = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('Love Letter Creator sends every required create_love_site RPC argument', () => {
  const payloadMatch = html.match(/var base=\{([^;]+)\};/);
  assert.ok(payloadMatch, 'create payload object should exist');

  const payload = payloadMatch[1];
  const requiredArguments = [
    'p_title',
    'p_recipient',
    'p_message',
    'p_theme',
    'p_quiz_question',
    'p_quiz_answer',
    'p_days',
    'p_song_title',
    'p_song_artist',
    'p_song_url',
    'p_sender_name',
    'p_animation',
  ];

  for (const argument of requiredArguments) {
    assert.match(payload, new RegExp(`\\b${argument}\\s*:`), `missing RPC argument ${argument}`);
  }

  assert.match(payload, /\bp_days\s*:\s*days\b/, 'expiry selection must be passed as p_days');
  assert.match(html, /api\('create_love_site',\s*base\)/, 'create RPC must receive the validated payload');
});

test('Love Letter custom title flows through create, edit, preview, and recipient view', () => {
  assert.match(html, /id="fTitle" maxlength="80"/);
  assert.match(html, /p_title:\$\('fTitle'\)\.value\.trim\(\)\|\|'A letter for you'/);
  assert.match(html, /\$\('fTitle'\)\.value=s\.title\|\|''/);
  assert.match(html, /id="pvTitle"/);
  assert.match(reader, /\$\('lTitle'\)\.textContent=d\.title\|\|'A letter for you'/);
});

test('Love Letter setup has accessible progress and visible errors before moving forward', () => {
  assert.match(html, /id="dots" role="progressbar"[^>]*aria-valuenow="1"/);
  assert.match(html, /id="stepCaption" role="status" aria-live="polite"/);
  assert.match(html, /id="msg" role="status" aria-live="polite"/);
  assert.match(html, /if\(n>current&&!\$\('fMsg'\)\.value\.trim\(\)\)/);
  assert.match(html, /if\(!msg\)\{go\(1\);showMsg\('Isulat muna ang message bago mag-publish\.'\);return;\}/);
  assert.match(html, /if\(!editingHasQuiz&& \(\!\!quizQuestion !== !!quizAnswer\)\)\{go\(4\);showMsg\(/);
  assert.match(html, /maxlength="40" placeholder="Sarah, Mahal, Bhe/);
});

test('Love Letter Creator stays hidden until discovered through Browse search', () => {
  assert.match(index, /class="home-tile home-tile-love" href="love-create\.html" hidden/);
  assert.match(index, /id="loveCreatorSection" hidden/);
  assert.match(app, /function isLoveLetterSearch\(q\)/);
  assert.match(app, /function loveLetterDiscoveryHtml\(\)/);
  assert.match(app, /isLoveLetterSearch\(feedQ\).*loveLetterDiscoveryHtml\(\)/);
});

test('Love Letter recipient supports keyboard opening and a bounded reduced-motion typewriter', () => {
  assert.match(reader, /e\.key==='Enter'\|\|e\.key===' '/);
  assert.match(reader, /Math\.ceil\(txt\.length\/140\)/);
  assert.match(reader, /prefers-reduced-motion: reduce/);
});

test('Love Letter edits send the complete required update_love_site payload', () => {
  assert.match(
    html,
    /var eb=Object\.assign\(\{\},base,\{p_id:editing,p_is_active:editingActive\}\)/,
    'edit payload must include p_id and required p_is_active'
  );
  assert.match(html, /api\('update_love_site',eb\)/, 'edit RPC must receive the complete payload');
  assert.match(html, /if\(!eb\.p_quiz_question\)eb\.p_quiz_question=null;/, 'blank question must not overwrite an existing value');
  assert.match(html, /if\(!eb\.p_quiz_answer\)eb\.p_quiz_answer=null;/, 'blank answer must preserve the existing quiz answer');
});

test('Love Letter edits preserve expiry unless the user chooses a new preset', () => {
  assert.match(html, /id="keepDays" value="keep" hidden/, 'create mode must hide the edit-only keep-expiry option');
  assert.match(html, /\$\('fDays'\)\.value='keep'/, 'edit mode must default to keeping current expiry');
  assert.match(html, /days=daysValue==='keep'\?null:/, 'keep-expiry must map to SQL NULL so the update RPC preserves expires_at');
});

test('Love Letter pause/resume supplies every required update RPC argument', () => {
  const toggleCall = html.match(/api\('update_love_site',\{p_id:s\.id,([^}]*)\}\)/);
  assert.ok(toggleCall, 'pause/resume update call should exist');

  const payload = toggleCall[1];
  for (const field of [
    'p_title:null',
    'p_recipient:null',
    'p_message:null',
    'p_theme:null',
    'p_quiz_question:null',
    'p_quiz_answer:null',
    'p_days:null',
    'p_is_active:!s.is_active',
    'p_song_title:null',
    'p_song_artist:null',
    'p_song_url:null',
    'p_sender_name:null',
    'p_animation:null',
  ]) {
    assert.ok(payload.includes(field), `pause/resume payload is missing ${field}`);
  }
});

test('Love Letter studio keeps one live canvas and navigable existing tools', () => {
  assert.match(html, /class="studio-workspace"/);
  assert.match(html, /id="preview"/);
  assert.match(html, /id="previewBtn"/);
  assert.match(html, /data-step-nav="1"[^>]*aria-current="step"/);
  for (const step of [1, 2, 3, 4, 5]) assert.match(html, new RegExp(`data-step-nav="${step}"`));
  assert.match(html, /document\.querySelectorAll\('\[data-step-nav\]'\)/);
});

test('Love Letter local drafts are account-scoped, expire, and never store quiz answers', () => {
  assert.match(html, /anon-love-studio-draft-v1:'\+id/);
  assert.match(html, /delete s\.quizAnswer/);
  assert.match(html, /14\*24\*60\*60\*1000/);
  assert.match(html, /quiz answers are not included/i);
  assert.match(html, /function sanitizeDraftState\(s\)/);
  assert.match(html, /u\.protocol==='https:'/);
  assert.match(html, /localStorage\.removeItem\(draftKey\)/);
});

test('Love Letter editor offers bounded undo/redo without hijacking text-field undo', () => {
  assert.match(html, /historyStack\.length>50/);
  assert.match(html, /function undoEdit\(\)/);
  assert.match(html, /function redoEdit\(\)/);
  assert.match(html, /tag==='input'\|\|tag==='textarea'/);
  assert.match(html, /id="undoBtn"/);
  assert.match(html, /id="redoBtn"/);
});

test('Love Letter edit can be cancelled and local drafts are disclosed as device-only', () => {
  assert.match(html, /\$\('cancelEdit'\)\.onclick=function\(/);
  assert.match(html, /clearSavedDraft\(\)/);
  const privacy = fs.readFileSync(path.join(__dirname, '..', 'privacy.html'), 'utf8');
  assert.match(privacy, /Unpublished Love Letter drafts/);
  assert.match(privacy, /Quiz answers are not included/);
});
