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
import PersonIcon from '@mui/icons-material/Person';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import ProfileMenu from '@/components/ProfileMenu';
import {
  validateOptionalPostalCode,
  validatePhoneField,
  validateRequiredLength,
} from '@/lib/form-validation';

export default function CustomerProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
  const [addressSuccess, setAddressSuccess] = useState<string | null>(null);

  const [profileForm, setProfileForm] = useState({
    name: '',
    email: '',
    phone: '',
  });
  const [initialProfile, setInitialProfile] = useState({ name: '', phone: '' });
  const [profileTouched, setProfileTouched] = useState({ name: false, phone: false });

  const [hasSavedAddress, setHasSavedAddress] = useState(false);
  const [addressForm, setAddressForm] = useState({
    recipientName: '',
    phone: '',
    province: 'Banten',
    city: 'Tangerang Selatan',
    district: 'Pondok Aren',
    postalCode: '',
    addressDetail: '',
  });
  const [initialAddress, setInitialAddress] = useState({
    recipientName: '',
    phone: '',
    province: 'Banten',
    city: 'Tangerang Selatan',
    district: 'Pondok Aren',
    postalCode: '',
    addressDetail: '',
  });
  const [addressTouched, setAddressTouched] = useState({
    recipientName: false,
    phone: false,
    province: false,
    city: false,
    district: false,
    postalCode: false,
    addressDetail: false,
  });

  useEffect(() => {
    const fetchProfileData = async () => {
      const token = localStorage.getItem('shafood_token');
      if (!token) {
        router.push('/auth/login');
        return;
      }

      try {
        const [profRes, addrRes] = await Promise.all([
          fetch('/api/v1/customer/profile', {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch('/api/v1/customer/address', {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        if (profRes.status === 401 || addrRes.status === 401) {
          router.push('/auth/login');
          return;
        }

        const profJson = await profRes.json().catch(() => null);
        const addrJson = await addrRes.json().catch(() => null);

        if (!profRes.ok || !profJson?.success) {
          setError(profJson?.error?.message || 'Gagal memuat profil pelanggan');
          return;
        }

        if (profJson.data) {
          const loadedProf = {
            name: profJson.data.name || '',
            email: profJson.data.email || '',
            phone: profJson.data.phone || '',
          };
          setProfileForm(loadedProf);
          setInitialProfile({ name: loadedProf.name, phone: loadedProf.phone });
        }

        if (addrRes.ok && addrJson?.success && addrJson.data) {
          const loadedAddr = {
            recipientName: addrJson.data.recipientName || '',
            phone: addrJson.data.phone || '',
            province: addrJson.data.province || '',
            city: addrJson.data.city || '',
            district: addrJson.data.district || '',
            postalCode: addrJson.data.postalCode || '',
            addressDetail: addrJson.data.addressDetail || '',
          };
          setHasSavedAddress(true);
          setAddressForm(loadedAddr);
          setInitialAddress(loadedAddr);
        } else if (profJson.data) {
          setHasSavedAddress(false);
          setAddressForm((prev) => ({
            ...prev,
            recipientName: profJson.data.name || '',
            phone: profJson.data.phone || '',
          }));
        }
      } catch {
        setError('Gagal memuat profil pelanggan');
      } finally {
        setLoading(false);
      }
    };

    fetchProfileData();
  }, [router]);

  const profileErrors = {
    name: validateRequiredLength(profileForm.name, 'Nama lengkap', 2, 120),
    phone: validatePhoneField(profileForm.phone),
  };
  const isProfileValid = !profileErrors.name && !profileErrors.phone;
  const isProfileDirty =
    profileForm.name !== initialProfile.name || profileForm.phone !== initialProfile.phone;

  const addressErrors = {
    recipientName: validateRequiredLength(addressForm.recipientName, 'Nama penerima', 2, 120),
    phone: validatePhoneField(addressForm.phone),
    province: validateRequiredLength(addressForm.province, 'Provinsi', 2, 100),
    city: validateRequiredLength(addressForm.city, 'Kota/Kabupaten', 2, 100),
    district: validateRequiredLength(addressForm.district, 'Kecamatan', 2, 100),
    postalCode: validateOptionalPostalCode(addressForm.postalCode),
    addressDetail: validateRequiredLength(addressForm.addressDetail, 'Detail alamat', 5, 500),
  };
  const isAddressValid =
    !addressErrors.recipientName &&
    !addressErrors.phone &&
    !addressErrors.province &&
    !addressErrors.city &&
    !addressErrors.district &&
    !addressErrors.postalCode &&
    !addressErrors.addressDetail;

  const isAddressDirty =
    !hasSavedAddress ||
    addressForm.recipientName !== initialAddress.recipientName ||
    addressForm.phone !== initialAddress.phone ||
    addressForm.province !== initialAddress.province ||
    addressForm.city !== initialAddress.city ||
    addressForm.district !== initialAddress.district ||
    addressForm.postalCode !== initialAddress.postalCode ||
    addressForm.addressDetail !== initialAddress.addressDetail;

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileTouched({ name: true, phone: true });
    if (!isProfileValid || !isProfileDirty) return;

    const token = localStorage.getItem('shafood_token');
    if (!token) {
      router.push('/auth/login');
      return;
    }

    setSavingProfile(true);
    setError(null);
    setProfileSuccess(null);

    try {
      const res = await fetch('/api/v1/customer/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: profileForm.name.trim(),
          phone: profileForm.phone.trim(),
        }),
      });

      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setError(json?.error?.message || 'Gagal memperbarui profil');
      } else {
        const nextProf = {
          name: json.data.name || profileForm.name.trim(),
          phone: json.data.phone || profileForm.phone.trim(),
        };
        setProfileForm((prev) => ({ ...prev, ...nextProf }));
        setInitialProfile(nextProf);
        try {
          const cached = JSON.parse(localStorage.getItem('shafood_user') || '{}');
          localStorage.setItem('shafood_user', JSON.stringify({ ...cached, name: nextProf.name }));
          window.dispatchEvent(new Event('storage'));
        } catch {}
        setProfileSuccess('Data profil berhasil diperbarui');
      }
    } catch {
      setError('Gagal menghubungi server');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUpdateAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddressTouched({
      recipientName: true,
      phone: true,
      province: true,
      city: true,
      district: true,
      postalCode: true,
      addressDetail: true,
    });
    if (!isAddressValid || !isAddressDirty) return;

    const token = localStorage.getItem('shafood_token');
    if (!token) {
      router.push('/auth/login');
      return;
    }

    setSavingAddress(true);
    setError(null);
    setAddressSuccess(null);

    try {
      const res = await fetch('/api/v1/customer/address', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          recipientName: addressForm.recipientName.trim(),
          phone: addressForm.phone.trim(),
          province: addressForm.province.trim(),
          city: addressForm.city.trim(),
          district: addressForm.district.trim(),
          postalCode: addressForm.postalCode.trim() || null,
          addressDetail: addressForm.addressDetail.trim(),
        }),
      });

      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setError(json?.error?.message || 'Gagal menyimpan alamat');
      } else {
        const savedAddr = {
          recipientName: json.data.recipientName || addressForm.recipientName.trim(),
          phone: json.data.phone || addressForm.phone.trim(),
          province: json.data.province || addressForm.province.trim(),
          city: json.data.city || addressForm.city.trim(),
          district: json.data.district || addressForm.district.trim(),
          postalCode: json.data.postalCode || '',
          addressDetail: json.data.addressDetail || addressForm.addressDetail.trim(),
        };
        setHasSavedAddress(true);
        setAddressForm(savedAddr);
        setInitialAddress(savedAddr);
        setAddressSuccess('Alamat pengiriman utama berhasil disimpan!');
      }
    } catch {
      setError('Gagal menghubungi server');
    } finally {
      setSavingAddress(false);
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
            onClick={() => router.push('/')}
          >
            Kembali ke Marketplace
          </Button>
          <ProfileMenu />
        </Box>

        <Box sx={{ mb: 4 }}>
          <Typography variant="h4" sx={{ fontWeight: 800, fontSize: { xs: '1.5rem', sm: '2.125rem' } }}>
            Profil &amp; Alamat Pengiriman
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Kelola data kontak dan alamat pengiriman Anda untuk kemudahan pesan antar makanan via WhatsApp
          </Typography>
        </Box>

        {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

        <Stack spacing={4}>
          {/* Section 1: Customer Profile */}
          <Card>
            <CardContent sx={{ p: { xs: 2.5, sm: 4 } }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1, color: 'primary.main' }}>
                <PersonIcon />
                <Typography variant="h6" sx={{ fontWeight: 700, color: 'text.primary' }}>
                  Data Akun &amp; Kontak
                </Typography>
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                Informasi dasar pembeli yang digunakan saat login dan konfirmasi pesanan
              </Typography>

              {profileSuccess && <Alert severity="success" sx={{ mb: 2.5 }}>{profileSuccess}</Alert>}

              <Box component="form" onSubmit={handleUpdateProfile} noValidate>
                <Stack spacing={2.5}>
                  <TextField
                    label="Nama Lengkap"
                    type="text"
                    required
                    fullWidth
                    value={profileForm.name}
                    onChange={(e) => {
                      setProfileSuccess(null);
                      setProfileForm({ ...profileForm, name: e.target.value });
                    }}
                    onBlur={() => setProfileTouched((p) => ({ ...p, name: true }))}
                    error={profileTouched.name && Boolean(profileErrors.name)}
                    helperText={
                      profileTouched.name && profileErrors.name ? profileErrors.name : 'Minimal 2 karakter'
                    }
                    inputProps={{ maxLength: 120 }}
                  />

                  <TextField
                    label="Email Akun"
                    type="email"
                    disabled
                    fullWidth
                    value={profileForm.email}
                    helperText="Email tidak dapat diubah"
                  />

                  <TextField
                    label="Nomor WhatsApp"
                    type="tel"
                    required
                    fullWidth
                    value={profileForm.phone}
                    onChange={(e) => {
                      setProfileSuccess(null);
                      setProfileForm({ ...profileForm, phone: e.target.value });
                    }}
                    onBlur={() => setProfileTouched((p) => ({ ...p, phone: true }))}
                    error={profileTouched.phone && Boolean(profileErrors.phone)}
                    helperText={
                      profileTouched.phone && profileErrors.phone
                        ? profileErrors.phone
                        : 'Format 08... atau 628... (dilampirkan ke pesan WhatsApp merchant)'
                    }
                    inputProps={{ inputMode: 'tel', maxLength: 20 }}
                  />

                  <Box>
                    <Button
                      type="submit"
                      variant="contained"
                      color="primary"
                      disabled={savingProfile || !isProfileDirty || !isProfileValid}
                      sx={{ fontWeight: 700 }}
                    >
                      {savingProfile ? <CircularProgress size={24} color="inherit" /> : 'Simpan Profil'}
                    </Button>
                  </Box>
                </Stack>
              </Box>
            </CardContent>
          </Card>

          {/* Section 2: Primary Address */}
          <Card>
            <CardContent sx={{ p: { xs: 2.5, sm: 4 } }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1, color: 'secondary.main' }}>
                <LocationOnIcon />
                <Typography variant="h6" sx={{ fontWeight: 700, color: 'text.primary' }}>
                  Alamat Pengiriman Utama
                </Typography>
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Alamat ini akan otomatis disisipkan ke pesan pemesanan WhatsApp saat Anda melakukan checkout di toko UMKM
              </Typography>

              {addressSuccess && <Alert severity="success" sx={{ mb: 2.5 }}>{addressSuccess}</Alert>}

              <Box component="form" onSubmit={handleUpdateAddress} noValidate>
                <Stack spacing={2.5}>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField
                      label="Nama Penerima"
                      type="text"
                      required
                      fullWidth
                      value={addressForm.recipientName}
                      onChange={(e) => {
                        setAddressSuccess(null);
                        setAddressForm({ ...addressForm, recipientName: e.target.value });
                      }}
                      onBlur={() => setAddressTouched((p) => ({ ...p, recipientName: true }))}
                      error={addressTouched.recipientName && Boolean(addressErrors.recipientName)}
                      helperText={
                        addressTouched.recipientName && addressErrors.recipientName
                          ? addressErrors.recipientName
                          : undefined
                      }
                      inputProps={{ maxLength: 120 }}
                    />
                    <TextField
                      label="Nomor HP Penerima"
                      type="tel"
                      required
                      fullWidth
                      value={addressForm.phone}
                      onChange={(e) => {
                        setAddressSuccess(null);
                        setAddressForm({ ...addressForm, phone: e.target.value });
                      }}
                      onBlur={() => setAddressTouched((p) => ({ ...p, phone: true }))}
                      error={addressTouched.phone && Boolean(addressErrors.phone)}
                      helperText={
                        addressTouched.phone && addressErrors.phone
                          ? addressErrors.phone
                          : 'Format 08... atau 628...'
                      }
                      inputProps={{ inputMode: 'tel', maxLength: 20 }}
                    />
                  </Stack>

                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField
                      label="Provinsi"
                      type="text"
                      required
                      fullWidth
                      value={addressForm.province}
                      onChange={(e) => {
                        setAddressSuccess(null);
                        setAddressForm({ ...addressForm, province: e.target.value });
                      }}
                      onBlur={() => setAddressTouched((p) => ({ ...p, province: true }))}
                      error={addressTouched.province && Boolean(addressErrors.province)}
                      helperText={
                        addressTouched.province && addressErrors.province ? addressErrors.province : undefined
                      }
                      inputProps={{ maxLength: 100 }}
                    />
                    <TextField
                      label="Kota / Kabupaten"
                      type="text"
                      required
                      fullWidth
                      value={addressForm.city}
                      onChange={(e) => {
                        setAddressSuccess(null);
                        setAddressForm({ ...addressForm, city: e.target.value });
                      }}
                      onBlur={() => setAddressTouched((p) => ({ ...p, city: true }))}
                      error={addressTouched.city && Boolean(addressErrors.city)}
                      helperText={addressTouched.city && addressErrors.city ? addressErrors.city : undefined}
                      inputProps={{ maxLength: 100 }}
                    />
                    <TextField
                      label="Kecamatan"
                      type="text"
                      required
                      fullWidth
                      value={addressForm.district}
                      onChange={(e) => {
                        setAddressSuccess(null);
                        setAddressForm({ ...addressForm, district: e.target.value });
                      }}
                      onBlur={() => setAddressTouched((p) => ({ ...p, district: true }))}
                      error={addressTouched.district && Boolean(addressErrors.district)}
                      helperText={
                        addressTouched.district && addressErrors.district
                          ? addressErrors.district
                          : 'Menentukan toko terdekat di kotamu'
                      }
                      inputProps={{ maxLength: 100 }}
                    />
                  </Stack>

                  <TextField
                    label="Kode Pos (Opsional)"
                    type="text"
                    fullWidth
                    value={addressForm.postalCode}
                    onChange={(e) => {
                      setAddressSuccess(null);
                      setAddressForm({ ...addressForm, postalCode: e.target.value });
                    }}
                    onBlur={() => setAddressTouched((p) => ({ ...p, postalCode: true }))}
                    error={addressTouched.postalCode && Boolean(addressErrors.postalCode)}
                    helperText={
                      addressTouched.postalCode && addressErrors.postalCode
                        ? addressErrors.postalCode
                        : '5–10 digit angka (opsional)'
                    }
                    inputProps={{ inputMode: 'numeric', maxLength: 10 }}
                  />

                  <TextField
                    label="Detail Alamat & Patokan"
                    type="text"
                    multiline
                    rows={3}
                    required
                    fullWidth
                    value={addressForm.addressDetail}
                    onChange={(e) => {
                      setAddressSuccess(null);
                      setAddressForm({ ...addressForm, addressDetail: e.target.value });
                    }}
                    onBlur={() => setAddressTouched((p) => ({ ...p, addressDetail: true }))}
                    error={addressTouched.addressDetail && Boolean(addressErrors.addressDetail)}
                    helperText={
                      addressTouched.addressDetail && addressErrors.addressDetail
                        ? addressErrors.addressDetail
                        : 'Minimal 5 karakter (jalan, nomor rumah, RT/RW, patokan)'
                    }
                    placeholder="Contoh: Jl. Kenanga No. 12, RT 02/RW 04, rumah pagar hitam dekat pos ronda..."
                    inputProps={{ maxLength: 500 }}
                  />

                  <Box>
                    <Button
                      type="submit"
                      variant="contained"
                      color="secondary"
                      disabled={savingAddress || !isAddressDirty || !isAddressValid}
                      sx={{ fontWeight: 700 }}
                    >
                      {savingAddress ? <CircularProgress size={24} color="inherit" /> : 'Simpan Alamat Utama'}
                    </Button>
                  </Box>
                </Stack>
              </Box>
            </CardContent>
          </Card>
        </Stack>
      </Container>
    </Box>
  );
}
