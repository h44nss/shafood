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
import Grid from '@mui/material/Grid';
import Chip from '@mui/material/Chip';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import CircularProgress from '@mui/material/CircularProgress';
import StorefrontIcon from '@mui/icons-material/Storefront';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import RestaurantMenuIcon from '@mui/icons-material/RestaurantMenu';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import PauseCircleIcon from '@mui/icons-material/PauseCircle';
import EditIcon from '@mui/icons-material/Edit';
import PersonIcon from '@mui/icons-material/Person';
import ProfileMenu from '@/components/ProfileMenu';

interface StoreData {
  id: string;
  name: string;
  slug: string;
  province: string;
  city: string;
  district: string;
  fullAddress: string;
  status: 'DRAFT' | 'PUBLISHED' | 'PAUSED' | 'SUSPENDED';
  whatsappSetting?: {
    whatsappNumber: string;
    isActive: boolean;
  };
  _count?: {
    products: number;
  };
}

export default function MerchantDashboard() {
  const router = useRouter();
  const [store, setStore] = useState<StoreData | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const fetchStore = async () => {
    const token = localStorage.getItem('shafood_token');
    if (!token) {
      router.push('/auth/login');
      return;
    }

    try {
      const res = await fetch('/api/v1/merchant/store', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json().catch(() => null);

      if (res.ok && json?.success) {
        setStore(json.data);
      } else if (res.status === 401) {
        router.push('/auth/login');
      } else if (res.status === 404) {
        // Store not created yet, redirect to store setup
        router.push('/merchant/store');
      } else {
        setError(json?.error?.message || 'Gagal memuat profil toko');
      }
    } catch {
      setError('Gagal menghubungi server');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStore();
  }, []);

  const handleToggleStatus = async () => {
    if (!store) return;
    setUpdatingStatus(true);
    setError(null);
    setSuccess(null);

    const token = localStorage.getItem('shafood_token');
    if (!token) {
      router.push('/auth/login');
      return;
    }
    // DRAFT → PUBLISHED, PUBLISHED → PAUSED, PAUSED → PUBLISHED
    const newStatus = store.status === 'PUBLISHED' ? 'PAUSED' : 'PUBLISHED';

    try {
      const res = await fetch('/api/v1/merchant/store/status', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error?.message || 'Gagal mengubah status toko');
      } else {
        // Merge status update into existing store state to preserve _count and whatsappSetting
        setStore((prev) => prev ? { ...prev, status: json.data.status } : prev);
        setSuccess(
          newStatus === 'PUBLISHED'
            ? 'Toko berhasil dipublikasikan! Pelanggan sekarang dapat menemukan toko Anda.'
            : 'Toko berhasil dijeda sementara.'
        );
      }
    } catch {
      setError('Gagal menghubungi server');
    } finally {
      setUpdatingStatus(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', py: 4 }}>
      <Container maxWidth="lg">
        {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4, flexWrap: 'wrap', gap: 2 }}>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 800, fontSize: { xs: '1.5rem', sm: '2.125rem' } }}>
              Dashboard Merchant
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Kelola toko, lokasi, nomor WhatsApp, dan menu pesanan Anda
            </Typography>
          </Box>

          <Stack direction="row" spacing={1.5} alignItems="center">
            <Button variant="outlined" color="primary" onClick={() => router.push('/')}>
              Lihat Marketplace
            </Button>
            <ProfileMenu />
          </Stack>
        </Box>

        {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}
        {success && <Alert severity="success" sx={{ mb: 3 }}>{success}</Alert>}

        {store && (
          <Grid container spacing={3}>
            {/* Status Overview Card */}
            <Grid item xs={12}>
              <Card sx={{ p: 1 }}>
                <CardContent sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
                  <Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5 }}>
                      <Typography variant="h5" sx={{ fontWeight: 700 }}>
                        {store.name}
                      </Typography>
                      <Chip
                        label={
                          store.status === 'PUBLISHED'
                            ? 'Aktif (Publik)'
                            : store.status === 'PAUSED'
                            ? 'Dijeda'
                            : store.status === 'SUSPENDED'
                            ? 'Disuspensi Admin'
                            : 'Draft'
                        }
                        color={
                          store.status === 'PUBLISHED'
                            ? 'success'
                            : store.status === 'PAUSED'
                            ? 'warning'
                            : store.status === 'SUSPENDED'
                            ? 'error'
                            : 'default'
                        }
                        size="small"
                        sx={{ fontWeight: 700 }}
                      />
                    </Box>
                    <Typography variant="body2" color="text.secondary">
                      Lokasi: {store.district}, {store.city}, {store.province}
                    </Typography>
                  </Box>

                  <Button
                    variant="contained"
                    color={store.status === 'PUBLISHED' ? 'warning' : 'primary'}
                    startIcon={store.status === 'PUBLISHED' ? <PauseCircleIcon /> : <CheckCircleIcon />}
                    onClick={handleToggleStatus}
                    disabled={updatingStatus || store.status === 'SUSPENDED'}
                    sx={{ fontWeight: 700, width: { xs: '100%', sm: 'auto' } }}
                  >
                    {updatingStatus
                      ? 'Menyimpan...'
                      : store.status === 'SUSPENDED'
                      ? 'Toko Disuspensi'
                      : store.status === 'PUBLISHED'
                      ? 'Jeda Toko'
                      : 'Publikasikan Toko'}
                  </Button>
                </CardContent>
              </Card>
            </Grid>

            {/* Quick Actions */}
            <Grid item xs={12} sm={6} lg={3}>
              <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                <CardContent sx={{ flexGrow: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5, color: 'secondary.main' }}>
                    <PersonIcon fontSize="large" />
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>
                      Profil Penjual
                    </Typography>
                  </Box>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    Data akun pemilik usaha, nama pemilik, dan nomor HP kontak utama akun mitra.
                  </Typography>
                </CardContent>
                <Box sx={{ p: 2, pt: 0 }}>
                  <Button
                    variant="outlined"
                    color="secondary"
                    fullWidth
                    startIcon={<EditIcon />}
                    onClick={() => router.push('/merchant/profile')}
                  >
                    Kelola Profil Akun
                  </Button>
                </Box>
              </Card>
            </Grid>

            <Grid item xs={12} sm={6} lg={3}>
              <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                <CardContent sx={{ flexGrow: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5, color: 'primary.main' }}>
                    <StorefrontIcon fontSize="large" />
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>
                      Profil & Lokasi
                    </Typography>
                  </Box>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    Nama toko, deskripsi, alamat lengkap, kota, dan kecamatan untuk prioritas pencarian pelanggan.
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
                    Alamat: {store.fullAddress}
                  </Typography>
                </CardContent>
                <Box sx={{ p: 2, pt: 0 }}>
                  <Button
                    variant="outlined"
                    fullWidth
                    startIcon={<EditIcon />}
                    onClick={() => router.push('/merchant/store')}
                  >
                    Ubah Profil Toko
                  </Button>
                </Box>
              </Card>
            </Grid>

            <Grid item xs={12} sm={6} lg={3}>
              <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                <CardContent sx={{ flexGrow: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5, color: '#25D366' }}>
                    <WhatsAppIcon fontSize="large" />
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>
                      WhatsApp & Template
                    </Typography>
                  </Box>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    Nomor WhatsApp penerima order dan susunan format pesan otomatis saat pembeli checkout.
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
                    Nomor WA: {store.whatsappSetting?.whatsappNumber ? `+${store.whatsappSetting.whatsappNumber}` : 'Belum diisi'}
                  </Typography>
                </CardContent>
                <Box sx={{ p: 2, pt: 0 }}>
                  <Button
                    variant="outlined"
                    fullWidth
                    startIcon={<EditIcon />}
                    onClick={() => router.push('/merchant/whatsapp')}
                  >
                    Atur WhatsApp Order
                  </Button>
                </Box>
              </Card>
            </Grid>

            <Grid item xs={12} sm={6} lg={3}>
              <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                <CardContent sx={{ flexGrow: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5, color: 'secondary.main' }}>
                    <RestaurantMenuIcon fontSize="large" />
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>
                      Katalog Menu Produk
                    </Typography>
                  </Box>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    Kelola menu makanan, harga, ketersediaan stok, dan foto produk jualan Anda.
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
                    Total Produk: {store._count?.products || 0} menu
                  </Typography>
                </CardContent>
                <Box sx={{ p: 2, pt: 0 }}>
                  <Button
                    variant="outlined"
                    fullWidth
                    onClick={() => router.push('/merchant/products')}
                  >
                    Kelola Produk
                  </Button>
                </Box>
              </Card>
            </Grid>
          </Grid>
        )}
      </Container>
    </Box>
  );
}
