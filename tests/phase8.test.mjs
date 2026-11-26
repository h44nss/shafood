import assert from 'node:assert';

const SUPPORTED_TEMPLATE_VARIABLES = [
  '{{nama_toko}}',
  '{{nama_pembeli}}',
  '{{no_hp_pembeli}}',
  '{{alamat_pembeli}}',
  '{{kota_pembeli}}',
  '{{kecamatan_pembeli}}',
  '{{daftar_produk}}',
  '{{total_produk}}',
  '{{subtotal}}',
  '{{nomor_pesanan}}',
];

const DEFAULT_WHATSAPP_TEMPLATE = `Halo {{nama_toko}}, saya ingin memesan:

{{daftar_produk}}

Total produk: {{total_produk}}
Subtotal: {{subtotal}}

Data Pembeli:
Nama: {{nama_pembeli}}
No. HP: {{no_hp_pembeli}}
Alamat: {{alamat_pembeli}}
Kecamatan: {{kecamatan_pembeli}}
Kota: {{kota_pembeli}}

Nomor pesanan: {{nomor_pesanan}}

Mohon konfirmasi ketersediaan, ongkir, dan metode pembayaran. Terima kasih.`;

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

function renderWhatsAppMessage(template, params) {
  let result = template;
  for (const [key, value] of Object.entries(params)) {
    result = result.replaceAll(`{{${key}}}`, String(value ?? ''));
  }
  return result;
}

function buildWhatsAppUrl(normalizedPhone, text) {
  const encodedText = encodeURIComponent(text);
  return `https://wa.me/${normalizedPhone}?text=${encodedText}`;
}

async function runPhase8Tests() {
  console.log('🧪 Starting Phase 8 (WhatsApp Ordering Engine) tests...');

  // 1. Test Multi-Item Product List Formatting
  console.log('1. Testing product list multi-line formatting...');
  const items = [
    { name: 'Nasi Ayam Bakar Spesial', unitPrice: 25000, quantity: 2 },
    { name: 'Es Teh Manis Segar', unitPrice: 5000, quantity: 3 },
    { name: 'Sambal Terasi Ekstra', unitPrice: 4000, quantity: 1 },
  ];
  const formattedProducts = formatProductList(items);

  assert.strictEqual(formattedProducts.includes('1. Nasi Ayam Bakar Spesial\n   Rp25.000 × 2 = Rp50.000'), true);
  assert.strictEqual(formattedProducts.includes('2. Es Teh Manis Segar\n   Rp5.000 × 3 = Rp15.000'), true);
  assert.strictEqual(formattedProducts.includes('3. Sambal Terasi Ekstra\n   Rp4.000 × 1 = Rp4.000'), true);
  console.log('   ✓ Multi-item product list formatted with correct line numbers and Rupiah amounts');

  // 2. Test All 10 Supported Variables Render Cleanly
  console.log('2. Testing all 10 supported MVP variables in template render...');
  const params = {
    nama_toko: 'Dapur Nusa Bintaro',
    nama_pembeli: 'Alya Rahma',
    no_hp_pembeli: '6281234567890',
    alamat_pembeli: 'Jl. Kenanga No. 12, RT 02/04',
    kecamatan_pembeli: 'Pondok Aren',
    kota_pembeli: 'Tangerang Selatan',
    daftar_produk: formattedProducts,
    total_produk: '6 item',
    subtotal: 'Rp69.000',
    nomor_pesanan: 'SF-20261125-AB12',
  };

  const rendered = renderWhatsAppMessage(DEFAULT_WHATSAPP_TEMPLATE, params);

  // Ensure no unrendered {{...}} placeholders remain in output
  const leftoverMatches = rendered.match(/\{\{[^}]+\}\}/g);
  assert.strictEqual(leftoverMatches, null);

  assert.strictEqual(rendered.includes('Halo Dapur Nusa Bintaro'), true);
  assert.strictEqual(rendered.includes('Nama: Alya Rahma'), true);
  assert.strictEqual(rendered.includes('No. HP: 6281234567890'), true);
  assert.strictEqual(rendered.includes('Alamat: Jl. Kenanga No. 12, RT 02/04'), true);
  assert.strictEqual(rendered.includes('Kecamatan: Pondok Aren'), true);
  assert.strictEqual(rendered.includes('Kota: Tangerang Selatan'), true);
  assert.strictEqual(rendered.includes('Subtotal: Rp69.000'), true);
  assert.strictEqual(rendered.includes('Nomor pesanan: SF-20261125-AB12'), true);
  console.log('   ✓ All 10 variables resolved with zero unreplaced placeholders');

  // 3. Click-to-Chat URL Generation and Single Encoding
  console.log('3. Testing wa.me URL structure and proper URL encoding...');
  const phone = '6281234567890';
  const waUrl = buildWhatsAppUrl(phone, rendered);

  assert.strictEqual(waUrl.startsWith('https://wa.me/6281234567890?text='), true);
  assert.strictEqual(waUrl.includes('%0A'), true); // Newline encoded
  assert.strictEqual(waUrl.includes('Dapur%20Nusa%20Bintaro'), true); // Space encoded

  // Decode check: decoding once matches the original rendered message exactly
  const textParam = waUrl.split('?text=')[1];
  assert.strictEqual(decodeURIComponent(textParam), rendered);
  console.log('   ✓ wa.me URL properly encoded once without double-encoding');

  console.log('\n🎉 ALL PHASE 8 TESTS PASSED SUCCESSFULLY!\n');
}

runPhase8Tests().catch((err) => {
  console.error('❌ Phase 8 test failed:', err);
  process.exit(1);
});
