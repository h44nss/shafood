'use client';

import * as React from 'react';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Container from '@mui/material/Container';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Button from '@mui/material/Button';
import Grid from '@mui/material/Grid';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import Badge from '@mui/material/Badge';
import Fab from '@mui/material/Fab';
import Snackbar from '@mui/material/Snackbar';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';
import IconButton from '@mui/material/IconButton';
import Avatar from '@mui/material/Avatar';
import Skeleton from '@mui/material/Skeleton';
import CircularProgress from '@mui/material/CircularProgress';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import ShoppingBagIcon from '@mui/icons-material/ShoppingBag';
import RestaurantMenuIcon from '@mui/icons-material/RestaurantMenu';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import CartDrawer, { CartData } from '@/components/CartDrawer';
import ProfileMenu from '@/components/ProfileMenu';
import FoodVisual from '@/components/FoodVisual';

interface Category {
  id: string;
  name: string;
  slug: string;
}

interface Product {
  id: string;
  name: string;
  slug: string;
  description?: string;
  price: string;
  stock: number;
  imageUrl?: string | null;
  category?: Category;
}

interface StoreDetail {
  id: string;
  name: string;
  slug: string;
  description?: string;
  province: string;
  city: string;
  district: string;
  fullAddress: string;
  whatsappSetting?: {
    whatsappNumber: string;
    isActive: boolean;
  };
  products: Product[];
}

export default function StoreDetailPage({ params }: { params: { slug: string } }) {
  const router = useRouter();
  const [store, setStore] = useState<StoreDetail | null>(null);
  const [cart, setCart] = useState<CartData | null>(null);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [menuSearch, setMenuSearch] = useState('');
  const [mutatingId, setMutatingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; severity: 'success' | 'error'; showCartAction?: boolean } | null>(null);

  const [conflictModal, setConflictModal] = useState<{
    open: boolean;
    currentStoreName: string;
    newStoreName: string;
    pendingProductId: string | null;
  }>({
    open: false,
    currentStoreName: '',
    newStoreName: '',
    pendingProductId: null,
  });

  const fetchCart = useCallback(async () => {
    const token = localStorage.getItem('shafood_token');
    const userStr = localStorage.getItem('shafood_user');
    if (!token) return;

    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        if (user.role && user.role !== 'CUSTOMER') return;
      } catch {}
    }

    try {
      const res = await fetch('/api/v1/customer/cart', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success) {
        setCart(json.data);
      }
    } catch {}
  }, []);

  useEffect(() => {
    const fetchStore = async () => {
      try {
        const res = await fetch(`/api/v1/public/stores/${params.slug}`);
        const json = await res.json().catch(() => null);

        if (res.ok && json?.success) {
          setStore(json.data);
        } else {
          setError(json?.error?.message || 'Toko tidak ditemukan');
        }
      } catch {
        setError('Gagal memuat profil toko');
      } finally {
        setLoading(false);
      }
    };

    fetchStore();
    fetchCart();
  }, [params.slug, fetchCart]);

  const handleAddToCart = async (product: Product, replace = false) => {
    const token = localStorage.getItem('shafood_token');
    if (!token) {
      router.push('/auth/login');
      return;
    }

    setMutatingId(product.id);
    try {
      const res = await fetch('/api/v1/customer/cart/items', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          productId: product.id,
          quantity: 1,
          replace,
        }),
      });

      const json = await res.json().catch(() => null);

      if (!res.ok || !json?.success) {
        if (res.status === 401) {
          router.push('/auth/login');
          return;
        }
        if (json?.error?.code === 'CART_STORE_MISMATCH') {
          const currentStore =
            json.error?.details?.find(
              (d: any) => d.field === 'currentStore' || d.field === 'currentStoreName'
            )?.message || 'Toko Lain';
          const newStore =
            json.error?.details?.find(
              (d: any) => d.field === 'newStore' || d.field === 'newStoreName'
            )?.message ||
            store?.name ||
            'Toko Ini';
          setConflictModal({
            open: true,
            currentStoreName: currentStore,
            newStoreName: newStore,
            pendingProductId: product.id,
          });
          return;
        }
        setToast({ message: json?.error?.message || 'Gagal menambahkan menu', severity: 'error' });
        return;
      }

      setCart(json.data);
      setToast({
        message: `${product.name} ditambahkan ke keranjang`,
        severity: 'success',
        showCartAction: true,
      });
    } catch {
      setToast({ message: 'Gagal menghubungi server', severity: 'error' });
    } finally {
      setMutatingId(null);
    }
  };

  const handleStepCartItem = async (product: Product, cartItemId: string, nextQty: number) => {
    const token = localStorage.getItem('shafood_token');
    if (!token) {
      router.push('/auth/login');
      return;
    }

    setMutatingId(product.id);
    try {
      const res =
        nextQty <= 0
          ? await fetch(`/api/v1/customer/cart/items/${cartItemId}`, {
              method: 'DELETE',
              headers: { Authorization: `Bearer ${token}` },
            })
          : await fetch(`/api/v1/customer/cart/items/${cartItemId}`, {
              method: 'PATCH',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({ quantity: nextQty }),
            });

      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setToast({ message: json?.error?.message || 'Gagal memperbarui jumlah item', severity: 'error' });
        return;
      }
      setCart(json.data);
    } catch {
      setToast({ message: 'Gagal menghubungi server', severity: 'error' });
    } finally {
      setMutatingId(null);
    }
  };

  const handleConfirmSwitchStore = async () => {
    if (!conflictModal.pendingProductId) return;
    const prodId = conflictModal.pendingProductId;
    setConflictModal((prev) => ({ ...prev, open: false }));

    const product = store?.products.find((p) => p.id === prodId);
    if (product) {
      await handleAddToCart(product, true);
    }
  };

  const formatRupiah = (val: string | number) => {
    const num = parseFloat(String(val));
    return isNaN(num)
      ? 'Rp0'
      : new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num);
  };

  const productCategories = React.useMemo(() => {
    if (!store?.products) return [];
    const catMap = new Map<string, string>();
    for (const p of store.products) {
      if (p.category) {
        catMap.set(p.category.id, p.category.name);
      }
    }
    return Array.from(catMap.entries()).map(([id, name]) => ({ id, name }));
  }, [store]);

  const filteredProducts = React.useMemo(() => {
    if (!store?.products) return [];
    const q = menuSearch.trim().toLowerCase();
    return store.products.filter((p) => {
      const matchesCat = selectedCategory === 'all' || p.category?.id === selectedCategory;
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [store, selectedCategory, menuSearch]);

  if (loading) {
    return (
      <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', py: 4 }}>
        <Container maxWidth="lg">
          <Skeleton variant="rounded" height={160} sx={{ mb: 4, borderRadius: 4 }} />
          <Grid container spacing={2.5}>
            {[1, 2, 3].map((i) => (
              <Grid item xs={12} sm={6} md={4} key={i}>
                <Card>
                  <Skeleton variant="rectangular" height={146} />
                  <CardContent>
                    <Skeleton variant="text" width="70%" height={28} />
                    <Skeleton variant="text" width="90%" />
                    <Skeleton variant="rounded" height={38} sx={{ mt: 2 }} />
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>
    );
  }

  if (error || !store) {
    return (
      <Container maxWidth="md" sx={{ py: 8, textAlign: 'center' }}>
        <Alert severity="error" sx={{ mb: 3 }}>
          {error || 'Toko tidak ditemukan'}
        </Alert>
        <Button startIcon={<ArrowBackIcon />} onClick={() => router.push('/')}>
          Kembali ke Marketplace
        </Button>
      </Container>
    );
  }

  const storeInitials =
    store.name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join('') || 'UM';

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', pb: 10 }}>
      {/* Sticky Top Navbar */}
      <AppBar
        position="sticky"
        color="inherit"
        elevation={0}
        sx={{
          bgcolor: 'rgba(255, 255, 255, 0.92)',
          backdropFilter: 'blur(10px)',
          borderBottom: '1px solid #E7E2DA',
        }}
      >
        <Container maxWidth="lg">
          <Toolbar disableGutters sx={{ justifyContent: 'space-between', minHeight: 64 }}>
            <Button
              startIcon={<ArrowBackIcon />}
              color="inherit"
              onClick={() => router.push('/')}
              sx={{ fontWeight: 700 }}
            >
              Marketplace
            </Button>

            <Stack direction="row" spacing={{ xs: 0.75, sm: 1.25 }} alignItems="center">
              <Button
                variant="outlined"
                color="primary"
                size="small"
                startIcon={
                  <Badge badgeContent={cart?.totalItems || 0} color="secondary">
                    <ShoppingBagIcon fontSize="small" />
                  </Badge>
                }
                onClick={() => setCartDrawerOpen(true)}
                sx={{
                  borderRadius: 999,
                  borderColor: '#E7E2DA',
                  bgcolor: 'white',
                  minWidth: 'auto',
                  px: { xs: 1.25, sm: 2 },
                  py: 0.75,
                  fontWeight: 700,
                }}
              >
                <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                  Keranjang
                </Box>
              </Button>
              <ProfileMenu />
            </Stack>
          </Toolbar>
        </Container>
      </AppBar>

      {/* Store Identity Hero */}
      <Box sx={{ bgcolor: 'white', borderBottom: '1px solid #E7E2DA', py: { xs: 3, md: 4 } }}>
        <Container maxWidth="lg">
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 3 }}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={{ xs: 2, sm: 2.5 }} alignItems={{ xs: 'flex-start', sm: 'center' }}>
              <Avatar
                sx={{
                  width: { xs: 56, sm: 72 },
                  height: { xs: 56, sm: 72 },
                  bgcolor: 'primary.main',
                  fontSize: { xs: '1.2rem', sm: '1.5rem' },
                  fontWeight: 800,
                  boxShadow: '0 4px 14px rgba(21, 128, 61, 0.22)',
                }}
              >
                {storeInitials}
              </Avatar>
              <Box>
                <Typography variant="h4" sx={{ fontWeight: 800, mb: 0.75, fontSize: { xs: '1.5rem', sm: '2.125rem' } }}>
                  {store.name}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 640, mb: 1.25 }}>
                  {store.description || 'Menyediakan aneka sajian kuliner lokal pilihan yang siap diantar langsung ke rumah Anda.'}
                </Typography>

                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                  <Chip
                    size="small"
                    icon={<LocationOnIcon sx={{ fontSize: 15 }} />}
                    label={`${store.district}, ${store.city}`}
                    color="primary"
                    variant="outlined"
                  />
                  <Chip
                    size="small"
                    icon={<RestaurantMenuIcon sx={{ fontSize: 15 }} />}
                    label={`${store.products.length} Menu Aktif`}
                    variant="outlined"
                    sx={{ borderColor: '#E7E2DA' }}
                  />
                </Stack>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                  {store.fullAddress}, {store.province}
                </Typography>
              </Box>
            </Stack>

            {store.whatsappSetting?.whatsappNumber && (
              <Button
                variant="contained"
                size="medium"
                sx={{
                  width: { xs: '100%', sm: 'auto' },
                  bgcolor: '#25D366',
                  color: 'white',
                  fontWeight: 700,
                  px: 2.5,
                  py: 1.1,
                  '&:hover': { bgcolor: '#1ebc59' },
                }}
                startIcon={<WhatsAppIcon />}
                href={`https://wa.me/${store.whatsappSetting.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Chat Penjual via WA
              </Button>
            )}
          </Box>
        </Container>
      </Box>

      {/* Product Catalog Section */}
      <Container maxWidth="lg" sx={{ py: 4 }}>
        {/* In-store Search & Category Filter */}
        <Box
          sx={{
            p: 2,
            mb: 3.5,
            bgcolor: 'white',
            borderRadius: 3.5,
            border: '1px solid #E7E2DA',
          }}
        >
          <TextField
            fullWidth
            size="small"
            placeholder={`Cari menu di ${store.name}...`}
            value={menuSearch}
            onChange={(e) => setMenuSearch(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" color="action" />
                </InputAdornment>
              ),
              endAdornment: menuSearch ? (
                <InputAdornment position="end">
                  <IconButton size="small" onClick={() => setMenuSearch('')}>
                    <ClearIcon fontSize="small" />
                  </IconButton>
                </InputAdornment>
              ) : null,
            }}
          />

          {productCategories.length > 0 && (
            <Stack
              direction="row"
              spacing={1}
              sx={{
                mt: 1.75,
                overflowX: 'auto',
                pb: 0.5,
                '& .MuiChip-root': { flexShrink: 0 },
              }}
            >
              <Chip
                label="Semua Kategori"
                color={selectedCategory === 'all' ? 'primary' : 'default'}
                variant={selectedCategory === 'all' ? 'filled' : 'outlined'}
                clickable
                onClick={() => setSelectedCategory('all')}
                sx={{ borderColor: '#E7E2DA' }}
              />
              {productCategories.map((c) => (
                <Chip
                  key={c.id}
                  label={c.name}
                  color={selectedCategory === c.id ? 'primary' : 'default'}
                  variant={selectedCategory === c.id ? 'filled' : 'outlined'}
                  clickable
                  onClick={() => setSelectedCategory(c.id)}
                  sx={{ borderColor: '#E7E2DA' }}
                />
              ))}
            </Stack>
          )}
        </Box>

        {filteredProducts.length === 0 ? (
          <Card sx={{ p: 5, textAlign: 'center' }}>
            <RestaurantMenuIcon sx={{ fontSize: 48, color: 'text.secondary', opacity: 0.55, mb: 1.5 }} />
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              Menu Tidak Ditemukan
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              {menuSearch
                ? `Tidak ada menu yang cocok dengan "${menuSearch}" di toko ini.`
                : 'Belum ada menu pada kategori ini.'}
            </Typography>
            {(menuSearch || selectedCategory !== 'all') && (
              <Button
                variant="outlined"
                onClick={() => {
                  setMenuSearch('');
                  setSelectedCategory('all');
                }}
                sx={{ mt: 2 }}
              >
                Tampilkan Semua Menu
              </Button>
            )}
          </Card>
        ) : (
          <Grid container spacing={2.5}>
            {filteredProducts.map((p) => {
              const existingCartItem = cart?.items.find((ci) => ci.productId === p.id);
              const isBusy = mutatingId === p.id;
              return (
                <Grid item xs={12} sm={6} md={4} key={p.id}>
                  <Card
                    sx={{
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      overflow: 'hidden',
                      transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                      '&:hover': {
                        transform: 'translateY(-3px)',
                        boxShadow: '0 10px 24px rgba(28, 25, 23, 0.08)',
                      },
                    }}
                  >
                    <FoodVisual
                      name={p.name}
                      categorySlug={p.category?.slug}
                      categoryName={p.category?.name}
                      imageUrl={p.imageUrl}
                      height={146}
                    />
                    <CardContent sx={{ flexGrow: 1, pb: 1.5 }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 0.4 }}>
                        {p.name}
                      </Typography>
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{
                          mb: 1.5,
                          minHeight: 38,
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                        }}
                      >
                        {p.description || 'Menu lezat siap saji dari bahan pilihan.'}
                      </Typography>

                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                        <Typography
                          variant="h6"
                          sx={{ fontWeight: 800, color: 'primary.main', fontVariantNumeric: 'tabular-nums' }}
                        >
                          {formatRupiah(p.price)}
                        </Typography>
                        <Typography variant="caption" color={p.stock > 0 ? 'text.secondary' : 'error.main'} sx={{ fontWeight: 600 }}>
                          {p.stock > 0 ? `Stok ${p.stock}` : 'Habis'}
                        </Typography>
                      </Box>
                    </CardContent>

                    <Box sx={{ p: 2, pt: 0 }}>
                      {existingCartItem ? (
                        <Box
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            bgcolor: '#F4F0EA',
                            borderRadius: 2.5,
                            p: 0.4,
                            border: '1px solid #E7E2DA',
                          }}
                        >
                          <IconButton
                            size="small"
                            disabled={isBusy}
                            onClick={() => handleStepCartItem(p, existingCartItem.id, existingCartItem.quantity - 1)}
                            sx={{ bgcolor: 'white' }}
                          >
                            <RemoveIcon fontSize="small" />
                          </IconButton>
                          <Typography variant="body2" sx={{ fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
                            {isBusy ? <CircularProgress size={14} /> : `${existingCartItem.quantity} di keranjang`}
                          </Typography>
                          <IconButton
                            size="small"
                            disabled={isBusy || existingCartItem.quantity >= p.stock}
                            onClick={() => handleStepCartItem(p, existingCartItem.id, existingCartItem.quantity + 1)}
                            sx={{ bgcolor: 'primary.main', color: 'white', '&:hover': { bgcolor: 'primary.dark' } }}
                          >
                            <AddIcon fontSize="small" />
                          </IconButton>
                        </Box>
                      ) : (
                        <Button
                          variant="contained"
                          color="secondary"
                          fullWidth
                          startIcon={<AddShoppingCartIcon fontSize="small" />}
                          disabled={p.stock <= 0 || isBusy}
                          onClick={() => handleAddToCart(p)}
                          sx={{ fontWeight: 700 }}
                        >
                          {isBusy ? 'Menambahkan...' : p.stock > 0 ? '+ Tambah ke Keranjang' : 'Stok Habis'}
                        </Button>
                      )}
                    </Box>
                  </Card>
                </Grid>
              );
            })}
          </Grid>
        )}
      </Container>

      {/* Floating Cart Button */}
      {cart && cart.totalItems > 0 && (
        <Box sx={{ position: 'fixed', bottom: { xs: 16, sm: 24 }, right: { xs: 16, sm: 24 }, zIndex: 1000 }}>
          <Badge badgeContent={cart.totalItems} color="secondary" overlap="circular">
            <Fab
              color="primary"
              variant="extended"
              onClick={() => setCartDrawerOpen(true)}
              sx={{
                fontWeight: 700,
                px: { xs: 2, sm: 3 },
                fontSize: { xs: '0.82rem', sm: '0.875rem' },
                boxShadow: '0 8px 24px rgba(21, 128, 61, 0.35)',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              <ShoppingBagIcon sx={{ mr: 1 }} />
              Keranjang • {formatRupiah(cart.subtotal)}
            </Fab>
          </Badge>
        </Box>
      )}

      <CartDrawer
        open={cartDrawerOpen}
        onClose={() => setCartDrawerOpen(false)}
        cart={cart}
        onUpdateCart={fetchCart}
        conflictModal={{
          open: conflictModal.open,
          currentStoreName: conflictModal.currentStoreName,
          newStoreName: conflictModal.newStoreName,
          onCancel: () => setConflictModal((prev) => ({ ...prev, open: false })),
          onConfirmSwitch: handleConfirmSwitchStore,
        }}
      />

      <Snackbar
        open={Boolean(toast)}
        autoHideDuration={3500}
        onClose={() => setToast(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          severity={toast?.severity || 'success'}
          variant="filled"
          onClose={() => setToast(null)}
          action={
            toast?.showCartAction ? (
              <Button
                color="inherit"
                size="small"
                sx={{ fontWeight: 700 }}
                onClick={() => {
                  setToast(null);
                  setCartDrawerOpen(true);
                }}
              >
                Lihat Keranjang
              </Button>
            ) : null
          }
        >
          {toast?.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
