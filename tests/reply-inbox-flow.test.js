const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const guidelines = fs.readFileSync(path.join(root, 'community-guidelines.html'), 'utf8');
const privateReplySql = fs.readFileSync(path.join(root, 'sql', 'reply-upgrade.sql'), 'utf8');
const commentsSql = fs.readFileSync(path.join(root, 'sql', 'public-comments-upgrade.sql'), 'utf8');

test('Inbox explains that private replies arrive there without a nickname search', () => {
  assert.match(html, /private replies to those messages appear here automatically/i);
  assert.match(html, /no nickname search is needed/i);
  assert.match(html, /public comments stay under their browse post and are not delivered to anyone.s inbox/i);
  assert.match(html, /data-filter="replied"[^>]*>Replies</i);
});

test('private song replies are delivered to the original sender and linked to the original message', () => {
  assert.match(privateReplySql, /m\.recipient_auth_id = auth\.uid\(\)/i);
  assert.match(privateReplySql, /delivery_type, recipient_auth_id, body, song, artist, art, preview, parent_id/i);
  assert.match(privateReplySql, /'direct', s,[\s\S]*p_parent_id/i);
  assert.match(app, /rpc\('send_reply',[\s\S]*p_parent_id: replyParent/i);
});

test('private reply confirmation points the recipient to the sender’s Inbox Replies filter', () => {
  assert.match(app, /They will find it in their Inbox under Replies — no nickname search needed\./);
  assert.match(app, /inboxFilter === 'unread' \? seenIds\.indexOf\(m\.id\) < 0 : !!m\.parent/);
  assert.match(app, /function openInbox\(\)[\s\S]*fetchMsgs\(u\)/);
});

test('public post detail has a text-only inline comments section and reply action', () => {
  assert.match(app, /id="commentsSection"[\s\S]*id="commentForm"[\s\S]*id="commentText"/);
  assert.match(app, /maxlength="1000"/);
  assert.match(app, /Reply in comments/);
  assert.match(app, /commentSection\.scrollIntoView/);
  assert.match(app, /rpc\('add_public_post_comment', \{ p_message_id: m\.id, p_body: body \}\)/);
  assert.match(app, /rpc\('get_public_post_comments', \{ p_message_id: postId \}\)/);
  assert.match(app, /Anonymous<\/b>/);
});

test('comments are attached only to public root posts, anonymous on read, and protected on write', () => {
  assert.match(commentsSql, /author_auth_id uuid not null references auth\.users/i);
  assert.match(commentsSql, /m\.delivery_type = 'public'[\s\S]*m\.parent_id is null/i);
  assert.match(commentsSql, /if auth\.uid\(\) is null[\s\S]*raise exception 'login_required'/i);
  assert.match(commentsSql, /char_length\(clean_body\) > 1000/i);
  assert.match(commentsSql, /public\.blocked_words/i);
  assert.match(commentsSql, /public\.send_log/i);
  assert.match(commentsSql, /returns table \(id uuid, body text, created_at timestamptz\)/i);
  assert.match(commentsSql, /grant execute on function public\.get_public_post_comments\(uuid\) to anon, authenticated/i);
  assert.match(commentsSql, /grant execute on function public\.add_public_post_comment\(uuid, text\) to authenticated/i);
  assert.match(commentsSql, /revoke all on public\.public_post_comments from public, anon, authenticated/i);
});

test('Community Guidelines no longer display hotline numbers', () => {
  assert.match(guidelines, /contact local emergency services or a trusted crisis support service/i);
  assert.doesNotMatch(guidelines, /911|1553|0917-558-4673/);
});

test('incoming private replies refresh an open Inbox and update its unread badge', () => {
  assert.match(app, /if \(cur === 'mybox'\)[\s\S]*if \(changed\) \{ lastInbox = a; renderInbox\(\); \}/);
  assert.match(app, /else \{ checkInbox\(false\); \}/);
  assert.match(app, /setInterval\(function \(\) \{ if \(!document\.hidden\) checkInbox\(false\); \}, 45000\);/);
});
