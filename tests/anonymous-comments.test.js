const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const sql = fs.readFileSync(path.join(root, 'sql', 'anonymous-comments.sql'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');

test('guests can browse and post, then claim from Profile before Inbox appears', () => {
  assert.match(app, /ensureGuestSession\(\)\.then\(function \(\) \{ return preparePostPhoto\(o\); \}\)\.then\(function \(\) \{ return saveMsg\(o\); \}\)/);
  assert.match(app, /if \(\(!profile \|\| !profile\.username\) && t === 'mybox'\) return tab\('profile', fromPop\);/);
  assert.match(app, /var claimed = !!\(profile && profile\.username\)/);
  assert.match(app, /if \(inboxTab\) inboxTab\.hidden = !claimed/);
  assert.match(app, /function openProfile\(\) \{\s*if \(!profile \|\| !profile\.username\) \{[\s\S]*?\$\('guestProfile'\)\.hidden = false/);
  assert.match(app, /if \(\$\('claimLinkBtn'\)\) \$\('claimLinkBtn'\)\.onclick = function \(\) \{ setGateMode\('name'\); showGate\('profile'\); \};/);
  assert.match(index, /data-t="mybox" aria-selected="false" hidden/);
  assert.match(index, /id="guestProfile"/);
  assert.match(index, /id="claimLinkBtn">Claim your link/);
  assert.match(index, /id="inboxHomeTile" data-go="profile"/);
  assert.match(index, /You can browse and post songs as a guest/);
  assert.doesNotMatch(index, /reply anonymously without/);
});

test('public reply action opens a comment section rather than creating another song post', () => {
  assert.match(app, /var canComment = isPublic && !m\.ex && !m\.bot/);
  assert.match(app, /if \(canComment\) \{ openComments\(m\.id\); return; \}/);
  assert.match(app, /id="publicComments"[\s\S]*?id="commentList"/);
  assert.doesNotMatch(app, /Reply publicly with a song/);
});

test('comment claim requests return to Profile and comments render only as Anonymous', () => {
  const submit = app.match(/function submitPublicComment\(parentId\) \{[\s\S]*?\n  \}/);
  const renderer = app.match(/function renderPublicComments\(parentId, rows\) \{[\s\S]*?\n  \}/);
  const claimFlow = app.match(/function showCommentClaim\(parentId\) \{[\s\S]*?\n  \}/);
  assert.ok(submit);
  assert.ok(renderer);
  assert.ok(claimFlow);
  assert.match(submit[0], /if \(!profile \|\| !profile\.username\) \{ showCommentClaim\(parentId\); return; \}/);
  assert.match(claimFlow[0], /pendingCommentPost = String\(parentId\);\s*tab\('profile'\);/);
  assert.match(renderer[0], /<b>Anonymous<\/b>/);
  assert.match(renderer[0], /row\.can_delete === true/);
  assert.match(renderer[0], /Hold to delete this comment/);
  assert.doesNotMatch(renderer[0], /profile\.username|author_auth_id|auth_id/i);
  assert.match(index, /Log out \/ switch account/);
  assert.match(index, /Public comments still appear as Anonymous/);
  assert.match(sql, /if not exists\s*\(\s*select 1 from public\.users u where u\.auth_id = auth\.uid\(\)\s*\) then\s+raise exception 'claim_required'/);
  assert.match(sql, /insert into public\.public_post_comments \(post_id, author_auth_id, body\)/);
  assert.match(app, /rpc\('add_public_post_comment', \{ p_message_id: parentId, p_body: body \}\)/);
});

test('comment reads expose no author identity and writes are authenticated-only', () => {
  const readRpc = sql.match(/create or replace function public\.list_public_post_comments\([\s\S]*?\$\$;/i);
  const writeRpc = sql.match(/create or replace function public\.add_public_post_comment\([\s\S]*?\$\$;/i);
  assert.ok(readRpc);
  assert.ok(writeRpc);
  assert.match(readRpc[0], /returns table \(id uuid, parent_message_id uuid, body text, created_at timestamptz, can_delete boolean\)/i);
  assert.doesNotMatch(readRpc[0], /author_auth_id\s*,/i);
  assert.match(readRpc[0], /c\.author_auth_id = auth\.uid\(\)/i);
  assert.match(readRpc[0], /c\.post_id/);
  assert.match(writeRpc[0], /returns uuid/i);
  assert.match(sql, /public\.blocked_words/);
  assert.match(sql, /public\.send_log/);
  assert.match(sql, /grant execute on function public\.list_public_post_comments\(uuid\) to anon, authenticated/i);
  assert.match(sql, /grant execute on function public\.add_public_post_comment\(uuid, text\) to authenticated/i);
  assert.doesNotMatch(sql, /grant execute on function public\.add_public_post_comment\(uuid, text\) to anon/i);
  assert.match(sql, /create or replace function public\.delete_public_post_comment\(p_comment_id uuid\)/i);
  assert.match(sql, /author_auth_id = auth\.uid\(\)/i);
  assert.match(sql, /create table if not exists public\.public_post_owners/i);
  assert.match(sql, /capture_public_post_owner/i);
  assert.match(sql, /public_post_owners o where o\.message_id = c\.post_id and o\.owner_auth_id = auth\.uid\(\)/i);
  assert.match(sql, /grant execute on function public\.delete_public_post_comment\(uuid\) to authenticated/i);
  assert.doesNotMatch(sql, /grant execute on function public\.delete_public_post_comment\(uuid\) to anon/i);
  assert.match(app, /deletePublicComment\(target\.item\.dataset\.commentId, target\.parentId\)/);
  assert.match(app, /commentHoldTimer = setTimeout/);
});

test('updated guest/comments UI invalidates the cached service-worker shell', () => {
  assert.match(sw, /anon-shell-v20-41/);
});
