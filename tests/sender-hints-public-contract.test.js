const fs = require('node:fs');
const assert = require('node:assert/strict');
const test = require('node:test');

const app = fs.readFileSync('app.js', 'utf8');
const start = app.indexOf('  function loadHints(m) {');
const end = app.indexOf('\n  function commentTimeLabel', start);
assert.notEqual(start, -1, 'loadHints function should exist');
assert.notEqual(end, -1, 'loadHints function should end before commentTimeLabel');
const loadHints = app.slice(start, end);

test('non-premium Sender hints do not advertise a nonexistent Premium plan', () => {
  assert.doesNotMatch(loadHints, /Unlock with Premium|hint-row lock|hintUp/);
  assert.match(loadHints, /row\('Sender tag', esc\(h\.tag\)\)/);
});

test('additional sender context remains limited to responses marked premium', () => {
  assert.match(loadHints, /if \(h\.premium\)\s*\{/);
  assert.match(loadHints, /row\('Messages from this tag', esc\(h\.count\)\)/);
  assert.match(loadHints, /row\('Sent in the', esc\(h\.time_of_day\)\)/);
});
