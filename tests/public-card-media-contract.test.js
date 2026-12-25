const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');
const sql = fs.readFileSync(path.join(root, 'sql', 'public-card-media.sql'), 'utf8');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const sendPage = fs.readFileSync(path.join(root, 'send.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'style.css'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');

test('public post photos use a private, constrained bucket and authenticated uploader paths', () => {
  assert.match(sql, /values \('public-card-pics',\s*'public-card-pics',\s*false,\s*5242880,\s*array\['image\/jpeg'\]\)/i);
  assert.match(sql, /bucket_id = 'public-card-pics'[\s\S]*?name like \('posts\/' \|\| auth\.uid\(\)::text \|\| '\/%'\)/i);
  assert.doesNotMatch(sql, /\bcontent_type\b|\bsize\s*<=/i, 'policy must not depend on columns absent from Supabase Storage');
  assert.match(sql, /m\.delivery_type = 'public'[\s\S]*?m\.image_url = p_path/i);
  assert.match(sql, /on storage\.objects for select to anon, authenticated[\s\S]*?public\.can_read_public_card_media\(name\)/i);
});

test('send_message accepts only whitelisted public card presets and uploader-owned photo paths', () => {
  assert.match(sql, /p_card_preset text default null/i);
  assert.match(sql, /p_type <> 'public'[\s\S]*?not in \('plain','sunset','ocean','forest','grape','night','gold'\)/i);
  assert.match(sql, /p_type = 'public' and p_image is not null[\s\S]*?auth\.uid\(\)::text/i);
  assert.match(sql, /revoke all on function public\.send_message\([^;]+\) from public, anon;/i);
  assert.match(sql, /grant execute on function public\.send_message\([^;]+\) to authenticated;/i);
  assert.match(sql, /drop function if exists public\.send_message\(text,text,text,text,text,text,text,text,uuid,boolean,text\);/i);
  assert.equal((sql.match(/\$\$/g) || []).length % 2, 0, 'SQL function dollar-quote delimiters must be balanced');
});

test('main composer makes public visibility explicit and keeps photo/style options out of direct flows', () => {
  assert.match(index, /id="postOptions"[\s\S]*?Card style for this post[\s\S]*?postStyles/);
  assert.match(index, /A photo is visible to everyone with this public post/i);
  assert.match(app, /if \(advanced\) \{ advanced\.hidden = hidden; if \(hidden\) advanced\.open = false; \}/);
  assert.match(app, /options\.hidden = false/);
  assert.match(app, /!!location\.hash\.match\(\/\(\?:\^#\|&\)to=\/\) \|\| !!replyPrivate/);
  assert.match(index, /aria-label="Choose a card style"/);
  assert.match(app, /Recipient’s look/);
  assert.match(app, /o\.cardPreset = postStyleChoice === 'mine' \|\| postStyleChoice === 'recipient' \? null : postStyleChoice; o\.useCard = postStyleChoice === 'mine'/);
  assert.match(app, /postPhotoData && direct/);
});

test('public photos render through signed media paths; direct-link media remains explicitly private', () => {
  assert.match(app, /data-mediabucket="public-card-pics" data-mediapath=/);
  assert.match(app, /getMediaUrl\(im\.dataset\.mediabucket, im\.dataset\.mediapath\)/);
  assert.match(sendPage, /Photo and voice attachments on this personal link stay private to the recipient/i);
  assert.match(css, /\.post-photo-preview\[hidden\]\{display:none!important\}/);
  assert.match(css, /\.post-options\[hidden\][^}]*display:none!important/);
});

test('service-worker shell cache version changes for the new mobile UI', () => {
  assert.match(sw, /anon-shell-v20-44/);
});
