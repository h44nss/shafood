export const SUPPORTED_TEMPLATE_VARIABLES = [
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
] as const;

export type SupportedVariable = (typeof SUPPORTED_TEMPLATE_VARIABLES)[number];

export const DEFAULT_WHATSAPP_TEMPLATE = `Halo {{nama_toko}}, saya ingin memesan:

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

/**
 * Validates that template only uses supported variables and contains required items.
 */
export function validateTemplate(template: string): {
  valid: boolean;
  unknownVariables: string[];
} {
  const matches = template.match(/\{\{[^{}]*\}\}/g) || [];
  const unknownVariables: string[] = [];

  for (const match of matches) {
    if (!SUPPORTED_TEMPLATE_VARIABLES.includes(match as SupportedVariable)) {
      if (!unknownVariables.includes(match)) {
        unknownVariables.push(match);
      }
    }
  }

  // Detect malformed/unbalanced braces such as {{foo}bar}} or unclosed {{foo
  const withoutWellFormed = template.replace(/\{\{[^{}]*\}\}/g, '');
  if (withoutWellFormed.includes('{{') || withoutWellFormed.includes('}}')) {
    const malformed = withoutWellFormed.match(/\{\{[^\s]*|[^\s]*\}\}/g) || ['{{...}}'];
    for (const token of malformed) {
      if (!unknownVariables.includes(token)) {
        unknownVariables.push(token);
      }
    }
  }

  return {
    valid: unknownVariables.length === 0,
    unknownVariables,
  };
}

export interface OrderTemplateParams {
  nama_toko: string;
  nama_pembeli: string;
  no_hp_pembeli: string;
  alamat_pembeli: string;
  kecamatan_pembeli: string;
  kota_pembeli: string;
  daftar_produk: string;
  total_produk: string;
  subtotal: string;
  nomor_pesanan: string;
}

/**
 * Replaces all supported template variables with actual order snapshot data.
 */
export function renderWhatsAppMessage(
  template: string,
  params: OrderTemplateParams
): string {
  let result = template;
  for (const [key, value] of Object.entries(params)) {
    result = result.replaceAll(`{{${key}}}`, String(value ?? ''));
  }
  return result;
}

/**
 * Builds the wa.me Click-to-Chat URL
 */
export function buildWhatsAppUrl(normalizedPhone: string, text: string): string {
  const encodedText = encodeURIComponent(text);
  return `https://wa.me/${normalizedPhone}?text=${encodedText}`;
}
