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

function validateTemplate(template) {
  const matches = template.match(/\{\{[^}]+\}\}/g) || [];
  const unknownVariables = [];

  for (const match of matches) {
    if (!SUPPORTED_TEMPLATE_VARIABLES.includes(match)) {
      if (!unknownVariables.includes(match)) {
        unknownVariables.push(match);
      }
    }
  }

  return {
    valid: unknownVariables.length === 0,
    unknownVariables,
  };
}

function buildWhatsAppUrl(normalizedPhone, text) {
  const encodedText = encodeURIComponent(text);
  return `https://wa.me/${normalizedPhone}?text=${encodedText}`;
}

function slugify(text) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w-]+/g, '')
    .replace(/--+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
}

async function runPhase3Tests() {
  console.log('🧪 Starting Phase 3 (Merchant Onboarding & WhatsApp) tests...');

  // 1. Slug Generation
  console.log('1. Testing slug generation...');
  assert.strictEqual(slugify('Dapur Nusa & Sambal'), 'dapur-nusa--sambal'.replace(/--+/g, '-'));
  assert.strictEqual(slugify('   Warung Kopi Mantap 123!  '), 'warung-kopi-mantap-123');
  assert.strictEqual(slugify('Mie Ayam Bakso Spesial'), 'mie-ayam-bakso-spesial');
  console.log('   ✓ Slug generation passed');

  // 2. WhatsApp Template Validation - Valid Template
  console.log('2. Testing WhatsApp template validation (valid)...');
  const validTemplate = `Halo {{nama_toko}}, saya {{nama_pembeli}} ingin memesan:
{{daftar_produk}}
Total: {{total_produk}}
Subtotal: {{subtotal}}
Alamat: {{alamat_pembeli}}, {{kecamatan_pembeli}}, {{kota_pembeli}}
No HP: {{no_hp_pembeli}}
Nomor Pesanan: {{nomor_pesanan}}`;

  const validResult = validateTemplate(validTemplate);
  assert.strictEqual(validResult.valid, true);
  assert.strictEqual(validResult.unknownVariables.length, 0);
  console.log('   ✓ Valid template accepted');

  // 3. WhatsApp Template Validation - Unknown Variables Rejected
  console.log('3. Testing WhatsApp template rejection of unknown variables...');
  const invalidTemplate = `Halo {{nama_toko}}, saya {{nama_pembeli}}.
Diskon: {{diskon_rahasia}}
Kurir: {{nama_kurir}}
Subtotal: {{subtotal}}`;

  const invalidResult = validateTemplate(invalidTemplate);
  assert.strictEqual(invalidResult.valid, false);
  assert.deepStrictEqual(invalidResult.unknownVariables, ['{{diskon_rahasia}}', '{{nama_kurir}}']);
  console.log('   ✓ Unknown variables correctly rejected');

  // 4. WhatsApp Click-to-Chat URL Generation
  console.log('4. Testing Click-to-Chat URL generation and single encoding...');
  const phone = '6281234567890';
  const text = 'Halo Dapur Nusa, saya ingin memesan:\n1. Nasi Goreng (Rp25.000)\nSubtotal: Rp25.000';
  const url = buildWhatsAppUrl(phone, text);

  assert.strictEqual(url.startsWith('https://wa.me/6281234567890?text='), true);
  assert.strictEqual(url.includes('Halo%20Dapur%20Nusa'), true);
  assert.strictEqual(url.includes('%0A'), true); // Newline encoding
  console.log('   ✓ WhatsApp Click-to-Chat URL correctly formed');

  console.log('\n🎉 ALL PHASE 3 TESTS PASSED SUCCESSFULLY!\n');
}

runPhase3Tests().catch((err) => {
  console.error('❌ Phase 3 test failed:', err);
  process.exit(1);
});
