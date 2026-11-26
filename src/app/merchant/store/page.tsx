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
import CircularProgress from '@mui/material/CircularProgress';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import MyLocationIcon from '@mui/icons-material/MyLocation';
import ProfileMenu from '@/components/ProfileMenu';
import { validateOptionalLength, validateRequiredLength } from '@/lib/form-validation';

interface StoreFormState {
  name: string;
  description: string;
  province: string;
  city: string;
  district: string;
  fullAddress: string;
  latitude: number | null;
  longitude: number | null;
}

const DEFAULT_STORE_FORM: StoreFormState = {
  name: '',
  description: '',
  province: 'Banten',
  city: 'Tangerang Selatan',
  district: 'Pondok Aren',
  fullAddress: '',
  latitude: null,
  longitude: null,
};

export default function MerchantStorePage() {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [detectingGps, setDetectingGps] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [form, setForm] = useState<StoreFormState>(DEFAULT_STORE_FORM);
  const [initialForm, setInitialForm] = useState<StoreFormState>(DEFAULT_STORE_FORM);
  const [touched, setTouched] = useState({
    name: false,
    description: false,
    province: false,
    city: false,
    district: false,
    fullAddress: false,
  });

  useEffect(() => {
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

        if (res.status === 401) {
          router.push('/auth/login');
          return;
        }

        if (res.ok && json?.success) {
          const loaded: StoreFormState = {
            name: json.data.name || '',
            description: json.data.description || '',
            province: json.data.province || '',
            city: json.data.city || '',
            district: json.data.district || '',
            fullAddress: json.data.fullAddress || '',
            latitude:
              json.data.latitude !== null && json.data.latitude !== undefined
                ? Number(json.data.latitude)
                : null,
            longitude:
              json.data.longitude !== null && json.data.longitude !== undefined
                ? Number(json.data.longitude)
                : null,
          };
          setIsEditing(true);
          setForm(loaded);
          setInitialForm(loaded);
        } else if (res.status !== 404) {
          setError(json?.error?.message || 'Gagal memuat profil toko');
        }
      } catch {
        setError('Gagal menghubungi server');
      } finally {
        setLoading(false);
      }
    };

    fetchStore();
  }, [router]);

  const fieldErrors = {
    name: validateRequiredLength(form.name, 'Nama toko', 2, 150),
    description: validateOptionalLength(form.description, 'Deskripsi toko', 1000),
    province: validateRequiredLength(form.province, 'Provinsi', 2, 100),
    city: validateRequiredLength(form.city, 'Kota/Kabupaten', 2, 100),
    district: validateRequiredLength(form.district, 'Kecamatan', 2, 100),
    fullAddress: validateRequiredLength(form.fullAddress, 'Alamat lengkap', 5, 500),
  };
  const isFormValid =
    !fieldErrors.name &&
    !fieldErrors.description &&
    !fieldErrors.province &&
    !fieldErrors.city &&
    !fieldErrors.district &&
    !fieldErrors.fullAddress;

  const isDirty =
    !isEditing ||
    form.name !== initialForm.name ||
    form.description !== initialForm.description ||
    form.province !== initialForm.province ||
    form.city !== initialForm.city ||
    form.district !== initialForm.district ||
    form.fullAddress !== initialForm.fullAddress ||
    form.latitude !== initialForm.latitude ||
    form.longitude !== initialForm.longitude;

  const handleCaptureStoreLocation = () => {
    if (!navigator.geolocation) {
      setError('Browser Anda tidak mendukung deteksi lokasi GPS.');
      return;
    }

    setDetectingGps(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));

        try {
          const geoRes = await fetch(`/api/v1/public/geocode?lat=${lat}&lng=${lng}`);
          const geoJson = await geoRes.json().catch(() => null);
          setForm((prev) => ({
            ...prev,
            latitude: lat,
            longitude: lng,
            ...(geoJson?.success && geoJson.data?.province ? { province: geoJson.data.province } : {}),
            ...(geoJson?.success && geoJson.data?.city ? { city: geoJson.data.city } : {}),
            ...(geoJson?.success && geoJson.data?.district ? { district: geoJson.data.district } : {}),
          }));
          setSuccess('Koordinat GPS toko berhasil diambil! Jangan lupa klik Simpan Profil Toko.');
        } catch {
          setForm((prev) => ({ ...prev, latitude: lat, longitude: lng }));
        } finally {
          setDetectingGps(false);
        }
      },
      () => {
        setError('Izin lokasi ditolak atau gagal mengambil posisi GPS.');
        setDetectingGps(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({
      name: true,
      description: true,
      province: true,
      city: true,
      district: true,
      fullAddress: true,
    });
    if (!isFormValid || !isDirty) return;

    const token = localStorage.getItem('shafood_token');
    if (!token) {
      router.push('/auth/login');
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);
    const method = isEditing ? 'PATCH' : 'POST';

    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim() || null,
        province: form.province.trim(),
        city: form.city.trim(),
        district: form.district.trim(),
        fullAddress: form.fullAddress.trim(),
        latitude: form.latitude,
        longitude: form.longitude,
      };

      const res = await fetch('/api/v1/merchant/store', {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const json = await res.json().catch(() => null);

      if (!res.ok || !json?.success) {
        setError(json?.error?.message || 'Gagal menyimpan profil toko');
      } else {
        const saved: StoreFormState = {
          name: json.data.name || payload.name,
          description: json.data.description || '',
          province: json.data.province || payload.province,
          city: json.data.city || payload.city,
          district: json.data.district || payload.district,
          fullAddress: json.data.fullAddress || payload.fullAddress,
          latitude:
            json.data.latitude !== null && json.data.latitude !== undefined
              ? Number(json.data.latitude)
              : null,
          longitude:
            json.data.longitude !== null && json.data.longitude !== undefined
              ? Number(json.data.longitude)
              : null,
        };
        setForm(saved);
        setInitialForm(saved);
        setSuccess('Profil toko berhasil disimpan!');
        setIsEditing(true);
        setTimeout(() => {
          router.push('/merchant/dashboard');
        }, 1200);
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

        <Card>
          <CardContent sx={{ p: { xs: 2.5, sm: 4 } }}>
            <Box sx={{ mb: 3 }}>
              <Typography variant="h5" sx={{ fontWeight: 800, fontSize: { xs: '1.25rem', sm: '1.5rem' } }}>
                {isEditing ? 'Ubah Profil & Lokasi Toko' : 'Buat Profil Toko Baru'}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Lengkapi informasi toko Anda. Lokasi kecamatan, kota, dan titik GPS membantu toko tampil teratas bagi pelanggan terdekat.
              </Typography>
            </Box>

            {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}
            {success && <Alert severity="success" sx={{ mb: 3 }}>{success}</Alert>}

            <Box component="form" onSubmit={handleSubmit} noValidate>
              <Stack spacing={2.5}>
                <TextField
                  label="Nama Toko"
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
                  placeholder="Contoh: Dapur Nusa"
                  inputProps={{ maxLength: 150 }}
                />

                <TextField
                  label="Deskripsi Singkat Toko"
                  type="text"
                  multiline
                  rows={3}
                  fullWidth
                  value={form.description}
                  onChange={(e) => {
                    setSuccess(null);
                    setForm({ ...form, description: e.target.value });
                  }}
                  onBlur={() => setTouched((p) => ({ ...p, description: true }))}
                  error={touched.description && Boolean(fieldErrors.description)}
                  helperText={
                    touched.description && fieldErrors.description
                      ? fieldErrors.description
                      : `${form.description.length}/1000 karakter (opsional)`
                  }
                  placeholder="Jelaskan jenis makanan atau keunggulan menu UMKM Anda..."
                  inputProps={{ maxLength: 1000 }}
                />

                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <TextField
                    label="Provinsi"
                    type="text"
                    required
                    fullWidth
                    value={form.province}
                    onChange={(e) => {
                      setSuccess(null);
                      setForm({ ...form, province: e.target.value });
                    }}
                    onBlur={() => setTouched((p) => ({ ...p, province: true }))}
                    error={touched.province && Boolean(fieldErrors.province)}
                    helperText={touched.province && fieldErrors.province ? fieldErrors.province : undefined}
                    inputProps={{ maxLength: 100 }}
                  />
                  <TextField
                    label="Kota / Kabupaten"
                    type="text"
                    required
                    fullWidth
                    value={form.city}
                    onChange={(e) => {
                      setSuccess(null);
                      setForm({ ...form, city: e.target.value });
                    }}
                    onBlur={() => setTouched((p) => ({ ...p, city: true }))}
                    error={touched.city && Boolean(fieldErrors.city)}
                    helperText={touched.city && fieldErrors.city ? fieldErrors.city : undefined}
                    inputProps={{ maxLength: 100 }}
                  />
                  <TextField
                    label="Kecamatan"
                    type="text"
                    required
                    fullWidth
                    value={form.district}
                    onChange={(e) => {
                      setSuccess(null);
                      setForm({ ...form, district: e.target.value });
                    }}
                    onBlur={() => setTouched((p) => ({ ...p, district: true }))}
                    error={touched.district && Boolean(fieldErrors.district)}
                    helperText={
                      touched.district && fieldErrors.district
                        ? fieldErrors.district
                        : 'Prioritas ranking teratas pelanggan'
                    }
                    inputProps={{ maxLength: 100 }}
                  />
                </Stack>

                <TextField
                  label="Alamat Lengkap / Patokan"
                  type="text"
                  required
                  multiline
                  rows={2}
                  fullWidth
                  value={form.fullAddress}
                  onChange={(e) => {
                    setSuccess(null);
                    setForm({ ...form, fullAddress: e.target.value });
                  }}
                  onBlur={() => setTouched((p) => ({ ...p, fullAddress: true }))}
                  error={touched.fullAddress && Boolean(fieldErrors.fullAddress)}
                  helperText={
                    touched.fullAddress && fieldErrors.fullAddress
                      ? fieldErrors.fullAddress
                      : 'Minimal 5 karakter'
                  }
                  placeholder="Nama jalan, nomor rumah, RT/RW, atau dekat bangunan tertentu"
                  inputProps={{ maxLength: 500 }}
                />

                <Box sx={{ p: 2, bgcolor: '#F4F0EA', border: '1px solid #E7E2DA', borderRadius: 2.5 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1, mb: 1 }}>
                    <Box>
                      <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                        Koordinat Lokasi Toko (Opsional — Rekomendasi Jarak)
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Dengan koordinat GPS, toko Anda bisa direkomendasikan berdasarkan jarak (km) ke pembeli terdekat.
                      </Typography>
                    </Box>
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={detectingGps ? <CircularProgress size={16} /> : <MyLocationIcon />}
                      disabled={detectingGps}
                      onClick={handleCaptureStoreLocation}
                    >
                      {detectingGps ? 'Mengambil GPS...' : 'Ambil Lokasi GPS Toko'}
                    </Button>
                  </Box>
                  <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                    {form.latitude !== null && form.longitude !== null
                      ? `Titik Tersimpan: ${form.latitude}, ${form.longitude}`
                      : 'Belum ada koordinat GPS tersimpan'}
                  </Typography>
                </Box>

                <Button
                  type="submit"
                  variant="contained"
                  color="primary"
                  size="large"
                  disabled={saving || !isDirty || !isFormValid}
                  sx={{ py: 1.25, fontWeight: 700 }}
                >
                  {saving ? <CircularProgress size={24} color="inherit" /> : 'Simpan Profil Toko'}
                </Button>
              </Stack>
            </Box>
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
}
