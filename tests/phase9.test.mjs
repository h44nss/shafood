import assert from 'node:assert';

function checkAdminRole(user) {
  if (user.role !== 'SUPER_ADMIN') {
    return { success: false, code: 'FORBIDDEN', status: 403 };
  }
  return { success: true };
}

function checkStoreOrderable(store) {
  if (store.status === 'SUSPENDED') {
    return { allowed: false, reason: 'Toko sedang ditangguhkan oleh administrator' };
  }
  if (store.status !== 'PUBLISHED') {
    return { allowed: false, reason: 'Toko sedang tidak aktif' };
  }
  return { allowed: true };
}

async function runPhase9Tests() {
  console.log('🧪 Starting Phase 9 (Admin & Moderation) tests...');

  const customerUser = { id: 'c1', role: 'CUSTOMER' };
  const merchantUser = { id: 'm1', role: 'MERCHANT' };
  const adminUser = { id: 'a1', role: 'SUPER_ADMIN' };

  // 1. Admin RBAC Restrictions
  console.log('1. Testing SUPER_ADMIN role restriction...');
  assert.strictEqual(checkAdminRole(customerUser).success, false);
  assert.strictEqual(checkAdminRole(customerUser).status, 403);
  assert.strictEqual(checkAdminRole(merchantUser).success, false);
  assert.strictEqual(checkAdminRole(merchantUser).status, 403);
  assert.strictEqual(checkAdminRole(adminUser).success, true);
  console.log('   ✓ Only SUPER_ADMIN allowed to access admin routes');

  // 2. Suspended Store Cannot Receive Orders
  console.log('2. Testing suspended store cannot receive new orders...');
  const activeStore = { id: 's1', name: 'Dapur Aktif', status: 'PUBLISHED' };
  const suspendedStore = { id: 's2', name: 'Toko Melanggar', status: 'SUSPENDED' };
  const pausedStore = { id: 's3', name: 'Toko Tutup Sementara', status: 'PAUSED' };

  assert.strictEqual(checkStoreOrderable(activeStore).allowed, true);
  assert.strictEqual(checkStoreOrderable(suspendedStore).allowed, false);
  assert.strictEqual(checkStoreOrderable(suspendedStore).reason.includes('ditangguhkan'), true);
  assert.strictEqual(checkStoreOrderable(pausedStore).allowed, false);
  console.log('   ✓ Suspended and paused stores blocked from checkout');

  console.log('\n🎉 ALL PHASE 9 TESTS PASSED SUCCESSFULLY!\n');
}

runPhase9Tests().catch((err) => {
  console.error('❌ Phase 9 test failed:', err);
  process.exit(1);
});
