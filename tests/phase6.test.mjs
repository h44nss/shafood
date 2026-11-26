import assert from 'node:assert';

function calculateLocationTier(storeCity, storeDistrict, targetCity, targetDistrict) {
  if (!targetCity) {
    return { tier: 3, label: 'Toko UMKM' };
  }

  const sCity = storeCity.trim().toLowerCase();
  const sDistrict = storeDistrict.trim().toLowerCase();
  const tCity = targetCity.trim().toLowerCase();
  const tDistrict = targetDistrict ? targetDistrict.trim().toLowerCase() : undefined;

  if (tDistrict && sCity === tCity && sDistrict === tDistrict) {
    return { tier: 1, label: 'Di Kecamatan Anda' };
  }

  if (sCity === tCity) {
    return { tier: 2, label: 'Satu Kota' };
  }

  return { tier: 3, label: 'Luar Kota' };
}

function rankStores(stores, targetCity, targetDistrict) {
  const ranked = stores.map((s) => {
    const loc = calculateLocationTier(s.city, s.district, targetCity, targetDistrict);
    return { ...s, tier: loc.tier, label: loc.label };
  });

  ranked.sort((a, b) => a.tier - b.tier);
  return ranked;
}

async function runPhase6Tests() {
  console.log('🧪 Starting Phase 6 (Location Discovery & Ranking) tests...');

  const customerCity = 'Tangerang Selatan';
  const customerDistrict = 'Pondok Aren';

  const stores = [
    { id: '1', name: 'Warung Bandung Juara', city: 'Bandung', district: 'Coblong' },
    { id: '2', name: 'Dapur Pondok Aren Asli', city: 'Tangerang Selatan', district: 'Pondok Aren' },
    { id: '3', name: 'Soto Ciputat Mantap', city: 'Tangerang Selatan', district: 'Ciputat' },
    { id: '4', name: 'Bakso Pamulang', city: 'Tangerang Selatan', district: 'Pamulang' },
    { id: '5', name: 'Gudeg Yogya Asli', city: 'Yogyakarta', district: 'Kraton' },
  ];

  // 1. Tier 1 Test (Exact Match)
  console.log('1. Testing exact district & city match (Tier 1)...');
  const t1 = calculateLocationTier('Tangerang Selatan', 'Pondok Aren', customerCity, customerDistrict);
  assert.strictEqual(t1.tier, 1);
  assert.strictEqual(t1.label, 'Di Kecamatan Anda');
  console.log('   ✓ Tier 1 exact match verified');

  // 2. Tier 2 Test (Same City, Different District)
  console.log('2. Testing same city match (Tier 2)...');
  const t2 = calculateLocationTier('Tangerang Selatan', 'Ciputat', customerCity, customerDistrict);
  assert.strictEqual(t2.tier, 2);
  assert.strictEqual(t2.label, 'Satu Kota');
  console.log('   ✓ Tier 2 same city verified');

  // 3. Tier 3 Test (Different City)
  console.log('3. Testing other active stores outside city (Tier 3)...');
  const t3 = calculateLocationTier('Bandung', 'Coblong', customerCity, customerDistrict);
  assert.strictEqual(t3.tier, 3);
  assert.strictEqual(t3.label, 'Luar Kota');
  console.log('   ✓ Tier 3 outside city verified');

  // 4. Ranking Order and Non-Hiding Policy
  console.log('4. Testing store ranking order and non-hiding visibility rule...');
  const ranked = rankStores(stores, customerCity, customerDistrict);

  // All 5 stores must be present (never hidden!)
  assert.strictEqual(ranked.length, 5);

  // Rank 1: Dapur Pondok Aren Asli (Tier 1)
  assert.strictEqual(ranked[0].name, 'Dapur Pondok Aren Asli');
  assert.strictEqual(ranked[0].tier, 1);

  // Rank 2 & 3: Ciputat and Pamulang (Tier 2)
  assert.strictEqual(ranked[1].tier, 2);
  assert.strictEqual(ranked[2].tier, 2);

  // Rank 4 & 5: Bandung and Yogya (Tier 3)
  assert.strictEqual(ranked[3].tier, 3);
  assert.strictEqual(ranked[4].tier, 3);

  console.log('   ✓ Ranking priority: Tier 1 > Tier 2 > Tier 3 verified');
  console.log('   ✓ All eligible stores remain discoverable (no hidden stores)');

  // 5. Haversine Distance Calculation & Within-Reach Check
  console.log('5. Testing Haversine distance & within-reach recommendation...');
  function calculateHaversineKm(lat1, lng1, lat2, lng2) {
    const R = 6371;
    const toRad = (d) => (d * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
  }

  // Bintaro Pondok Aren (-6.274, 106.716) to nearby BSD (-6.298, 106.666) ~ 6.1 km (within 10 km reach)
  const nearKm = calculateHaversineKm(-6.274, 106.716, -6.298, 106.666);
  assert.ok(nearKm > 4 && nearKm < 8, `Expected ~6 km, got ${nearKm}`);
  assert.strictEqual(nearKm <= 10, true);

  // Bintaro (-6.274, 106.716) to Bandung (-6.917, 107.619) ~ 123 km (outside 10 km reach)
  const farKm = calculateHaversineKm(-6.274, 106.716, -6.917, 107.619);
  assert.ok(farKm > 100 && farKm < 140, `Expected ~123 km, got ${farKm}`);
  assert.strictEqual(farKm <= 10, false);
  console.log(`   ✓ Haversine distance verified (near: ${nearKm} km, far: ${farKm} km)`);

  console.log('\n🎉 ALL PHASE 6 TESTS PASSED SUCCESSFULLY!\n');
}

runPhase6Tests().catch((err) => {
  console.error('❌ Phase 6 test failed:', err);
  process.exit(1);
});
