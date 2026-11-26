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
import InputAdornment from '@mui/material/InputAdornment';
import IconButton from '@mui/material/IconButton';
import CircularProgress from '@mui/material/CircularProgress';
import FastfoodIcon from '@mui/icons-material/Fastfood';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import { validateEmailField, validatePasswordField } from '@/lib/form-validation';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState({ email: false, password: false });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const emailError = validateEmailField(email);
  const passwordError = validatePasswordField(password, 1);
  const isFormValid = !emailError && !passwordError;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ email: true, password: true });
    if (!isFormValid) return;

    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const json = await res.json().catch(() => null);

      if (!res.ok || !json?.success) {
        setError(json?.error?.message || `Login gagal (${res.status}), periksa email dan password`);
        return;
      }

      localStorage.setItem('shafood_token', json.data.token);
      localStorage.setItem('shafood_user', JSON.stringify(json.data.user));

      if (json.data.user.role === 'MERCHANT') {
        router.push('/merchant/dashboard');
      } else if (json.data.user.role === 'SUPER_ADMIN') {
        router.push('/admin/dashboard');
      } else {
        router.push('/');
      }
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
      <Container maxWidth="xs">
        <Card sx={{ p: 2 }}>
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
                Masuk ke akun Anda untuk melanjutkan
              </Typography>
            </Box>

            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}

            <Box component="form" onSubmit={handleSubmit} noValidate>
              <Stack spacing={2.5}>
                <TextField
                  label="Email"
                  type="email"
                  required
                  fullWidth
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
                  error={touched.email && Boolean(emailError)}
                  helperText={touched.email && emailError ? emailError : 'Gunakan email akun terdaftar'}
                  autoComplete="email"
                  inputProps={{ inputMode: 'email' }}
                />

                <TextField
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  fullWidth
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
                  error={touched.password && Boolean(passwordError)}
                  helperText={touched.password && passwordError ? passwordError : undefined}
                  autoComplete="current-password"
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                          onClick={() => setShowPassword((prev) => !prev)}
                          onMouseDown={(e) => e.preventDefault()}
                          edge="end"
                        >
                          {showPassword ? <VisibilityOff /> : <Visibility />}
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
                  disabled={loading || !isFormValid}
                  sx={{ py: 1.25, fontWeight: 700 }}
                >
                  {loading ? <CircularProgress size={24} color="inherit" /> : 'Masuk'}
                </Button>
              </Stack>
            </Box>

            <Box sx={{ textAlign: 'center', mt: 3 }}>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                Belum punya akun?{' '}
                <Link href="/auth/register" underline="hover" sx={{ fontWeight: 600 }}>
                  Daftar di sini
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
