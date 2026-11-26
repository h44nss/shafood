'use client';

import * as React from 'react';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Container from '@mui/material/Container';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Chip from '@mui/material/Chip';
import Alert from '@mui/material/Alert';
import CircularProgress from '@mui/material/CircularProgress';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import ProfileMenu from '@/components/ProfileMenu';
import { validatePhoneField, validateWhatsAppTemplateField } from '@/lib/form-validation';

export default function MerchantWhatsAppPage() {
  const router = useRouter();
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [messageTemplate, setMessageTemplate] = useState('');
  const [initialSetting, setInitialSetting] = useState({
    whatsappNumber: '',
    messageTemplate: '',
  });
  const [touched, setTouched] = useState({ whatsappNumber: false, messageTemplate: false });
  const [supportedVariables, setSupportedVariables] = useState<string[]>([]);
  const [defaultTemplate, setDefaultTemplate] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const templateInputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      const token = localStorage.getItem('shafood_token');
      if (!token) {
        router.push('/auth/login');
        return;
      }

      try {
        const [settingRes, defaultRes] = await Promise.all([
          fetch('/api/v1/merchant/store/whatsapp', {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch('/api/v1/merchant/store/whatsapp/default-template', {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        if (settingRes.status === 401 || defaultRes.status === 401) {
          router.push('/auth/login');
          return;
        }

        const settingJson = await settingRes.json().catch(() => null);
        const defaultJson = await defaultRes.json().catch(() => null);

        if (defaultRes.ok && defaultJson?.success) {
          setSupportedVariables(defaultJson.data.supportedVariables);
          setDefaultTemplate(defaultJson.data.defaultTemplate);
        }

        if (settingRes.ok && settingJson?.success && settingJson.data) {
          const loadedNumber = settingJson.data.whatsappNumber || '';
          const loadedTemplate =
            settingJson.data.messageTemplate || defaultJson?.data?.defaultTemplate || '';
          setWhatsappNumber(loadedNumber);
          setMessageTemplate(loadedTemplate);
          setInitialSetting({
            whatsappNumber: loadedNumber,
            messageTemplate: loadedTemplate,
          });
        } else if (settingRes.status === 404) {
          setError('Toko belum dibuat. Silakan buat profil toko terlebih dahulu sebelum mengatur WhatsApp.');
        } else if (!settingRes.ok) {
          setError(settingJson?.error?.message || 'Gagal memuat pengaturan WhatsApp');
        }
      } catch {
        setError('Gagal memuat pengaturan WhatsApp');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [router]);

  const phoneError = validatePhoneField(whatsappNumber);
  const templateError = validateWhatsAppTemplateField(messageTemplate);
  const isFormValid = !phoneError && !templateError;
  const isDirty =
    whatsappNumber !== initialSetting.whatsappNumber ||
    messageTemplate !== initialSetting.messageTemplate;

  const handleInsertVariable = (variable: string) => {
    setSuccess(null);
    const el = templateInputRef.current;
    if (!el) {
      setMessageTemplate((prev) => prev + ` ${variable}`);
      return;
    }

    const start = el.selectionStart ?? messageTemplate.length;
    const end = el.selectionEnd ?? messageTemplate.length;
    const updated =
      messageTemplate.slice(0, start) + variable + messageTemplate.slice(end);
    setMessageTemplate(updated);

    requestAnimationFrame(() => {
      el.focus();
      const cursor = start + variable.length;
      el.setSelectionRange(cursor, cursor);
    });
  };

  const handleResetToDefault = () => {
    if (defaultTemplate) {
      setSuccess(null);
      setMessageTemplate(defaultTemplate);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ whatsappNumber: true, messageTemplate: true });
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
      const res = await fetch('/api/v1/merchant/store/whatsapp', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          whatsappNumber: whatsappNumber.trim(),
          messageTemplate,
        }),
      });

      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setError(json?.error?.message || 'Gagal menyimpan pengaturan WhatsApp');
      } else {
        const nextSaved = {
          whatsappNumber: json.data.whatsappNumber || whatsappNumber.trim(),
          messageTemplate: json.data.messageTemplate || messageTemplate,
        };
        setWhatsappNumber(nextSaved.whatsappNumber);
        setMessageTemplate(nextSaved.messageTemplate);
        setInitialSetting(nextSaved);
        setSuccess('Pengaturan WhatsApp dan template pesan berhasil diperbarui!');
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
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1, color: '#25D366' }}>
              <WhatsAppIcon fontSize="large" />
              <Typography variant="h5" sx={{ fontWeight: 800, fontSize: { xs: '1.25rem', sm: '1.5rem' }, color: 'text.primary' }}>
                Pengaturan WhatsApp &amp; Template Pesan
              </Typography>
            </Box>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Atur nomor WhatsApp resmi yang akan menerima pesanan dari pelanggan, serta sesuaikan kata-kata pesan otomatis saat checkout.
            </Typography>

            {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}
            {success && <Alert severity="success" sx={{ mb: 3 }}>{success}</Alert>}

            <Box component="form" onSubmit={handleSubmit} noValidate>
              <Stack spacing={3}>
                <TextField
                  label="Nomor WhatsApp Toko"
                  type="tel"
                  required
                  fullWidth
                  value={whatsappNumber}
                  onChange={(e) => {
                    setSuccess(null);
                    setWhatsappNumber(e.target.value);
                  }}
                  onBlur={() => setTouched((p) => ({ ...p, whatsappNumber: true }))}
                  error={touched.whatsappNumber && Boolean(phoneError)}
                  placeholder="Contoh: 081234567890"
                  helperText={
                    touched.whatsappNumber && phoneError
                      ? phoneError
                      : 'Format 08... atau 628... (otomatis dinormalisasi ke 628...)'
                  }
                  inputProps={{ inputMode: 'tel', maxLength: 20 }}
                />

                <Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1, flexWrap: 'wrap', gap: 1 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                      Variabel yang Tersedia (Klik untuk Menambahkan):
                    </Typography>
                    <Button
                      size="small"
                      startIcon={<RestartAltIcon />}
                      onClick={handleResetToDefault}
                      disabled={!defaultTemplate || messageTemplate === defaultTemplate}
                    >
                      Reset ke Template Bawaan
                    </Button>
                  </Box>

                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, p: 1.5, bgcolor: '#F4F0EA', border: '1px solid #E7E2DA', borderRadius: 2.5 }}>
                    {supportedVariables.map((v) => (
                      <Chip
                        key={v}
                        label={v}
                        size="small"
                        clickable
                        color="primary"
                        variant="outlined"
                        onClick={() => handleInsertVariable(v)}
                        sx={{ fontFamily: 'monospace', fontWeight: 600 }}
                      />
                    ))}
                  </Box>
                </Box>

                <TextField
                  label="Template Pesan WhatsApp"
                  type="text"
                  required
                  multiline
                  rows={10}
                  fullWidth
                  inputRef={templateInputRef}
                  value={messageTemplate}
                  onChange={(e) => {
                    setSuccess(null);
                    setMessageTemplate(e.target.value);
                  }}
                  onBlur={() => setTouched((p) => ({ ...p, messageTemplate: true }))}
                  error={(touched.messageTemplate || messageTemplate !== initialSetting.messageTemplate) && Boolean(templateError)}
                  sx={{ fontFamily: 'monospace' }}
                  helperText={
                    (touched.messageTemplate || messageTemplate !== initialSetting.messageTemplate) && templateError
                      ? templateError
                      : `Variabel bertanda {{...}} otomatis diganti data pesanan (${messageTemplate.length}/2000 karakter).`
                  }
                  inputProps={{ maxLength: 2000 }}
                />

                <Button
                  type="submit"
                  variant="contained"
                  color="primary"
                  size="large"
                  disabled={saving || !isDirty || !isFormValid}
                  sx={{ py: 1.25, fontWeight: 700 }}
                >
                  {saving ? <CircularProgress size={24} color="inherit" /> : 'Simpan Pengaturan WhatsApp'}
                </Button>
              </Stack>
            </Box>
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
}
