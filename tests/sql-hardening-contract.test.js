const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const sqlDir = path.join(__dirname, '..', 'sql');
const setup = fs.readFileSync(path.join(sqlDir, 'setup.sql'), 'utf8');
const safety = fs.readFileSync(path.join(sqlDir, 'safety-upgrade.sql'), 'utf8');
const loveSites = fs.readFileSync(path.join(sqlDir, 'love-sites.sql'), 'utf8');
const reactionPrivacy = fs.readFileSync(path.join(sqlDir, 'reaction-privacy-hardening.sql'), 'utf8');

test('base setup does not grant direct raw reaction-row reads', () => {
  assert.match(setup, /revoke all on public\.reactions from PUBLIC, anon, authenticated;/i);
  assert.doesNotMatch(setup, /grant\s+select\s+on\s+public\.reactions\s+to\s+anon\s*,\s*authenticated/i);
  assert.match(reactionPrivacy, /revoke\s+select\s+on\s+table\s+public\.reactions\s+from\s+PUBLIC\s*,\s*anon\s*,\s*authenticated\s*;/i);
});

test('Love Site setup leaves quiz verification to the throttled unlock RPC', () => {
  assert.match(loveSites, /REVOKE ALL ON FUNCTION check_love_site_quiz\(TEXT, TEXT\) FROM public, anon, authenticated;/i);
  assert.doesNotMatch(loveSites, /GRANT EXECUTE ON FUNCTION check_love_site_quiz\(TEXT, TEXT\) TO anon, authenticated;/i);
  assert.match(loveSites, /GRANT EXECUTE ON FUNCTION unlock_love_site\(TEXT, TEXT\) TO anon, authenticated;/i);
});

test('create_ticket function uses a balanced PostgreSQL dollar-quote delimiter', () => {
  const start = setup.indexOf('create or replace function public.create_ticket(');
  const end = setup.indexOf('-- A visitor sees status and the admin reply', start);
  assert.ok(start >= 0 && end > start, 'create_ticket function block should exist');
  const body = setup.slice(start, end);
  assert.match(body, /set search_path = public as \$\$/i);
  assert.match(body, /end \$\$;\s*$/i);
  assert.doesNotMatch(body, /as \$(?!\$)/i);
});

test('record_link_view function in consolidated safety migration uses balanced dollar quotes', () => {
  const start = safety.indexOf('create or replace function public.record_link_view(');
  const end = safety.indexOf('grant execute on function public.record_link_view', start);
  assert.ok(start >= 0 && end > start, 'record_link_view function block should exist');
  const body = safety.slice(start, end);
  assert.match(body, /set search_path = public, pg_catalog as \$\$/i);
  assert.match(body, /end \$\$;\s*$/i);
  assert.doesNotMatch(body, /as \$(?!\$)/i);
});
