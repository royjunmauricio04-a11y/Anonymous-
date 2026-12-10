const fs = require('fs');
const assert = require('assert');

const js = fs.readFileSync('admin.js', 'utf8');
const css = fs.readFileSync('admin.css', 'utf8');
const html = fs.readFileSync('admin.html', 'utf8');

function check(name, condition) {
  assert.ok(condition, name);
  console.log('✓ ' + name);
}

check('admin session is sessionStorage-backed', js.includes("sessionStorage.getItem(SK)") && js.includes("sessionStorage.setItem(SK"));
check('admin authorization is checked before shell access', js.includes("rpcA('is_admin')") && js.includes('adminShell()'));
check('idle timeout remains enabled', js.includes('IDLE_MS = 20 * 60 * 1000') && js.includes('Signed out after 20 minutes'));
check('operations snapshot exists', js.includes('Operations snapshot') && js.includes('opsSnapshot('));
check('manual operations refresh hook exists', js.includes('id="opsRefresh"') && js.includes("$('opsRefresh')"));
check('privacy boundary is explicit', js.includes('private message contents are not shown here') && js.includes('reported public content'));
check('security audit surface remains available', js.includes('function vSecurity') && js.includes("rpcA('admin_audit_recent',"));
check('admin RPC allowlist remains restricted', js.includes("/^admin_(set|delete|resolve|word_add"));
check('private message table/content is not rendered by admin code', !/private_messages|direct_messages|message_contents/i.test(js));
check('mobile navigation and reduced-motion semantics remain', css.includes('a-nav{position:fixed') && css.includes('prefers-reduced-motion:reduce'));
check('admin page still has a login shell', html.includes('id="alogin"') && html.includes('id="aOpen"'));

console.log('Admin Phase 6 contract: 11/11 passed');
