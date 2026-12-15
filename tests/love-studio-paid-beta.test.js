const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');
const sql = fs.readFileSync(path.join(root, 'sql', 'love-studio-beta.sql'), 'utf8');
const hardening = fs.readFileSync(path.join(root, 'sql', 'love-studio-beta-hardening.sql'), 'utf8');
const studio = fs.readFileSync(path.join(root, 'love-code-studio.html'), 'utf8');
const client = fs.readFileSync(path.join(root, 'love-code-studio.js'), 'utf8');
const viewer = fs.readFileSync(path.join(root, 'love-code-site.html'), 'utf8');
const admin = fs.readFileSync(path.join(root, 'admin.js'), 'utf8');
const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

test('Studio access is a separate one-time beta entitlement with a blank, admin-configured price', () => {
  assert.match(sql, /love_studio_beta_price', ''/);
  assert.match(sql, /love_studio_beta_enabled', 'false'/);
  assert.match(sql, /profile_id uuid primary key references public\.users\(id\)/);
  assert.doesNotMatch(sql, /premium_price/);
  assert.match(sql, /_assert_love_studio_access/);
  assert.match(sql, /not public\.is_admin\(\) and not exists[\s\S]*love_studio_beta_access/);
  assert.match(hardening, /public\.love_studio_beta_offer\(\)->>'enabled'/);
  assert.match(hardening, /raise exception 'beta_closed'/);
  assert.match(hardening, /create unique index if not exists love_studio_beta_active_payment_reference/);
  assert.match(sql, /create or replace function public\.admin_love_studio_beta_set/);
  assert.match(sql, /perform public\.assert_admin\(\)/);
});

test('payment submission records a reference but grants no access until admin approval', () => {
  const request = sql.slice(sql.indexOf('create or replace function public.request_love_studio_beta_access'), sql.indexOf('create or replace function public.admin_love_studio_beta_get'));
  const review = sql.slice(sql.indexOf('create or replace function public.admin_review_love_studio_beta_request'), sql.indexOf('create or replace function public.list_my_love_code_sites'));
  assert.match(request, /payment_reference/);
  assert.match(request, /expected_amount/);
  assert.match(request, /p_channel is null or p_channel not in/);
  assert.match(hardening, /payment_reference_already_used/);
  assert.doesNotMatch(request, /insert into public\.love_studio_beta_access/);
  assert.match(review, /perform public\.assert_admin\(\)/);
  assert.match(review, /p_decision is null or p_decision not in/);
  assert.match(review, /insert into public\.love_studio_beta_access/);
  assert.match(review, /public\.admin_audit\(/);
  assert.match(admin, /admin_review_love_studio_beta_request/);
  assert.match(admin, /verified the payment reference and amount/);
});

test('site creation and updates are checked at the SQL boundary and limited to 2 MB', () => {
  assert.match(sql, /public\.create_love_code_site\(p_title text, p_html text\)/);
  assert.match(sql, /v_profile := public\._assert_love_studio_access\(\)/);
  assert.match(sql, /octet_length\(p_html\) > 2097152/);
  assert.match(sql, /public\.update_love_code_site\(p_id uuid, p_title text, p_html text\)/);
  assert.match(sql, /public\.list_my_love_code_sites\(\)/);
  assert.match(sql, /public\.delete_love_code_site\(p_id uuid\)/);
  assert.match(sql, /public\.set_love_code_site_published\(p_id uuid, p_published boolean\)/);
  assert.match(sql, /if coalesce\(p_published,false\) then perform public\._assert_love_studio_access\(\)/);
  assert.match(sql, /where s\.slug=coalesce\(p_slug,''\) and s\.is_published/);
});

test('only published sites have unique public URLs and execution remains isolated', () => {
  assert.match(home, /id="loveBetaTile" href="love-code-studio\.html" hidden/);
  assert.match(studio, /id="saveSite"/);
  assert.match(client, /LoveSafeCode\.mountWebsite/);
  assert.match(client, /love-code-site\.html\?s=/);
  assert.match(client, /request_love_studio_beta_access/);
  assert.match(client, /list_my_love_code_sites/);
  assert.match(viewer, /sandbox="allow-scripts"/);
  assert.match(viewer, /get_love_code_site/);
  assert.match(viewer, /LoveSafeCode\.websiteDocumentFor/);
  assert.match(admin, /loveStudioBetaAdmin/);
});

test('a closed private beta hides payment setup from unauthenticated and non-admin visitors', () => {
  assert.match(studio, /id="studioPrivate"/);
  assert.match(studio, /id="studioHero" class="studio-hero" hidden/);
  assert.match(client, /if \(!offer\.enabled\) \{ showPrivate\(\); return; \}/);
  assert.match(client, /account\.is_admin \|\| \(offer\.enabled && account\.has_access\)/);
  assert.match(client, /if \(!offer\.enabled\) \{ showPrivate\(\); return; \}[\s\S]*?rpc\('donation_links'/);
});

test('non-admin Home discovery stays hidden until the admin opens the paid beta', () => {
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  assert.match(home, /id="loveBetaTile" href="love-code-studio\.html" hidden/);
  assert.match(app, /rpc\('love_studio_beta_offer', \{\}\)/);
  assert.match(app, /tile\.hidden = !\(loveStudioAdmin \|\| loveStudioBetaOpen\)/);
  assert.match(admin, /Closed; the Studio is available only to the admin/);
});
