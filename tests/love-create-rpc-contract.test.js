const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '..', 'love-create.html'), 'utf8');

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
