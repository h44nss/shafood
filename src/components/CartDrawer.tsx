'use client';

import * as React from 'react';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Drawer from '@mui/material/Drawer';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Alert from '@mui/material/Alert';
import CircularProgress from '@mui/material/CircularProgress';
import CloseIcon from '@mui/icons-material/Close';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import DeleteSweepIcon from '@mui/icons-material/DeleteSweep';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import ShoppingBagIcon from '@mui/icons-material/ShoppingBag';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import StorefrontIcon from '@mui/icons-material/Storefront';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';

export interface CartItem {
  id: string;
  productId: string;
  productName: string;
  price: string;
  quantity: number;
  stock: number;
  lineSubtotal: string;
}

export interface CartData {
  id: string;
  store: { id: string; name: string; slug: string; city: string; district: string } | null;
  items: CartItem[];
  subtotal: string;
  totalItems: number;
}

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: CartData | null;
  onUpdateCart: () => void;
  conflictModal?: {
    open: boolean;
    currentStoreName: string;
    newStoreName: string;
    onCancel: () => void;
    onConfirmSwitch: () => void;
  };
}

export default function CartDrawer({
  open,
  onClose,
  cart,
  onUpdateCart,
  conflictModal,
}: CartDrawerProps) {
  const router = useRouter();
  const [checkingOut, setCheckingOut] = useState(false);
  const [clearingCart, setClearingCart] = useState(false);
  const [mutatingItem, setMutatingItem] = useState<string | null>(null); // tracks itemId being mutated
  const [error, setError] = useState<string | null>(null);
  const [waUrl, setWaUrl] = useState<string | null>(null); // fallback WA link after checkout

  const formatRupiah = (val: string | number) => {
    const num = parseFloat(String(val));
    return isNaN(num)
      ? 'Rp0'
      : new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num);
  };

  const handleClose = () => {
    setError(null);
    setWaUrl(null);
    onClose();
  };

  const handleUpdateQty = async (itemId: string, newQty: number) => {
    const token = localStorage.getItem('shafood_token');
    if (!token) return;

    if (newQty <= 0) {
      handleRemoveItem(itemId);
      return;
    }

    setMutatingItem(itemId);
    setError(null);

    try {
      const res = await fetch(`/api/v1/customer/cart/items/${itemId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ quantity: newQty }),
      });

      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setError(json.error?.message || 'Gagal mengubah jumlah item');
      } else {
        onUpdateCart();
      }
    } catch {
      setError('Gagal menghubungi server');
    } finally {
      setMutatingItem(null);
    }
  };

  const handleRemoveItem = async (itemId: string) => {
    const token = localStorage.getItem('shafood_token');
    if (!token) return;

    setMutatingItem(itemId);
    setError(null);

    try {
      const res = await fetch(`/api/v1/customer/cart/items/${itemId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setError(json.error?.message || 'Gagal menghapus item');
      } else {
        onUpdateCart();
      }
    } catch {
      setError('Gagal menghubungi server');
    } finally {
      setMutatingItem(null);
    }
  };

  const handleClearCart = async () => {
    const token = localStorage.getItem('shafood_token');
    if (!token) return;

    setClearingCart(true);
    setError(null);

    try {
      const res = await fetch('/api/v1/customer/cart', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setError(json.error?.message || 'Gagal mengosongkan keranjang');
      } else {
        onUpdateCart();
      }
    } catch {
      setError('Gagal menghubungi server');
    } finally {
      setClearingCart(false);
    }
  };

  const handleCheckout = async () => {
    const token = localStorage.getItem('shafood_token');
    if (!token) {
      router.push('/auth/login');
      return;
    }

    setCheckingOut(true);
    setError(null);
    setWaUrl(null);

    try {
      const res = await fetch('/api/v1/customer/order-intents', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });

      const json = await res.json();

      if (!res.ok || !json.success) {
        if (json.error?.code === 'ADDRESS_REQUIRED') {
          setError('Silakan lengkapi alamat pengiriman Anda terlebih dahulu.');
          setTimeout(() => router.push('/customer/profile'), 1500);
        } else if (json.error?.code === 'PHONE_REQUIRED') {
          setError('Silakan lengkapi nomor telepon profil Anda terlebih dahulu.');
          setTimeout(() => router.push('/customer/profile'), 1500);
        } else {
          setError(json.error?.message || 'Checkout gagal. Silakan coba lagi.');
        }
        return;
      }

      // Store WA URL for fallback link
      const whatsappUrl: string | undefined = json.data.whatsappUrl;

      // Navigate to order summary first
      onUpdateCart();
      onClose();
      router.push(`/customer/orders/${json.data.id}`);

      // Attempt to open WhatsApp in new tab (may be blocked by some browsers)
      if (whatsappUrl) {
        const newWin = window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
        if (!newWin || newWin.closed || typeof newWin.closed === 'undefined') {
          // Popup blocked — the order summary page will show the WA button
          // We already navigated, nothing more needed here
        }
      }
    } catch {
      setError('Gagal memproses checkout. Silakan coba lagi.');
    } finally {
      setCheckingOut(false);
    }
  };

  const hasItems = cart && cart.items.length > 0;
  const hasToken = typeof window !== 'undefined' && Boolean(localStorage.getItem('shafood_token'));

  return (
    <>
      <Drawer anchor="right" open={open} onClose={handleClose}>
        <Box
          sx={{
            width: { xs: '100vw', sm: 420 },
            maxWidth: '100%',
            boxSizing: 'border-box',
            p: { xs: 2, sm: 3 },
            display: 'flex',
            flexDirection: 'column',
            height: '100%',
            bgcolor: '#FAF8F5',
          }}
        >
          {/* Header */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <ShoppingBagIcon color="primary" />
              <Typography variant="h6" sx={{ fontWeight: 800 }}>
                Keranjang Belanja
              </Typography>
            </Box>
            <IconButton onClick={handleClose} size="small" sx={{ bgcolor: 'white', border: '1px solid #E7E2DA' }}>
              <CloseIcon fontSize="small" />
            </IconButton>
          </Box>

          <Divider sx={{ mb: 2 }} />

          {error && (
            <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
              {error}
            </Alert>
          )}

          {waUrl && (
            <Alert
              severity="info"
              sx={{ mb: 2 }}
              action={
                <Button
                  color="inherit"
                  size="small"
                  endIcon={<OpenInNewIcon />}
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Buka WA
                </Button>
              }
            >
              Jendela WhatsApp diblokir. Klik tombol untuk membuka.
            </Alert>
          )}

          {/* Store Info */}
          {cart?.store && (
            <Box sx={{ mb: 2, p: 1.5, bgcolor: '#FFFFFF', border: '1px solid #E7E2DA', borderRadius: 2.5 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'text.primary' }}>
                <StorefrontIcon fontSize="small" color="primary" />
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                  {cart.store.name}
                </Typography>
              </Box>
              <Typography variant="caption" color="text.secondary">
                {cart.store.district}, {cart.store.city}
              </Typography>
            </Box>
          )}

          {/* Items List */}
          <Box sx={{ flexGrow: 1, overflowY: 'auto' }}>
            {!hasItems ? (
              <Box sx={{ py: 8, textAlign: 'center' }}>
                <ShoppingBagIcon sx={{ fontSize: 56, color: 'text.secondary', mb: 1.5, opacity: 0.4 }} />
                <Typography variant="body1" color="text.secondary" sx={{ fontWeight: 600 }}>
                  {hasToken ? 'Keranjang belanja masih kosong' : 'Masuk untuk Menggunakan Keranjang'}
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5, mb: hasToken ? 0 : 2.5 }}>
                  {hasToken
                    ? 'Pilih menu lezat dari toko UMKM untuk memesan.'
                    : 'Silakan masuk sebagai akun Pembeli agar dapat menyimpan menu dan memesan via WhatsApp.'}
                </Typography>
                {!hasToken && (
                  <Button
                    variant="contained"
                    color="primary"
                    onClick={() => {
                      handleClose();
                      router.push('/auth/login');
                    }}
                    sx={{ fontWeight: 700 }}
                  >
                    Masuk Sekarang
                  </Button>
                )}
              </Box>
            ) : (
              <Stack spacing={2}>
                {cart!.items.map((item) => {
                  const isMutating = mutatingItem === item.id;
                  return (
                    <Box
                      key={item.id}
                      sx={{
                        p: 1.75,
                        bgcolor: '#FFFFFF',
                        border: '1px solid #E7E2DA',
                        borderRadius: 2.5,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 1,
                        opacity: isMutating ? 0.5 : 1,
                        transition: 'opacity 0.2s',
                      }}
                    >
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <Box>
                          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                            {item.productName}
                          </Typography>
                          <Typography variant="caption" color="primary.main" sx={{ fontWeight: 700 }}>
                            {formatRupiah(item.price)}
                          </Typography>
                        </Box>
                        <IconButton
                          size="small"
                          color="error"
                          disabled={isMutating || !!mutatingItem}
                          onClick={() => handleRemoveItem(item.id)}
                        >
                          <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                      </Box>

                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 0.5 }}>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <IconButton
                            size="small"
                            sx={{ border: '1px solid #cbd5e1' }}
                            disabled={isMutating || !!mutatingItem}
                            onClick={() => handleUpdateQty(item.id, item.quantity - 1)}
                          >
                            <RemoveIcon fontSize="small" />
                          </IconButton>
                          <Typography variant="body2" sx={{ fontWeight: 700, minWidth: 24, textAlign: 'center' }}>
                            {isMutating ? <CircularProgress size={14} /> : item.quantity}
                          </Typography>
                          <IconButton
                            size="small"
                            sx={{ border: '1px solid #cbd5e1' }}
                            disabled={isMutating || !!mutatingItem || item.quantity >= item.stock}
                            onClick={() => handleUpdateQty(item.id, item.quantity + 1)}
                          >
                            <AddIcon fontSize="small" />
                          </IconButton>
                        </Stack>

                        <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
                          {formatRupiah(item.lineSubtotal)}
                        </Typography>
                      </Box>
                    </Box>
                  );
                })}
              </Stack>
            )}
          </Box>

          {/* Footer Checkout */}
          {hasItems && (
            <Box sx={{ pt: 2, borderTop: '1px solid #e2e8f0', mt: 2 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                <Typography variant="body2" color="text.secondary">
                  Total ({cart!.totalItems} menu)
                </Typography>
                <Typography variant="h6" sx={{ fontWeight: 800, color: 'primary.main' }}>
                  {formatRupiah(cart!.subtotal)}
                </Typography>
              </Box>

              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
                *Ongkos kirim disepakati langsung bersama penjual via WhatsApp.
              </Typography>

              <Stack spacing={1}>
                <Button
                  variant="contained"
                  fullWidth
                  size="large"
                  startIcon={<WhatsAppIcon />}
                  disabled={checkingOut || !!mutatingItem}
                  onClick={handleCheckout}
                  sx={{
                    bgcolor: '#25D366',
                    color: 'white',
                    fontWeight: 700,
                    py: 1.5,
                    '&:hover': { bgcolor: '#1ebc59' },
                  }}
                >
                  {checkingOut ? <CircularProgress size={24} color="inherit" /> : 'Pesan Sekarang via WhatsApp'}
                </Button>

                <Button
                  variant="outlined"
                  color="error"
                  fullWidth
                  size="small"
                  startIcon={clearingCart ? <CircularProgress size={14} color="inherit" /> : <DeleteSweepIcon />}
                  disabled={clearingCart || checkingOut || !!mutatingItem}
                  onClick={handleClearCart}
                  sx={{ fontWeight: 600 }}
                >
                  Kosongkan Keranjang
                </Button>
              </Stack>
            </Box>
          )}
        </Box>
      </Drawer>

      {/* Store Conflict Dialog */}
      {conflictModal && (
        <Dialog open={conflictModal.open} onClose={conflictModal.onCancel} maxWidth="xs" fullWidth>
          <DialogTitle sx={{ fontWeight: 800 }}>Ganti Toko?</DialogTitle>
          <DialogContent>
            <Typography variant="body2" color="text.secondary">
              Keranjang Anda saat ini berisi menu dari toko <b>{conflictModal.currentStoreName}</b>.
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              Sesuai aturan ShaFood, satu pesanan hanya dapat berisi menu dari satu toko. Apakah Anda ingin mengosongkan keranjang sebelumnya dan beralih ke <b>{conflictModal.newStoreName}</b>?
            </Typography>
          </DialogContent>
          <DialogActions sx={{ p: 2 }}>
            <Button onClick={conflictModal.onCancel}>Batal</Button>
            <Button variant="contained" color="warning" onClick={conflictModal.onConfirmSwitch}>
              Kosongkan &amp; Ganti Toko
            </Button>
          </DialogActions>
        </Dialog>
      )}
    </>
  );
}
