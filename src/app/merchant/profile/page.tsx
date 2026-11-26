'use client';

import * as React from 'react';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Container from '@mui/material/Container';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import CircularProgress from '@mui/material/CircularProgress';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import PersonIcon from '@mui/icons-material/Person';
import StorefrontIcon from '@mui/icons-material/Storefront';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import RestaurantMenuIcon from '@mui/icons-material/RestaurantMenu';
import ProfileMenu from '@/components/ProfileMenu';
import { validatePhoneField, validateRequiredLength } from '@/lib/form-validation';

interface MerchantProfileData {
  id: string;
  name: string;
  email: string;
  role: string;
  status: 'PENDING' | 'ACTIVE' | 'SUSPENDED';
  ownerName: string;
  phone: string;
  createdAt?: string;
  store?: {
    id: string;
    name: string;
    slug: string;
    status: string;
  } | null;
}

export default function MerchantProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [profile, setProfile] = useState<MerchantProfileData | null>(null);

  const [form, setForm] = useState({
    name: '',
    ownerName: '',
    email: '',
    phone: '',
  });
  const [initialForm, setInitialForm] = useState({
    name: '',
    ownerName: '',
    phone: '',
  });
  const [touched, setTouched] = useState({
    name: false,
    ownerName: false,
    phone: false,
  });

  useEffect(() => {
    const fetchProfile = async () => {
      const token = localStorage.getItem('shafood_token');
      if (!token) {
        router.push('/auth/login');
        return;
      }

      try {
        const res = await fetch('/api/v1/merchant/profile', {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (res.status === 401) {
          router.push('/auth/login');
          return;
        }

        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.success) {
          setError(json?.error?.message || 'Gagal memuat profil penjual');
          return;
        }

        const data: MerchantProfileData = json.data;
        setProfile(data);
        const loaded = {
          name: data.name || '',
          ownerName: data.ownerName || '',
          email: data.email || '',
          phone: data.phone || '',
        };
        setForm(loaded);
        setInitialForm({
          name: loaded.name,
          ownerName: loaded.ownerName,
          phone: loaded.phone,
        });
      } catch {
        setError('Gagal menghubungi server');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [router]);

  const fieldErrors = {
    name: validateRequiredLength(form.name, 'Nama akun/usaha', 2, 120),
    ownerName: validateRequiredLength(form.ownerName, 'Nama pemilik', 2, 120),
    phone: validatePhoneField(form.phone),
  };
  const isFormValid = !fieldErrors.name && !fieldErrors.ownerName && !fieldErrors.phone;
  const isDirty =
    form.name !== initialForm.name ||
    form.ownerName !== initialForm.ownerName ||
    form.phone !== initialForm.phone;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ name: true, ownerName: true, phone: true });
    if (!isFormValid || !isDirty) return;

    const token = localStorage.getItem('shafood_token');
    if (!token) {
      router.push('/auth/login');
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch('/api/v1/merchant/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: form.name.trim(),
          ownerName: form.ownerName.trim(),
          phone: form.phone.trim(),
        }),
      });

      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setError(json?.error?.message || 'Gagal memperbarui profil penjual');
      } else {
        const nextSaved = {
          name: json.data.name,
          ownerName: json.data.ownerName,
          phone: json.data.phone,
        };
        setForm((prev) => ({ ...prev, ...nextSaved }));
        setInitialForm(nextSaved);
        try {
          const cached = JSON.parse(localStorage.getItem('shafood_user') || '{}');
          localStorage.setItem('shafood_user', JSON.stringify({ ...cached, name: nextSaved.name }));
          window.dispatchEvent(new Event('storage'));
        } catch {}
        setSuccess('Profil akun penjual berhasil diperbarui!');
      }
    } catch {
      setError('Gagal menghubungi server');
    } finally {
      setSaving(false);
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
      <Container maxWidth="md">
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1, mb: 3 }}>
          <Button
            startIcon={<ArrowBackIcon />}
            onClick={() => router.push('/merchant/dashboard')}
          >
            Kembali ke Dashboard
          </Button>
          <ProfileMenu />
        </Box>

        <Box sx={{ mb: 4 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
            <Typography variant="h4" sx={{ fontWeight: 800, fontSize: { xs: '1.5rem', sm: '2.125rem' } }}>
              Profil Akun Penjual
            </Typography>
            {profile && (
              <Chip
                size="small"
                label={profile.status === 'ACTIVE' ? 'Akun Aktif' : profile.status}
                color={profile.status === 'ACTIVE' ? 'success' : profile.status === 'PENDING' ? 'warning' : 'error'}
                sx={{ fontWeight: 700 }}
              />
            )}
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Kelola data akun, nama pemilik usaha, dan kontak utama Anda sebagai mitra UMKM ShaFood
          </Typography>
        </Box>

        {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}
        {success && <Alert severity="success" sx={{ mb: 3 }}>{success}</Alert>}

        <Stack spacing={3}>
          <Card>
            <CardContent sx={{ p: { xs: 2.5, sm: 4 } }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1, color: 'secondary.main' }}>
                <PersonIcon />
                <Typography variant="h6" sx={{ fontWeight: 700, color: 'text.primary' }}>
                  Data Akun &amp; Pemilik Usaha
                </Typography>
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                Informasi identitas pemilik yang terdaftar pada akun mitra ShaFood
              </Typography>

              <Box component="form" onSubmit={handleSubmit} noValidate>
                <Stack spacing={2.5}>
                  <TextField
                    label="Nama Akun / Usaha"
                    type="text"
                    required
                    fullWidth
                    value={form.name}
                    onChange={(e) => {
                      setSuccess(null);
                      setForm({ ...form, name: e.target.value });
                    }}
                    onBlur={() => setTouched((p) => ({ ...p, name: true }))}
                    error={touched.name && Boolean(fieldErrors.name)}
                    helperText={touched.name && fieldErrors.name ? fieldErrors.name : 'Minimal 2 karakter'}
                    inputProps={{ maxLength: 120 }}
                  />

                  <TextField
                    label="Nama Pemilik"
                    type="text"
                    required
                    fullWidth
                    value={form.ownerName}
                    onChange={(e) => {
                      setSuccess(null);
                      setForm({ ...form, ownerName: e.target.value });
                    }}
                    onBlur={() => setTouched((p) => ({ ...p, ownerName: true }))}
                    error={touched.ownerName && Boolean(fieldErrors.ownerName)}
                    helperText={
                      touched.ownerName && fieldErrors.ownerName ? fieldErrors.ownerName : 'Minimal 2 karakter'
                    }
                    inputProps={{ maxLength: 120 }}
                  />

                  <TextField
                    label="Email Akun"
                    type="email"
                    disabled
                    fullWidth
                    value={form.email}
                    helperText="Email akun tidak dapat diubah"
                  />

                  <TextField
                    label="Nomor HP / WhatsApp Pemilik"
                    type="tel"
                    required
                    fullWidth
                    value={form.phone}
                    onChange={(e) => {
                      setSuccess(null);
                      setForm({ ...form, phone: e.target.value });
                    }}
                    onBlur={() => setTouched((p) => ({ ...p, phone: true }))}
                    error={touched.phone && Boolean(fieldErrors.phone)}
                    helperText={
                      touched.phone && fieldErrors.phone
                        ? fieldErrors.phone
                        : 'Format 08... atau 628... (10–15 digit)'
                    }
                    inputProps={{ inputMode: 'tel', maxLength: 20 }}
                  />

                  <Box>
                    <Button
                      type="submit"
                      variant="contained"
                      color="secondary"
                      disabled={saving || !isDirty || !isFormValid}
                      sx={{ fontWeight: 700 }}
                    >
                      {saving ? <CircularProgress size={24} color="inherit" /> : 'Simpan Profil Penjual'}
                    </Button>
                  </Box>
                </Stack>
              </Box>
            </CardContent>
          </Card>

          <Card>
            <CardContent sx={{ p: { xs: 2.5, sm: 4 } }}>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
                Ringkasan Toko &amp; Pengaturan
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                {profile?.store
                  ? `Toko terhubung: ${profile.store.name} (Status: ${profile.store.status})`
                  : 'Anda belum membuat profil toko. Lengkapi profil toko agar dapat berjualan di marketplace.'}
              </Typography>

              <Divider sx={{ mb: 2.5 }} />

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                <Button
                  variant="outlined"
                  startIcon={<StorefrontIcon />}
                  onClick={() => router.push('/merchant/store')}
                >
                  {profile?.store ? 'Ubah Profil Toko' : 'Buat Profil Toko'}
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<RestaurantMenuIcon />}
                  onClick={() => router.push('/merchant/products')}
                >
                  Katalog Menu
                </Button>
                <Button
                  variant="outlined"
                  color="success"
                  startIcon={<WhatsAppIcon />}
                  onClick={() => router.push('/merchant/whatsapp')}
                >
                  WhatsApp &amp; Template
                </Button>
              </Stack>
            </CardContent>
          </Card>
        </Stack>
      </Container>
    </Box>
  );
}
