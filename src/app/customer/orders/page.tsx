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
import Alert from '@mui/material/Alert';
import CircularProgress from '@mui/material/CircularProgress';
import StorefrontIcon from '@mui/icons-material/Storefront';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import ShoppingBagIcon from '@mui/icons-material/ShoppingBag';
import ProfileMenu from '@/components/ProfileMenu';

interface OrderItemSnapshot {
  id: string;
  productNameSnapshot: string;
  quantity: number;
}

interface OrderHistoryItem {
  id: string;
  orderNumber: string;
  status: string;
  subtotal: string;
  whatsappNumberSnapshot: string;
  createdAt: string;
  store: {
    id: string;
    name: string;
    slug: string;
  };
  items: OrderItemSnapshot[];
}

export default function CustomerOrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<OrderHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchOrders = async () => {
      const token = localStorage.getItem('shafood_token');
      if (!token) {
        router.push('/auth/login');
        return;
      }

      try {
        const res = await fetch('/api/v1/customer/order-intents', {
          headers: { Authorization: `Bearer ${token}` },
        });

        const json = await res.json();
        if (res.ok && json.success) {
          setOrders(json.data);
        } else if (res.status === 401) {
          router.push('/auth/login');
        } else {
          setError(json.error?.message || 'Gagal memuat riwayat pesanan');
        }
      } catch {
        setError('Gagal menghubungi server');
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, [router]);

  const formatRupiah = (val: string | number) => {
    const num = parseFloat(String(val));
    return isNaN(num)
      ? 'Rp0'
      : new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Jakarta',
    });
  };

  if (loading) {
    return (
      <Box sx={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', py: 5 }}>
      <Container maxWidth="md">
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 1 }}>
          <Button
            startIcon={<ArrowBackIcon />}
            onClick={() => router.push('/')}
          >
            Kembali ke Marketplace
          </Button>
          <ProfileMenu />
        </Box>

        <Box sx={{ mb: 4 }}>
          <Typography variant="h4" sx={{ fontWeight: 800, fontSize: { xs: '1.5rem', sm: '2.125rem' } }}>
            Riwayat Pesanan Saya
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Daftar pesanan kuliner yang telah Anda buat ke toko UMKM via WhatsApp
          </Typography>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        {!error && orders.length === 0 ? (
          <Card sx={{ p: 5, textAlign: 'center' }}>
            <ShoppingBagIcon sx={{ fontSize: 56, color: 'text.secondary', opacity: 0.4, mb: 1.5 }} />
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              Belum Ada Riwayat Pesanan
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: 2.5 }}>
              Anda belum pernah melakukan pemesanan. Jelajahi aneka kuliner lezat di marketplace kami!
            </Typography>
            <Button variant="contained" color="primary" href="/" sx={{ fontWeight: 700 }}>
              Jelajahi Makanan Sekarang
            </Button>
          </Card>
        ) : (
          <Stack spacing={2.5}>
            {orders.map((ord) => (
              <Card key={ord.id} sx={{ transition: 'transform 0.2s', '&:hover': { transform: 'translateY(-2px)' } }}>
                <CardContent sx={{ p: 3 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1.5, flexWrap: 'wrap', gap: 1 }}>
                    <Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                        <StorefrontIcon fontSize="small" color="primary" />
                        <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
                          {ord.store.name}
                        </Typography>
                      </Box>
                      <Typography variant="caption" color="text.secondary">
                        {ord.orderNumber} • {formatDate(ord.createdAt)}
                      </Typography>
                    </Box>

                    <Chip
                      label="WhatsApp Ready"
                      color="success"
                      size="small"
                      sx={{ fontWeight: 700 }}
                    />
                  </Box>

                  <Box sx={{ my: 1.5, p: 1.5, bgcolor: '#F4F0EA', borderRadius: 2 }}>
                    <Typography variant="body2" color="text.secondary">
                      {ord.items.map((i) => `${i.productNameSnapshot} (${i.quantity}x)`).join(', ')}
                    </Typography>
                  </Box>

                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 2, flexWrap: 'wrap', gap: 1.5 }}>
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Total Subtotal
                      </Typography>
                      <Typography variant="subtitle1" sx={{ fontWeight: 800, color: 'primary.main' }}>
                        {formatRupiah(ord.subtotal)}
                      </Typography>
                    </Box>

                    <Button
                      variant="contained"
                      size="small"
                      startIcon={<WhatsAppIcon />}
                      href={`/customer/orders/${ord.id}`}
                      sx={{
                        bgcolor: '#25D366',
                        color: 'white',
                        fontWeight: 700,
                        '&:hover': { bgcolor: '#1ebc59' },
                      }}
                    >
                      Buka Rincian & WA
                    </Button>
                  </Box>
                </CardContent>
              </Card>
            ))}
          </Stack>
        )}
      </Container>
    </Box>
  );
}
