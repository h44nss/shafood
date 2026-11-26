import assert from 'node:assert';
import bcrypt from 'bcryptjs';
import { SignJWT, jwtVerify } from 'jose';

// Test Phone Normalization
function normalizePhoneNumber(rawPhone) {
  let cleaned = rawPhone.replace(/\D/g, '');
  if (cleaned.startsWith('0')) {
    cleaned = '62' + cleaned.substring(1);
  } else if (cleaned.startsWith('8')) {
    cleaned = '62' + cleaned;
  }
  return cleaned;
}

function isValidIndonesianPhone(rawPhone) {
  const normalized = normalizePhoneNumber(rawPhone);
  return /^628\d{8,12}$/.test(normalized);
}

// Test Role Authorization
function authorizeRole(user, allowedRoles) {
  if (!allowedRoles.includes(user.role)) {
    return { success: false, status: 403 };
  }
  return { success: true };
}

async function runTests() {
  console.log('🧪 Starting Auth & RBAC unit tests...');

  // 1. Phone Normalization Tests
  console.log('1. Testing phone normalization...');
  assert.strictEqual(normalizePhoneNumber('081234567890'), '6281234567890');
  assert.strictEqual(normalizePhoneNumber('+62 812-3456-7890'), '6281234567890');
  assert.strictEqual(normalizePhoneNumber('81234567890'), '6281234567890');
  assert.strictEqual(normalizePhoneNumber('0899-1234-567'), '628991234567');
  console.log('   ✓ Phone normalization passed');

  // 2. Phone Validation Tests
  console.log('2. Testing Indonesian phone validation...');
  assert.strictEqual(isValidIndonesianPhone('081234567890'), true);
  assert.strictEqual(isValidIndonesianPhone('+62 899-1234-567'), true);
  assert.strictEqual(isValidIndonesianPhone('12345'), false);
  assert.strictEqual(isValidIndonesianPhone('0215551234'), false); // Landline Jakarta
  console.log('   ✓ Phone validation passed');

  // 3. Password Hashing & Comparison Tests
  console.log('3. Testing password hashing & comparison...');
  const salt = await bcrypt.genSalt(10);
  const password = 'StrongPassword123!';
  const hash = await bcrypt.hash(password, salt);
  assert.strictEqual(await bcrypt.compare(password, hash), true);
  assert.strictEqual(await bcrypt.compare('WrongPassword', hash), false);
  console.log('   ✓ Password hashing & comparison passed');

  // 4. JWT Token Lifecycle Tests
  console.log('4. Testing JWT signing and verification...');
  const secret = new TextEncoder().encode('test-secret-at-least-32-chars-long-here');
  const token = await new SignJWT({ userId: 'u123', email: 'merchant@shafood.id', role: 'MERCHANT' })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('1h')
    .sign(secret);

  const { payload } = await jwtVerify(token, secret);
  assert.strictEqual(payload.userId, 'u123');
  assert.strictEqual(payload.email, 'merchant@shafood.id');
  assert.strictEqual(payload.role, 'MERCHANT');
  console.log('   ✓ JWT token signing and verification passed');

  // 5. Role Boundary & Authorization Tests
  console.log('5. Testing role boundaries & isolation...');
  const customerUser = { userId: 'c1', role: 'CUSTOMER' };
  const merchantUser = { userId: 'm1', role: 'MERCHANT' };
  const adminUser = { userId: 'a1', role: 'SUPER_ADMIN' };

  // Customer cannot access merchant-only resource
  assert.strictEqual(authorizeRole(customerUser, ['MERCHANT']).success, false);
  assert.strictEqual(authorizeRole(customerUser, ['MERCHANT']).status, 403);

  // Merchant can access merchant resource
  assert.strictEqual(authorizeRole(merchantUser, ['MERCHANT']).success, true);

  // Merchant cannot access admin-only resource
  assert.strictEqual(authorizeRole(merchantUser, ['SUPER_ADMIN']).success, false);

  // Admin can access admin resource
  assert.strictEqual(authorizeRole(adminUser, ['SUPER_ADMIN']).success, true);
  console.log('   ✓ Role boundaries & isolation passed');

  console.log('\n🎉 ALL AUTH & RBAC TESTS PASSED SUCCESSFULLY!\n');
}

runTests().catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
