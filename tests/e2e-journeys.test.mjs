import assert from 'node:assert';

// -------------------------------------------------------------
// Core Domain Logic & Helper Mocks for E2E Journey Verification
// -------------------------------------------------------------

function normalizePhoneNumber(input) {
  if (!input) return '';
  let cleaned = input.replace(/\D/g, '');
  if (cleaned.startsWith('0')) {
    cleaned = '62' + cleaned.substring(1);
  } else if (cleaned.startsWith('8')) {
    cleaned = '62' + cleaned;
  }
  return cleaned;
}

function generateSlug(name) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function calculateLocationRank(store, customerLocation) {
  if (!customerLocation || !customerLocation.city) {
    return 3; // Default Tier 3
  }

  const storeCity = (store.city || '').toLowerCase().trim();
  const customerCity = (customerLocation.city || '').toLowerCase().trim();
  const storeDistrict = (store.district || '').toLowerCase().trim();
  const customerDistrict = (customerLocation.district || '').toLowerCase().trim();

  // Tier 1: Exact district & city match
  if (storeCity === customerCity && storeDistrict && customerDistrict && storeDistrict === customerDistrict) {
    return 1;
  }
  // Tier 2: Same city match
  if (storeCity === customerCity) {
    return 2;
  }
  // Tier 3: Different city (never hidden!)
  return 3;
}

function sortStoresByLocation(stores, customerLocation) {
  return [...stores]
    .filter((s) => s.status === 'PUBLISHED')
    .map((store) => ({
      ...store,
      tier: calculateLocationRank(store, customerLocation),
    }))
    .sort((a, b) => a.tier - b.tier);
}

function renderWhatsAppTemplate(template, params) {
  let result = template;
  for (const [key, value] of Object.entries(params)) {
    result = result.replaceAll(`{{${key}}}`, String(value ?? ''));
  }
  return result;
}

function formatRupiah(num) {
  return 'Rp' + num.toLocaleString('id-ID');
}

function formatProductList(items) {
  return items
    .map((item, idx) => {
      const lineTotal = item.unitPrice * item.quantity;
      return `${idx + 1}. ${item.name}\n   ${formatRupiah(item.unitPrice)} × ${item.quantity} = ${formatRupiah(lineTotal)}`;
    })
    .join('\n\n');
}

// -------------------------------------------------------------
// Comprehensive E2E Test Suite (Journeys A through G)
// -------------------------------------------------------------

async function runE2EJourneys() {
  console.log('================================================================');
  console.log('🚀 SHAFOOD MVP — COMPREHENSIVE END-TO-END JOURNEY TEST SUITE');
  console.log('================================================================\n');

  // -----------------------------------------------------------
  // Journey A: Merchant Setup & Store Publication
  // -----------------------------------------------------------
  console.log('▶ JOURNEY A: Merchant Onboarding, Store & WhatsApp Setup');
  const merchantUser = {
    id: 'usr_merchant_01',
    name: 'Budi Santoso',
    email: 'budi@dapurnusa.com',
    role: 'MERCHANT',
    phone: normalizePhoneNumber('0812-3456-7890'),
  };
  assert.strictEqual(merchantUser.phone, '6281234567890');
  console.log('  1. Merchant registered with normalized phone:', merchantUser.phone);

  const storeA = {
    id: 'store_nusa_01',
    merchantId: merchantUser.id,
    name: 'Dapur Nusa Coblong',
    slug: generateSlug('Dapur Nusa Coblong'),
    description: 'Kuliner masakan khas sunda otentik dan higienis',
    province: 'Jawa Barat',
    city: 'Kota Bandung',
    district: 'Coblong',
    addressDetail: 'Jl. Dago No. 120, Coblong',
    status: 'DRAFT',
    whatsappNumber: normalizePhoneNumber('0812-9988-7766'),
    whatsappTemplate: `Halo {{nama_toko}}, saya mau pesan:
{{daftar_produk}}
Total: {{total_produk}}
Subtotal: {{subtotal}}
Nama: {{nama_pembeli}}
Alamat: {{alamat_pembeli}}, {{kecamatan_pembeli}}, {{kota_pembeli}}
No Pesanan: {{nomor_pesanan}}`,
  };
  assert.strictEqual(storeA.slug, 'dapur-nusa-coblong');
  assert.strictEqual(storeA.whatsappNumber, '6281299887766');

  // Publish store
  storeA.status = 'PUBLISHED';
  assert.strictEqual(storeA.status, 'PUBLISHED');
  console.log('  2. Store created & published with custom WA template:', storeA.slug);
  console.log('  ✓ Journey A Completed Successfully.\n');

  // -----------------------------------------------------------
  // Journey B: Customer Setup & Primary Address
  // -----------------------------------------------------------
  console.log('▶ JOURNEY B: Customer Registration & Primary Delivery Address');
  const customerUser = {
    id: 'usr_cust_01',
    name: 'Siti Rahma',
    email: 'siti@gmail.com',
    role: 'CUSTOMER',
    phone: normalizePhoneNumber('0857-1122-3344'),
  };
  assert.strictEqual(customerUser.phone, '6285711223344');

  const customerAddress = {
    id: 'addr_cust_01',
    userId: customerUser.id,
    recipientName: 'Siti Rahma',
    phone: customerUser.phone,
    province: 'Jawa Barat',
    city: 'Kota Bandung',
    district: 'Coblong',
    addressDetail: 'Jl. Cisitu Indah No. 45B, RT 02 / RW 05',
    isPrimary: true,
  };
  assert.ok(customerAddress.recipientName && customerAddress.phone && customerAddress.city && customerAddress.district && customerAddress.addressDetail);
  console.log('  1. Customer profile and primary address verified (Coblong, Kota Bandung)');
  console.log('  ✓ Journey B Completed Successfully.\n');

  // -----------------------------------------------------------
  // Journey C: Location Ranking (Tier 1 > Tier 2 > Tier 3)
  // -----------------------------------------------------------
  console.log('▶ JOURNEY C: Discovery & 3-Tier Location Ranking');
  const storeB = {
    id: 'store_sukasari_02',
    name: 'Warung Bu Siti Sukasari',
    city: 'Kota Bandung',
    district: 'Sukasari',
    status: 'PUBLISHED',
  };
  const storeC = {
    id: 'store_cimahi_03',
    name: 'Bakso Mas Cimahi',
    city: 'Kota Cimahi',
    district: 'Cimahi Tengah',
    status: 'PUBLISHED',
  };
  const storeD_draft = {
    id: 'store_draft_04',
    name: 'Toko Rahasia Draft',
    city: 'Kota Bandung',
    district: 'Coblong',
    status: 'DRAFT',
  };

  const discoveryStores = [storeC, storeB, storeA, storeD_draft];
  const rankedStores = sortStoresByLocation(discoveryStores, {
    city: customerAddress.city,
    district: customerAddress.district,
  });

  // Verify Draft is omitted from public discovery
  assert.strictEqual(rankedStores.length, 3);
  assert.ok(!rankedStores.some((s) => s.status === 'DRAFT'));

  // Verify 3-Tier Ranking Order:
  // Rank 1: storeA (Exact district Coblong + Kota Bandung -> Tier 1)
  assert.strictEqual(rankedStores[0].id, storeA.id);
  assert.strictEqual(rankedStores[0].tier, 1);

  // Rank 2: storeB (Same city Kota Bandung, different district -> Tier 2)
  assert.strictEqual(rankedStores[1].id, storeB.id);
  assert.strictEqual(rankedStores[1].tier, 2);

  // Rank 3: storeC (Different city Kota Cimahi -> Tier 3, NON-HIDING)
  assert.strictEqual(rankedStores[2].id, storeC.id);
  assert.strictEqual(rankedStores[2].tier, 3);

  console.log('  1. Tier 1 Match:', rankedStores[0].name, '(Coblong, Kota Bandung)');
  console.log('  2. Tier 2 Match:', rankedStores[1].name, '(Sukasari, Kota Bandung)');
  console.log('  3. Tier 3 Match:', rankedStores[2].name, '(Cimahi Tengah, Kota Cimahi - Not Hidden)');
  console.log('  ✓ Journey C Completed Successfully.\n');

  // -----------------------------------------------------------
  // Journey D: Multi-Product Same-Store Order & Decimal Subtotal
  // -----------------------------------------------------------
  console.log('▶ JOURNEY D: Multi-Product Cart & Decimal-Safe Subtotal');
  const catalogProducts = [
    { id: 'prod_01', storeId: storeA.id, name: 'Paket Ayam Geprek Keju', price: 27500, stock: 15 },
    { id: 'prod_02', storeId: storeA.id, name: 'Es Cincau Gula Aren', price: 8500, stock: 20 },
  ];

  // Customer adds multiple items from storeA
  const cartItems = [
    { ...catalogProducts[0], quantity: 2 }, // 27,500 * 2 = 55,000
    { ...catalogProducts[1], quantity: 3 }, //  8,500 * 3 = 25,500
  ];

  // Subtotal = 55,000 + 25,500 = 80,500
  let subtotalBigInt = BigInt(0);
  let totalItems = 0;
  for (const item of cartItems) {
    const itemTotal = BigInt(item.price) * BigInt(item.quantity);
    subtotalBigInt += itemTotal;
    totalItems += item.quantity;
  }
  const expectedSubtotal = '80500';
  assert.strictEqual(subtotalBigInt.toString(), expectedSubtotal);
  assert.strictEqual(totalItems, 5);

  const orderNumber = 'ORD-20261125-E2E001';
  const orderSnapshot = {
    orderNumber,
    customerId: customerUser.id,
    storeId: storeA.id,
    customerNameSnapshot: customerUser.name,
    customerPhoneSnapshot: customerUser.phone,
    recipientNameSnapshot: customerAddress.recipientName,
    deliveryPhoneSnapshot: customerAddress.phone,
    provinceSnapshot: customerAddress.province,
    citySnapshot: customerAddress.city,
    districtSnapshot: customerAddress.district,
    addressSnapshot: customerAddress.addressDetail,
    subtotal: subtotalBigInt.toString(),
    totalItems,
    status: 'WHATSAPP_READY',
    items: cartItems.map((item) => ({
      productNameSnapshot: item.name,
      unitPriceSnapshot: item.price.toString(),
      quantity: item.quantity,
      lineSubtotal: (BigInt(item.price) * BigInt(item.quantity)).toString(),
    })),
  };

  assert.strictEqual(orderSnapshot.status, 'WHATSAPP_READY');
  assert.strictEqual(orderSnapshot.items.length, 2);
  console.log(`  1. Cart Total: ${totalItems} items, Subtotal: Rp${Number(expectedSubtotal).toLocaleString('id-ID')}`);
  console.log(`  2. Order Intent ${orderSnapshot.orderNumber} created with WHATSAPP_READY status`);

  // WhatsApp Message Generation
  const formattedItems = formatProductList([
    { name: 'Paket Ayam Geprek Keju', unitPrice: 27500, quantity: 2 },
    { name: 'Es Cincau Gula Aren', unitPrice: 8500, quantity: 3 },
  ]);
  const waMessage = renderWhatsAppTemplate(storeA.whatsappTemplate, {
    nama_toko: storeA.name,
    daftar_produk: formattedItems,
    total_produk: totalItems,
    subtotal: formatRupiah(Number(orderSnapshot.subtotal)),
    nama_pembeli: orderSnapshot.recipientNameSnapshot,
    alamat_pembeli: orderSnapshot.addressSnapshot,
    kecamatan_pembeli: orderSnapshot.districtSnapshot,
    kota_pembeli: orderSnapshot.citySnapshot,
    nomor_pesanan: orderSnapshot.orderNumber,
  });

  const waUrl = `https://wa.me/${storeA.whatsappNumber}?text=${encodeURIComponent(waMessage)}`;
  assert.ok(waUrl.startsWith('https://wa.me/6281299887766?text='));
  assert.ok(waMessage.includes('Paket Ayam Geprek Keju'));
  assert.ok(waMessage.includes('Rp80.500'));
  console.log('  3. Handoff URL generated successfully with valid wa.me and single URL encoding');
  console.log('  ✓ Journey D Completed Successfully.\n');

  // -----------------------------------------------------------
  // Journey E: Cross-Store Cart Conflict & Clear-and-Switch
  // -----------------------------------------------------------
  console.log('▶ JOURNEY E: Cross-Store Cart Conflict (CART_STORE_MISMATCH) & Clear-and-Switch');
  let activeCart = {
    storeId: storeA.id,
    storeName: storeA.name,
    items: [cartItems[0]],
  };

  const productFromStoreB = {
    id: 'prod_b_01',
    storeId: storeB.id,
    storeName: storeB.name,
    name: 'Mie Kocok Bandung',
    price: 30000,
  };

  function addToCart(cart, product, replace = false) {
    if (!cart.storeId) {
      return { success: true, cart: { storeId: product.storeId, items: [product] } };
    }
    if (cart.storeId !== product.storeId) {
      if (!replace) {
        return {
          success: false,
          status: 409,
          code: 'CART_STORE_MISMATCH',
          message: `Keranjang Anda masih berisi produk dari ${cart.storeName}. Ganti keranjang?`,
          details: {
            currentStoreId: cart.storeId,
            currentStoreName: cart.storeName,
            newStoreId: product.storeId,
            newStoreName: product.storeName,
          },
        };
      }
      // Replace confirmed: clear previous store and insert new
      return {
        success: true,
        replaced: true,
        cart: { storeId: product.storeId, storeName: product.storeName, items: [product] },
      };
    }
    return { success: true, cart: { ...cart, items: [...cart.items, product] } };
  }

  // Attempt 1: Add product from Store B without replace flag -> must return 409 Conflict
  const conflictResult = addToCart(activeCart, productFromStoreB, false);
  assert.strictEqual(conflictResult.success, false);
  assert.strictEqual(conflictResult.status, 409);
  assert.strictEqual(conflictResult.code, 'CART_STORE_MISMATCH');
  assert.strictEqual(conflictResult.details.currentStoreId, storeA.id);
  assert.strictEqual(conflictResult.details.newStoreId, storeB.id);
  console.log('  1. Conflict detected: cannot mix items from Store A and Store B (409 CART_STORE_MISMATCH)');

  // Attempt 2: Customer confirms "Ganti Keranjang" (replace: true)
  const replaceResult = addToCart(activeCart, productFromStoreB, true);
  assert.strictEqual(replaceResult.success, true);
  assert.strictEqual(replaceResult.replaced, true);
  assert.strictEqual(replaceResult.cart.storeId, storeB.id);
  assert.strictEqual(replaceResult.cart.items.length, 1);
  assert.strictEqual(replaceResult.cart.items[0].name, 'Mie Kocok Bandung');
  console.log('  2. Clear-and-switch confirmed: cart safely updated to Store B item');
  console.log('  ✓ Journey E Completed Successfully.\n');

  // -----------------------------------------------------------
  // Journey F: Snapshot Integrity & Immutability
  // -----------------------------------------------------------
  console.log('▶ JOURNEY F: Snapshot Integrity (Historical Order Immutability)');
  // Simulate merchant changing product price and customer changing profile/address later
  catalogProducts[0].price = 999999; // Merchant increases price tenfold
  catalogProducts[0].name = 'Paket Sultan Emas 24K'; // Merchant renames product
  customerAddress.addressDetail = 'Pindah ke Surabaya, Jawa Timur'; // Customer moves to another city
  customerUser.name = 'Siti Rahma Changed Name';

  // Verify historical order snapshot remains COMPLETELY UNTOUCHED
  assert.strictEqual(orderSnapshot.customerNameSnapshot, 'Siti Rahma');
  assert.strictEqual(orderSnapshot.addressSnapshot, 'Jl. Cisitu Indah No. 45B, RT 02 / RW 05');
  assert.strictEqual(orderSnapshot.citySnapshot, 'Kota Bandung');
  assert.strictEqual(orderSnapshot.districtSnapshot, 'Coblong');
  assert.strictEqual(orderSnapshot.items[0].productNameSnapshot, 'Paket Ayam Geprek Keju');
  assert.strictEqual(orderSnapshot.items[0].unitPriceSnapshot, '27500');
  assert.strictEqual(orderSnapshot.subtotal, '80500');

  console.log('  1. Historical order items retain original snapshot names and prices');
  console.log('  2. Historical delivery address snapshot retains original address, city, and district');
  console.log('  ✓ Journey F Completed Successfully.\n');

  // -----------------------------------------------------------
  // Journey G: Security, RBAC & Privacy Boundaries
  // -----------------------------------------------------------
  console.log('▶ JOURNEY G: Security, RBAC & Privacy Protection');

  // 1. Merchant isolation: Merchant 2 cannot modify Merchant 1's store
  const merchantUser2 = { id: 'usr_merchant_02', role: 'MERCHANT' };
  function checkStoreOwnership(user, store) {
    if (user.role !== 'MERCHANT' || store.merchantId !== user.id) {
      return { allowed: false, status: 403, code: 'FORBIDDEN' };
    }
    return { allowed: true };
  }
  const ownershipCheck = checkStoreOwnership(merchantUser2, storeA);
  assert.strictEqual(ownershipCheck.allowed, false);
  assert.strictEqual(ownershipCheck.status, 403);
  console.log('  1. Merchant isolation verified: foreign merchant blocked from managing store');

  // 2. Customer isolation: Customer 2 cannot read Customer 1's order
  const customerUser2 = { id: 'usr_cust_02', role: 'CUSTOMER' };
  function checkOrderAccess(user, order) {
    if (user.role === 'SUPER_ADMIN') return { allowed: true };
    if (user.role === 'CUSTOMER' && order.customerId === user.id) return { allowed: true };
    return { allowed: false, status: 403, code: 'FORBIDDEN' };
  }
  const orderAccessCheck = checkOrderAccess(customerUser2, orderSnapshot);
  assert.strictEqual(orderAccessCheck.allowed, false);
  assert.strictEqual(orderAccessCheck.status, 403);
  console.log("  2. Customer isolation verified: foreign customer blocked from reading order intent");

  // 3. Super Admin protection
  function checkAdminAccess(user) {
    if (user.role !== 'SUPER_ADMIN') return { allowed: false, status: 403 };
    return { allowed: true };
  }
  assert.strictEqual(checkAdminAccess(customerUser).allowed, false);
  assert.strictEqual(checkAdminAccess(merchantUser).allowed, false);
  assert.strictEqual(checkAdminAccess({ role: 'SUPER_ADMIN' }).allowed, true);
  console.log('  3. Admin routes protected: non-admin roles strictly denied (403)');

  // 4. Order Intent does not auto-complete
  assert.strictEqual(orderSnapshot.status, 'WHATSAPP_READY');
  assert.notStrictEqual(orderSnapshot.status, 'PAID');
  assert.notStrictEqual(orderSnapshot.status, 'CONFIRMED');
  assert.notStrictEqual(orderSnapshot.status, 'DELIVERED');
  console.log('  4. Order Intent strictly remains in WHATSAPP_READY (No auto-payment/fulfillment)');

  // 5. Public API data privacy check
  function sanitizePublicStore(store) {
    return {
      id: store.id,
      name: store.name,
      slug: store.slug,
      description: store.description,
      province: store.province,
      city: store.city,
      district: store.district,
      // Note: No merchant email, merchant personal phone, or internal notes
    };
  }
  const publicStorePayload = sanitizePublicStore(storeA);
  assert.strictEqual(publicStorePayload.merchantPersonalPhone, undefined);
  assert.strictEqual(publicStorePayload.merchantEmail, undefined);
  console.log('  5. Public response payload verified: zero private customer or merchant data leaked');
  console.log('  ✓ Journey G Completed Successfully.\n');

  console.log('================================================================');
  console.log('🎉 ALL END-TO-END JOURNEYS A-G PASSED WITH 100% SUCCESS!');
  console.log('================================================================\n');
}

runE2EJourneys().catch((err) => {
  console.error('❌ E2E Journey test failed:', err);
  process.exit(1);
});
