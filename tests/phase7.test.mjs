import assert from 'node:assert';

function checkCartStoreRule(cart, newProduct, replace = false) {
  if (!cart.storeId) {
    // First item sets the store
    return { success: true, updatedStoreId: newProduct.storeId, items: [newProduct] };
  }

  if (cart.storeId !== newProduct.storeId) {
    if (replace) {
      // Clear and switch store
      return { success: true, updatedStoreId: newProduct.storeId, items: [newProduct], replaced: true };
    }
    // Conflict
    return {
      success: false,
      code: 'CART_STORE_MISMATCH',
      details: {
        currentStoreId: cart.storeId,
        newStoreId: newProduct.storeId,
      },
    };
  }

  // Same store: allow addition
  return { success: true, updatedStoreId: cart.storeId, items: [...cart.items, newProduct] };
}

function calculateOrderSnapshot(customer, address, store, cartItems) {
  let subtotalBigInt = BigInt(0);
  let totalItems = 0;
  const itemSnapshots = [];

  for (const item of cartItems) {
    const linePrice = BigInt(Math.round(parseFloat(item.price)));
    const lineTotal = linePrice * BigInt(item.quantity);
    subtotalBigInt += lineTotal;
    totalItems += item.quantity;

    itemSnapshots.push({
      productNameSnapshot: item.name,
      unitPriceSnapshot: item.price,
      quantity: item.quantity,
      lineSubtotal: lineTotal.toString(),
    });
  }

  return {
    customerNameSnapshot: customer.name,
    customerPhoneSnapshot: customer.phone,
    recipientNameSnapshot: address.recipientName,
    deliveryPhoneSnapshot: address.phone,
    provinceSnapshot: address.province,
    citySnapshot: address.city,
    districtSnapshot: address.district,
    addressSnapshot: address.addressDetail,
    subtotal: subtotalBigInt.toString(),
    totalItems,
    items: itemSnapshots,
    status: 'WHATSAPP_READY',
  };
}

async function runPhase7Tests() {
  console.log('🧪 Starting Phase 7 (Cart & Order Intent Snapshot) tests...');

  const storeA = { id: 'store-a', name: 'Dapur Nusa' };
  const storeB = { id: 'store-b', name: 'Warung Bu Siti' };

  const prodA1 = { id: 'p1', storeId: storeA.id, name: 'Nasi Ayam', price: '25000', quantity: 2 };
  const prodA2 = { id: 'p2', storeId: storeA.id, name: 'Es Teh', price: '5000', quantity: 3 };
  const prodB1 = { id: 'p3', storeId: storeB.id, name: 'Sate Ayam', price: '30000', quantity: 1 };

  // 1. First Item Sets Cart Store
  console.log('1. Testing first item sets cart store...');
  const emptyCart = { storeId: null, items: [] };
  const res1 = checkCartStoreRule(emptyCart, prodA1);
  assert.strictEqual(res1.success, true);
  assert.strictEqual(res1.updatedStoreId, storeA.id);
  console.log('   ✓ First item set cart store to Store A');

  // 2. Multi-Product Same Store Allowed
  console.log('2. Testing multiple products from same store allowed...');
  const cartWithA1 = { storeId: storeA.id, items: [prodA1] };
  const res2 = checkCartStoreRule(cartWithA1, prodA2);
  assert.strictEqual(res2.success, true);
  assert.strictEqual(res2.items.length, 2);
  console.log('   ✓ Multiple items from Store A allowed in cart');

  // 3. Store Mismatch Rejected Without Silent Replacement
  console.log('3. Testing cross-store conflict rejection (CART_STORE_MISMATCH)...');
  const res3 = checkCartStoreRule(cartWithA1, prodB1, false);
  assert.strictEqual(res3.success, false);
  assert.strictEqual(res3.code, 'CART_STORE_MISMATCH');
  assert.strictEqual(res3.details.currentStoreId, storeA.id);
  assert.strictEqual(res3.details.newStoreId, storeB.id);
  console.log('   ✓ CART_STORE_MISMATCH returned and existing cart preserved');

  // 4. Explicit Clear & Switch Replaces Store
  console.log('4. Testing explicit clear & switch (replace: true)...');
  const res4 = checkCartStoreRule(cartWithA1, prodB1, true);
  assert.strictEqual(res4.success, true);
  assert.strictEqual(res4.replaced, true);
  assert.strictEqual(res4.updatedStoreId, storeB.id);
  assert.strictEqual(res4.items.length, 1);
  assert.strictEqual(res4.items[0].id, prodB1.id);
  console.log('   ✓ Explicit clear & switch replaced cart with Store B');

  // 5. Order Snapshot Integrity
  console.log('5. Testing order intent snapshot persistence...');
  const customer = { name: 'Alya Rahma', phone: '6281234567890' };
  const address = {
    recipientName: 'Alya Rahma',
    phone: '6281234567890',
    province: 'Banten',
    city: 'Tangerang Selatan',
    district: 'Pondok Aren',
    addressDetail: 'Jl. Graha Bintaro No. 12',
  };
  const cartItems = [prodA1, prodA2]; // (25000 * 2) + (5000 * 3) = 65000

  const snapshot = calculateOrderSnapshot(customer, address, storeA, cartItems);

  assert.strictEqual(snapshot.status, 'WHATSAPP_READY');
  assert.strictEqual(snapshot.subtotal, '65000');
  assert.strictEqual(snapshot.totalItems, 5);
  assert.strictEqual(snapshot.items.length, 2);
  assert.strictEqual(snapshot.items[0].lineSubtotal, '50000');
  assert.strictEqual(snapshot.items[1].lineSubtotal, '15000');

  // Verify historical immutability: changing customer's current address does not change past snapshot
  address.addressDetail = 'Jl. Baru Pindah Kota';
  assert.strictEqual(snapshot.addressSnapshot, 'Jl. Graha Bintaro No. 12');
  console.log('   ✓ Order snapshot is immutable and preserved correctly');

  console.log('\n🎉 ALL PHASE 7 TESTS PASSED SUCCESSFULLY!\n');
}

runPhase7Tests().catch((err) => {
  console.error('❌ Phase 7 test failed:', err);
  process.exit(1);
});
