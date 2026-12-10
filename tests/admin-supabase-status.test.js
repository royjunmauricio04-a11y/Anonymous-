const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');
const admin = fs.readFileSync(path.join(root, 'admin.js'), 'utf8');
const sql = fs.readFileSync(path.join(root, 'sql', 'admin-storage-status.sql'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');

test('Supabase status is reachable only through the authenticated Admin section', () => {
  assert.match(admin, /\['supabase',\s*'Supabase'\]/);
  assert.match(admin, /supabase:\s*ic\(/);
  assert.match(admin, /supabase:\s*vSupabase/);
  assert.match(admin, /rpcA\('admin_storage_status'\)/);
  assert.match(admin, /Go to Supabase/);
});

test('Storage RPC calls the existing admin guard and exposes only bucket aggregates', () => {
  assert.match(sql, /security definer set search_path = pg_catalog/i);
  assert.match(sql, /perform public\.assert_admin\(\)/i);
  assert.match(sql, /from storage\.buckets/i);
  assert.match(sql, /from storage\.objects/i);
  assert.match(sql, /count\(\*\)/i);
  assert.match(sql, /'object_count'/i);
  assert.match(sql, /revoke all on function public\.admin_storage_status\(\) from public, anon/i);
  assert.match(sql, /grant execute on function public\.admin_storage_status\(\) to authenticated/i);
  assert.doesNotMatch(sql, /'filename'|'path'|'object_name'/i);
});

test('Admin source inventory is explicit and no service-role credential is added to the browser', () => {
  for (const file of ['supabase/functions/send-push/index.ts', 'supabase/functions/support-chat/index.ts']) {
    assert.ok(fs.existsSync(path.join(root, file)), `expected source file ${file}`);
    assert.ok(admin.includes(file), `Admin inventory should list ${file}`);
  }
  assert.doesNotMatch(admin, /SUPABASE_SERVICE_ROLE|service_role/i);
  assert.match(sw, /anon-shell-v20-32/);
});
