import assert from 'node:assert';
import { z } from 'zod';

// Product validation schema tests
const createProductSchema = z.object({
  name: z.string().min(2).max(180).trim(),
  categoryId: z.string().uuid(),
  price: z
    .union([z.string(), z.number()])
    .transform((val) => String(val))
    .refine((val) => {
      const num = parseFloat(val);
      return !isNaN(num) && num > 0;
    }, { message: 'Harga harus lebih besar dari 0' }),
  stock: z
    .union([z.string(), z.number()])
    .transform((val) => (typeof val === 'string' ? parseInt(val, 10) : val))
    .refine((val) => !isNaN(val) && val >= 0, { message: 'Stok tidak boleh negatif' })
    .default(0),
  status: z.enum(['DRAFT', 'ACTIVE', 'INACTIVE', 'OUT_OF_STOCK']).default('ACTIVE'),
});

// Decimal-safe currency calculation using BigInt / cents (Rupiah without decimals)
function calculateLineSubtotal(unitPriceStr, quantity) {
  const priceInt = BigInt(Math.round(parseFloat(unitPriceStr)));
  const qtyInt = BigInt(quantity);
  return (priceInt * qtyInt).toString();
}

function calculateSubtotal(items) {
  let total = BigInt(0);
  for (const item of items) {
    const lineTotal = BigInt(calculateLineSubtotal(item.price, item.quantity));
    total += lineTotal;
  }
  return total.toString();
}

async function runPhase4Tests() {
  console.log('🧪 Starting Phase 4 (Catalog & Product Management) tests...');

  // 1. Valid Product Creation DTO
  console.log('1. Testing valid product DTO...');
  const validProduct = {
    name: 'Nasi Ayam Bakar',
    categoryId: '123e4567-e89b-12d3-a456-426614174000',
    price: '25000',
    stock: 25,
    status: 'ACTIVE',
  };
  const parsed = createProductSchema.safeParse(validProduct);
  assert.strictEqual(parsed.success, true);
  assert.strictEqual(parsed.data.price, '25000');
  assert.strictEqual(parsed.data.stock, 25);
  console.log('   ✓ Valid product parsed successfully');

  // 2. Invalid Price Rejection (<= 0)
  console.log('2. Testing rejection of price <= 0...');
  const invalidPrice = {
    name: 'Menu Gratis',
    categoryId: '123e4567-e89b-12d3-a456-426614174000',
    price: '0',
    stock: 10,
  };
  const invalidPriceResult = createProductSchema.safeParse(invalidPrice);
  assert.strictEqual(invalidPriceResult.success, false);

  const negativePrice = { ...invalidPrice, price: '-5000' };
  assert.strictEqual(createProductSchema.safeParse(negativePrice).success, false);
  console.log('   ✓ Zero and negative prices correctly rejected');

  // 3. Invalid Stock Rejection (< 0)
  console.log('3. Testing rejection of negative stock...');
  const negativeStock = {
    name: 'Menu Habis',
    categoryId: '123e4567-e89b-12d3-a456-426614174000',
    price: '15000',
    stock: -1,
  };
  assert.strictEqual(createProductSchema.safeParse(negativeStock).success, false);
  console.log('   ✓ Negative stock correctly rejected');

  // 4. Decimal-Safe Currency Arithmetic
  console.log('4. Testing decimal-safe currency calculations...');
  const items = [
    { name: 'Nasi Ayam Bakar', price: '25000', quantity: 2 },
    { name: 'Es Teh Manis', price: '5000', quantity: 3 },
  ];
  // 25000 * 2 = 50000; 5000 * 3 = 15000; subtotal = 65000
  assert.strictEqual(calculateLineSubtotal(items[0].price, items[0].quantity), '50000');
  assert.strictEqual(calculateLineSubtotal(items[1].price, items[1].quantity), '15000');
  assert.strictEqual(calculateSubtotal(items), '65000');
  console.log('   ✓ Currency arithmetic is precision-safe without floating-point errors');

  console.log('\n🎉 ALL PHASE 4 TESTS PASSED SUCCESSFULLY!\n');
}

runPhase4Tests().catch((err) => {
  console.error('❌ Phase 4 test failed:', err);
  process.exit(1);
});
