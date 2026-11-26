import assert from 'node:assert';
import { z } from 'zod';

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

const upsertAddressSchema = z.object({
  recipientName: z.string().min(2).max(120).trim(),
  phone: z
    .string()
    .trim()
    .refine((val) => isValidIndonesianPhone(val), { message: 'Nomor telepon tidak valid' })
    .transform((val) => normalizePhoneNumber(val)),
  province: z.string().min(2).max(100).trim(),
  city: z.string().min(2).max(100).trim(),
  district: z.string().min(2).max(100).trim(),
  postalCode: z.string().max(10).optional().nullable(),
  addressDetail: z.string().min(5).max(500).trim(),
});

function validateCustomerCheckoutReady(customer) {
  if (!customer.phone) {
    return { ready: false, error: 'PHONE_REQUIRED' };
  }
  if (!customer.address) {
    return { ready: false, error: 'ADDRESS_REQUIRED' };
  }
  return { ready: true };
}

async function runPhase5Tests() {
  console.log('🧪 Starting Phase 5 (Customer Profile & Address) tests...');

  // 1. Valid Address Validation
  console.log('1. Testing valid primary address...');
  const validAddress = {
    recipientName: 'Alya Rahma',
    phone: '081234567890',
    province: 'Banten',
    city: 'Tangerang Selatan',
    district: 'Pondok Aren',
    postalCode: '15224',
    addressDetail: 'Jl. Graha Raya Bintaro No. 10',
  };

  const parsed = upsertAddressSchema.safeParse(validAddress);
  assert.strictEqual(parsed.success, true);
  assert.strictEqual(parsed.data.phone, '6281234567890');
  assert.strictEqual(parsed.data.city, 'Tangerang Selatan');
  assert.strictEqual(parsed.data.district, 'Pondok Aren');
  console.log('   ✓ Address validated and phone normalized');

  // 2. Missing Required Address Fields
  console.log('2. Testing missing required address fields...');
  const incompleteAddress = {
    recipientName: 'Alya',
    phone: '081234567890',
    // missing province, city, district
    addressDetail: 'Jl. Contoh',
  };
  const incompleteResult = upsertAddressSchema.safeParse(incompleteAddress);
  assert.strictEqual(incompleteResult.success, false);
  console.log('   ✓ Incomplete address correctly rejected');

  // 3. Checkout Readiness: Missing Address
  console.log('3. Testing checkout readiness check (missing address)...');
  const customerNoAddress = {
    id: 'c1',
    phone: '6281234567890',
    address: null,
  };
  const readiness1 = validateCustomerCheckoutReady(customerNoAddress);
  assert.strictEqual(readiness1.ready, false);
  assert.strictEqual(readiness1.error, 'ADDRESS_REQUIRED');
  console.log('   ✓ ADDRESS_REQUIRED check verified');

  // 4. Checkout Readiness: Complete Profile & Address
  console.log('4. Testing checkout readiness check (complete)...');
  const readyCustomer = {
    id: 'c1',
    phone: '6281234567890',
    address: {
      province: 'Banten',
      city: 'Tangerang Selatan',
      district: 'Pondok Aren',
      addressDetail: 'Jl. Contoh',
    },
  };
  const readiness2 = validateCustomerCheckoutReady(readyCustomer);
  assert.strictEqual(readiness2.ready, true);
  console.log('   ✓ Ready customer passed check');

  console.log('\n🎉 ALL PHASE 5 TESTS PASSED SUCCESSFULLY!\n');
}

runPhase5Tests().catch((err) => {
  console.error('❌ Phase 5 test failed:', err);
  process.exit(1);
});
