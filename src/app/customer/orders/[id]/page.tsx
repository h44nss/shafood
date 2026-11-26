'use client';

import * as React from 'react';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Container from '@mui/material/Container';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';
import CircularProgress from '@mui/material/CircularProgress';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import StorefrontIcon from '@mui/icons-material/Storefront';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import ProfileMenu from '@/components/ProfileMenu';

interface OrderItemSnapshot {
  id: string;
  productNameSnapshot: string;
  unitPriceSnapshot: string;
  quantity: number;
  lineSubtotal: string;
}

interface OrderDetail {
  id: string;
  orderNumber: string;
  status: string;
  customerNameSnapshot: string;
  customerPhoneSnapshot: string;
  recipientNameSnapshot: string;
  deliveryPhoneSnapshot: string;
  provinceSnapshot: string;
  citySnapshot: string;
  districtSnapshot: string;
  addressSnapshot: string;
  subtotal: string;
  whatsappNumberSnapshot: string;
  templateSnapshot: string;
  messageSnapshot: string;
  whatsappUrl: string;
  createdAt: string;
  store: {
    id: string;
    name: string;
    slug: string;
  };
  items: OrderItemSnapshot[];
}

export default function OrderSummaryPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toastOpen, setToastOpen] = useState(false);

  useEffect(() => {
    const fetchOrder = async () => {
      const token = localStorage.getItem('shafood_token');
      if (!token) {
        router.push('/auth/login');
        return;
      }

      try {
        const res = await fetch(`/api/v1/customer/order-intents/${params.id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (res.status === 401) {
          router.push('/auth/login');
          return;
        }

        const json = await res.json().catch(() => null);
        if (res.ok && json?.success) {
          setOrder(json.data);
        } else {
          setError(json?.error?.message || 'Pesanan tidak ditemukan');
        }
      } catch {
        setError('Gagal memuat detail pesanan');
      } finally {
        setLoading(false);
      }
    };

    fetchOrder();
  }, [params.id, router]);

  const handleRecordWhatsAppOpened = () => {
    if (!order) return;
    const token = localStorage.getItem('shafood_token');
    if (!token) return;

    // Telemetry best-effort while native <a target="_blank"> handles opening WhatsApp reliably
    try {
      fetch(`/api/v1/customer/order-intents/${order.id}/whatsapp-opened`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        keepalive: true,
      }).catch(() => {});
    } catch {}
  };

  const handleCopyMessage = () => {
    if (!order) return;
    navigator.clipboard.writeText(order.messageSnapshot);
    setToastOpen(true);
  };

  const formatRupiah = (val: string | number) => {
    const num = parseFloat(String(val));
    return isNaN(num)
      ? 'Rp0'
      : new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num);
  };

  if (loading) {
    return (
      <Box sx={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error || !order) {
    return (
      <Container maxWidth="md" sx={{ py: 8, textAlign: 'center' }}>
        <Alert severity="error" sx={{ mb: 3 }}>
          {error || 'Pesanan tidak ditemukan'}
        </Alert>
        <Button startIcon={<ArrowBackIcon />} onClick={() => router.push('/')}>
          Kembali ke Beranda
        </Button>
      </Container>
    );
  }

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', py: 5 }}>
      <Container maxWidth="md">
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 1.5 }}>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            <Button
              size="small"
              startIcon={<ArrowBackIcon />}
              onClick={() => router.push('/')}
            >
              Marketplace
            </Button>
            <Button
              size="small"
              variant="outlined"
              onClick={() => router.push('/customer/orders')}
            >
              Semua Pesanan
            </Button>
          </Stack>
          <ProfileMenu />
        </Box>

        {/* Success Card */}
        <Card sx={{ mb: 3, border: '1px solid #16a34a' }}>
          <CardContent sx={{ p: { xs: 2.5, sm: 4 }, textAlign: 'center' }}>
            <Box
              sx={{
                width: 64,
                height: 64,
                borderRadius: '50%',
                bgcolor: '#dcfce7',
                color: '#16a34a',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                mx: 'auto',
                mb: 2,
              }}
            >
              <CheckCircleIcon sx={{ fontSize: 40 }} />
            </Box>

            <Typography variant="h5" sx={{ fontWeight: 800, mb: 0.5 }}>
              Pesanan Berhasil Disiapkan!
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Nomor Pesanan: <b>{order.orderNumber}</b>
            </Typography>

            <Chip
              label="Siap Dikirim ke WhatsApp"
              color="success"
              sx={{ fontWeight: 700, mb: 3 }}
            />

            <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 520, mx: 'auto', mb: 3 }}>
              Pesan rapi berisi daftar menu dan alamat Anda telah dibuat. Silakan klik tombol di bawah untuk membuka WhatsApp resmi penjual dan tekan <b>Kirim</b>.
            </Typography>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="center">
              <Button
                component="a"
                href={order.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                variant="contained"
                size="large"
                startIcon={<WhatsAppIcon />}
                endIcon={<OpenInNewIcon />}
                onClick={handleRecordWhatsAppOpened}
                sx={{
                  bgcolor: '#25D366',
                  color: 'white',
                  fontWeight: 700,
                  px: 4,
                  py: 1.5,
                  '&:hover': { bgcolor: '#1ebc59' },
                }}
              >
                Buka WhatsApp Penjual
              </Button>

              <Button
                variant="outlined"
                startIcon={<ContentCopyIcon />}
                onClick={handleCopyMessage}
                sx={{ px: 3 }}
              >
                Salin Teks Pesan
              </Button>
            </Stack>
          </CardContent>
        </Card>

        {/* Snapshot Details */}
        <Card sx={{ mb: 3 }}>
          <CardContent sx={{ p: { xs: 2.5, sm: 4 } }}>
            <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>
              Rincian Pesanan (Snapshot Permanen)
            </Typography>

            {/* Store & Destination */}
            <Stack spacing={2} sx={{ mb: 3 }}>
              <Box sx={{ p: 2, bgcolor: '#F4F0EA', borderRadius: 2.5, border: '1px solid #E7E2DA' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'primary.main', mb: 0.5 }}>
                  <StorefrontIcon fontSize="small" />
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    Toko: {order.store.name}
                  </Typography>
                </Box>
                <Typography variant="caption" color="text.secondary">
                  Nomor WhatsApp: +{order.whatsappNumberSnapshot}
                </Typography>
              </Box>

              <Box sx={{ p: 2, bgcolor: '#F4F0EA', borderRadius: 2.5, border: '1px solid #E7E2DA' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'secondary.main', mb: 0.5 }}>
                  <LocationOnIcon fontSize="small" />
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    Tujuan Pengiriman ({order.recipientNameSnapshot} — {order.deliveryPhoneSnapshot})
                  </Typography>
                </Box>
                <Typography variant="body2">
                  {order.addressSnapshot}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {order.districtSnapshot}, {order.citySnapshot}, {order.provinceSnapshot}
                </Typography>
              </Box>
            </Stack>

            <Divider sx={{ mb: 2 }} />

            {/* Menu Items */}
            <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5 }}>
              Daftar Menu:
            </Typography>
            <Stack spacing={1.5} sx={{ mb: 3 }}>
              {order.items.map((item) => (
                <Box key={item.id} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {item.productNameSnapshot}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {formatRupiah(item.unitPriceSnapshot)} × {item.quantity}
                    </Typography>
                  </Box>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    {formatRupiah(item.lineSubtotal)}
                  </Typography>
                </Box>
              ))}
            </Stack>

            <Divider sx={{ mb: 2 }} />

            {/* Subtotal */}
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>
                Subtotal
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 800, color: 'primary.main' }}>
                {formatRupiah(order.subtotal)}
              </Typography>
            </Box>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
              *Ongkos kirim disepakati secara langsung antara pembeli dan pedagang via WhatsApp.
            </Typography>
          </CardContent>
        </Card>

        {/* Message Preview */}
        <Card>
          <CardContent sx={{ p: { xs: 2.5, sm: 4 } }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
              Teks Pesan yang Dikirim ke WhatsApp:
            </Typography>
            <Box
              sx={{
                p: 2,
                bgcolor: '#F4F0EA',
                border: '1px solid #E7E2DA',
                borderRadius: 2.5,
                fontFamily: 'monospace',
                fontSize: '0.85rem',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                overflowWrap: 'anywhere',
                lineHeight: 1.6,
              }}
            >
              {order.messageSnapshot}
            </Box>
          </CardContent>
        </Card>

        <Snackbar
          open={toastOpen}
          autoHideDuration={3000}
          onClose={() => setToastOpen(false)}
          message="Teks pesan WhatsApp berhasil disalin ke clipboard!"
        />
      </Container>
    </Box>
  );
}
