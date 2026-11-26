'use client';

import * as React from 'react';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Container from '@mui/material/Container';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Alert from '@mui/material/Alert';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import InputAdornment from '@mui/material/InputAdornment';
import IconButton from '@mui/material/IconButton';
import CircularProgress from '@mui/material/CircularProgress';
import FastfoodIcon from '@mui/icons-material/Fastfood';
import StorefrontIcon from '@mui/icons-material/Storefront';
import PersonIcon from '@mui/icons-material/Person';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import {
  validateEmailField,
  validatePasswordField,
  validatePhoneField,
  validateRequiredLength,
} from '@/lib/form-validation';

export default function RegisterPage() {
  const router = useRouter();
  const [roleTab, setRoleTab] = useState<'CUSTOMER' | 'MERCHANT'>('CUSTOMER');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCustPassword, setShowCustPassword] = useState(false);
  const [showMerchPassword, setShowMerchPassword] = useState(false);

  // Customer state
  const [customerForm, setCustomerForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
  });
  const [custTouched, setCustTouched] = useState({
    name: false,
    email: false,
    phone: false,
    password: false,
  });

  // Merchant state
  const [merchantForm, setMerchantForm] = useState({
    name: '',
    ownerName: '',
    email: '',
    password: '',
    phone: '',
  });
  const [merchTouched, setMerchTouched] = useState({
    name: false,
    ownerName: false,
    email: false,
    phone: false,
    password: false,
  });

  const custErrors = {
    name: validateRequiredLength(customerForm.name, 'Nama lengkap', 2, 120),
    email: validateEmailField(customerForm.email),
    phone: validatePhoneField(customerForm.phone),
    password: validatePasswordField(customerForm.password, 8),
  };
  const isCustValid = !custErrors.name && !custErrors.email && !custErrors.phone && !custErrors.password;

  const merchErrors = {
    name: validateRequiredLength(merchantForm.name, 'Nama toko/usaha', 2, 120),
    ownerName: validateRequiredLength(merchantForm.ownerName, 'Nama pemilik', 2, 120),
    email: validateEmailField(merchantForm.email),
    phone: validatePhoneField(merchantForm.phone),
    password: validatePasswordField(merchantForm.password, 8),
  };
  const isMerchValid =
    !merchErrors.name &&
    !merchErrors.ownerName &&
    !merchErrors.email &&
    !merchErrors.phone &&
    !merchErrors.password;

  const handleCustomerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCustTouched({ name: true, email: true, phone: true, password: true });
    if (!isCustValid) return;

    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/v1/auth/register/customer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: customerForm.name.trim(),
          email: customerForm.email.trim(),
          phone: customerForm.phone.trim(),
          password: customerForm.password,
        }),
      });

      const json = await res.json().catch(() => null);

      if (!res.ok || !json?.success) {
        setError(json?.error?.message || `Registrasi pembeli gagal (${res.status})`);
        return;
      }

      localStorage.setItem('shafood_token', json.data.token);
      localStorage.setItem('shafood_user', JSON.stringify(json.data.user));
      router.push('/');
    } catch {
      setError('Gagal menghubungi server. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const handleMerchantSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMerchTouched({ name: true, ownerName: true, email: true, phone: true, password: true });
    if (!isMerchValid) return;

    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/v1/auth/register/merchant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: merchantForm.name.trim(),
          ownerName: merchantForm.ownerName.trim(),
          email: merchantForm.email.trim(),
          phone: merchantForm.phone.trim(),
          password: merchantForm.password,
        }),
      });

      const json = await res.json().catch(() => null);

      if (!res.ok || !json?.success) {
        setError(json?.error?.message || `Registrasi penjual gagal (${res.status})`);
        return;
      }

      localStorage.setItem('shafood_token', json.data.token);
      localStorage.setItem('shafood_user', JSON.stringify(json.data.user));
      router.push('/merchant/dashboard');
    } catch {
      setError('Gagal menghubungi server. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: 'background.default',
        backgroundImage:
          'radial-gradient(circle at top right, rgba(21,128,61,0.08), transparent 45%), radial-gradient(circle at bottom left, rgba(217,93,36,0.07), transparent 45%)',
        p: 2,
      }}
    >
      <Container maxWidth="sm">
        <Card sx={{ p: { xs: 1, sm: 2 } }}>
          <CardContent>
            <Box sx={{ textAlign: 'center', mb: 3 }}>
              <Box
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 1,
                  color: 'primary.main',
                  mb: 1,
                }}
              >
                <FastfoodIcon sx={{ fontSize: 36 }} />
                <Typography variant="h4" sx={{ fontWeight: 800 }}>
                  ShaFood
                </Typography>
              </Box>
              <Typography variant="body2" color="text.secondary">
                Daftar akun baru dan nikmati kemudahan transaksi kuliner UMKM
              </Typography>
            </Box>

            <Tabs
              value={roleTab}
              onChange={(_, val) => {
                setRoleTab(val);
                setError(null);
              }}
              variant="fullWidth"
              sx={{ mb: 3 }}
            >
              <Tab icon={<PersonIcon />} iconPosition="start" label="Sebagai Pembeli" value="CUSTOMER" />
              <Tab icon={<StorefrontIcon />} iconPosition="start" label="Sebagai Penjual (UMKM)" value="MERCHANT" />
            </Tabs>

            {error && (
              <Alert severity="error" sx={{ mb: 2.5 }}>
                {error}
              </Alert>
            )}

            {roleTab === 'CUSTOMER' ? (
              <Box component="form" onSubmit={handleCustomerSubmit} noValidate>
                <Stack spacing={2}>
                  <TextField
                    label="Nama Lengkap"
                    type="text"
                    required
                    fullWidth
                    value={customerForm.name}
                    onChange={(e) => setCustomerForm({ ...customerForm, name: e.target.value })}
                    onBlur={() => setCustTouched((p) => ({ ...p, name: true }))}
                    error={custTouched.name && Boolean(custErrors.name)}
                    helperText={custTouched.name && custErrors.name ? custErrors.name : 'Minimal 2 karakter'}
                    inputProps={{ maxLength: 120 }}
                  />
                  <TextField
                    label="Email"
                    type="email"
                    required
                    fullWidth
                    value={customerForm.email}
                    onChange={(e) => setCustomerForm({ ...customerForm, email: e.target.value })}
                    onBlur={() => setCustTouched((p) => ({ ...p, email: true }))}
                    error={custTouched.email && Boolean(custErrors.email)}
                    helperText={custTouched.email && custErrors.email ? custErrors.email : undefined}
                    inputProps={{ inputMode: 'email' }}
                  />
                  <TextField
                    label="Nomor WhatsApp"
                    type="tel"
                    placeholder="Contoh: 081234567890"
                    required
                    fullWidth
                    value={customerForm.phone}
                    onChange={(e) => setCustomerForm({ ...customerForm, phone: e.target.value })}
                    onBlur={() => setCustTouched((p) => ({ ...p, phone: true }))}
                    error={custTouched.phone && Boolean(custErrors.phone)}
                    helperText={
                      custTouched.phone && custErrors.phone
                        ? custErrors.phone
                        : 'Format 08... atau 628... (10–15 digit)'
                    }
                    inputProps={{ inputMode: 'tel', maxLength: 20 }}
                  />
                  <TextField
                    label="Password"
                    type={showCustPassword ? 'text' : 'password'}
                    required
                    fullWidth
                    value={customerForm.password}
                    onChange={(e) => setCustomerForm({ ...customerForm, password: e.target.value })}
                    onBlur={() => setCustTouched((p) => ({ ...p, password: true }))}
                    error={custTouched.password && Boolean(custErrors.password)}
                    helperText={
                      custTouched.password && custErrors.password ? custErrors.password : 'Minimal 8 karakter'
                    }
                    inputProps={{ maxLength: 100 }}
                    InputProps={{
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            aria-label={showCustPassword ? 'Sembunyikan password' : 'Lihat password'}
                            onClick={() => setShowCustPassword((p) => !p)}
                            onMouseDown={(e) => e.preventDefault()}
                            edge="end"
                          >
                            {showCustPassword ? <VisibilityOff /> : <Visibility />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    }}
                  />
                  <Button
                    type="submit"
                    variant="contained"
                    color="primary"
                    size="large"
                    fullWidth
                    disabled={loading || !isCustValid}
                    sx={{ py: 1.25, fontWeight: 700 }}
                  >
                    {loading ? <CircularProgress size={24} color="inherit" /> : 'Daftar Sebagai Pembeli'}
                  </Button>
                </Stack>
              </Box>
            ) : (
              <Box component="form" onSubmit={handleMerchantSubmit} noValidate>
                <Stack spacing={2}>
                  <TextField
                    label="Nama Toko / Usaha UMKM"
                    type="text"
                    placeholder="Contoh: Dapur Nusa"
                    required
                    fullWidth
                    value={merchantForm.name}
                    onChange={(e) => setMerchantForm({ ...merchantForm, name: e.target.value })}
                    onBlur={() => setMerchTouched((p) => ({ ...p, name: true }))}
                    error={merchTouched.name && Boolean(merchErrors.name)}
                    helperText={merchTouched.name && merchErrors.name ? merchErrors.name : 'Minimal 2 karakter'}
                    inputProps={{ maxLength: 120 }}
                  />
                  <TextField
                    label="Nama Pemilik"
                    type="text"
                    placeholder="Contoh: Budi Santoso"
                    required
                    fullWidth
                    value={merchantForm.ownerName}
                    onChange={(e) => setMerchantForm({ ...merchantForm, ownerName: e.target.value })}
                    onBlur={() => setMerchTouched((p) => ({ ...p, ownerName: true }))}
                    error={merchTouched.ownerName && Boolean(merchErrors.ownerName)}
                    helperText={
                      merchTouched.ownerName && merchErrors.ownerName ? merchErrors.ownerName : 'Minimal 2 karakter'
                    }
                    inputProps={{ maxLength: 120 }}
                  />
                  <TextField
                    label="Email Akun Toko"
                    type="email"
                    required
                    fullWidth
                    value={merchantForm.email}
                    onChange={(e) => setMerchantForm({ ...merchantForm, email: e.target.value })}
                    onBlur={() => setMerchTouched((p) => ({ ...p, email: true }))}
                    error={merchTouched.email && Boolean(merchErrors.email)}
                    helperText={merchTouched.email && merchErrors.email ? merchErrors.email : undefined}
                    inputProps={{ inputMode: 'email' }}
                  />
                  <TextField
                    label="Nomor WhatsApp Toko"
                    type="tel"
                    placeholder="Contoh: 081234567890"
                    required
                    fullWidth
                    value={merchantForm.phone}
                    onChange={(e) => setMerchantForm({ ...merchantForm, phone: e.target.value })}
                    onBlur={() => setMerchTouched((p) => ({ ...p, phone: true }))}
                    error={merchTouched.phone && Boolean(merchErrors.phone)}
                    helperText={
                      merchTouched.phone && merchErrors.phone
                        ? merchErrors.phone
                        : 'Format 08... atau 628... (menerima order via WhatsApp)'
                    }
                    inputProps={{ inputMode: 'tel', maxLength: 20 }}
                  />
                  <TextField
                    label="Password"
                    type={showMerchPassword ? 'text' : 'password'}
                    required
                    fullWidth
                    value={merchantForm.password}
                    onChange={(e) => setMerchantForm({ ...merchantForm, password: e.target.value })}
                    onBlur={() => setMerchTouched((p) => ({ ...p, password: true }))}
                    error={merchTouched.password && Boolean(merchErrors.password)}
                    helperText={
                      merchTouched.password && merchErrors.password ? merchErrors.password : 'Minimal 8 karakter'
                    }
                    inputProps={{ maxLength: 100 }}
                    InputProps={{
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            aria-label={showMerchPassword ? 'Sembunyikan password' : 'Lihat password'}
                            onClick={() => setShowMerchPassword((p) => !p)}
                            onMouseDown={(e) => e.preventDefault()}
                            edge="end"
                          >
                            {showMerchPassword ? <VisibilityOff /> : <Visibility />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    }}
                  />
                  <Button
                    type="submit"
                    variant="contained"
                    color="secondary"
                    size="large"
                    fullWidth
                    disabled={loading || !isMerchValid}
                    sx={{ py: 1.25, fontWeight: 700 }}
                  >
                    {loading ? <CircularProgress size={24} color="inherit" /> : 'Daftar Sebagai Penjual'}
                  </Button>
                </Stack>
              </Box>
            )}

            <Box sx={{ textAlign: 'center', mt: 3 }}>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                Sudah punya akun?{' '}
                <Link href="/auth/login" underline="hover" sx={{ fontWeight: 600 }}>
                  Masuk di sini
                </Link>
              </Typography>
              <Link href="/" underline="hover" variant="caption" color="text.secondary">
                ← Kembali ke Marketplace
              </Link>
            </Box>
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
}
