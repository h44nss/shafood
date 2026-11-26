'use client';

import * as React from 'react';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';
import IconButton from '@mui/material/IconButton';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import Alert from '@mui/material/Alert';
import Badge from '@mui/material/Badge';
import Fab from '@mui/material/Fab';
import Snackbar from '@mui/material/Snackbar';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Avatar from '@mui/material/Avatar';
import Skeleton from '@mui/material/Skeleton';
import Divider from '@mui/material/Divider';
import CircularProgress from '@mui/material/CircularProgress';
import StorefrontIcon from '@mui/icons-material/Storefront';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import FastfoodIcon from '@mui/icons-material/Fastfood';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';
import MyLocationIcon from '@mui/icons-material/MyLocation';
import RestaurantMenuIcon from '@mui/icons-material/RestaurantMenu';
import SortIcon from '@mui/icons-material/Sort';
import SearchOffIcon from '@mui/icons-material/SearchOff';
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import ShoppingBagIcon from '@mui/icons-material/ShoppingBag';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CloseIcon from '@mui/icons-material/Close';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import CartDrawer, { CartData } from '@/components/CartDrawer';
import ProfileMenu from '@/components/ProfileMenu';
import FoodVisual from '@/components/FoodVisual';

interface Category {
  id: string;
  name: string;
  slug: string;
}

interface StoreItem {
  id: string;
  name: string;
  slug: string;
  description?: string;
  city: string;
  district: string;
  fullAddress: string;
  tier: number;
  locationBadge: string;
  distanceKm?: number | null;
  withinReach?: boolean | null;
  _count: { products: number };
}

interface ProductItem {
  id: string;
  name: string;
  slug: string;
  description?: string;
  price: string;
  stock: number;
  imageUrl?: string | null;
  tier: number;
  locationBadge: string;
  distanceKm?: number | null;
  withinReach?: boolean | null;
  category?: { id: string; name: string; slug: string };
  store: {
    id: string;
    name: string;
    slug: string;
    city: string;
    district: string;
  };
}

interface RegionOption {
  city: string;
  district: string;
}

type SortOption =
  | 'location'
  | 'products_desc'
  | 'price_asc'
  | 'price_desc'
  | 'newest'
  | 'name_asc';

export default function HomePage() {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
  const [stores, setStores] = useState<StoreItem[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [availableLocations, setAvailableLocations] = useState<RegionOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Cart & buyer role state
  const [userRole, setUserRole] = useState<string | null>(null);
  const [cart, setCart] = useState<CartData | null>(null);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [mutatingProductId, setMutatingProductId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; severity: 'success' | 'error'; showCartAction?: boolean } | null>(null);
  const [conflictModal, setConflictModal] = useState<{
    open: boolean;
    currentStoreName: string;
    newStoreName: string;
    pendingProduct: ProductItem | null;
  }>({
    open: false,
    currentStoreName: '',
    newStoreName: '',
    pendingProduct: null,
  });

  // Location modal state
  const [locationDialogOpen, setLocationDialogOpen] = useState(false);

  // Search, sort, and location input state
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('location');

  const [cityInput, setCityInput] = useState('Tangerang Selatan');
  const [districtInput, setDistrictInput] = useState('Pondok Aren');
  const [appliedCity, setAppliedCity] = useState('Tangerang Selatan');
  const [appliedDistrict, setAppliedDistrict] = useState('Pondok Aren');

  // GPS & reachability radius state
  const [userLat, setUserLat] = useState<number | null>(null);
  const [userLng, setUserLng] = useState<number | null>(null);
  const [radiusKm, setRadiusKm] = useState<number>(10);
  const [detectingGps, setDetectingGps] = useState(false);
  const [gpsStatusText, setGpsStatusText] = useState<string | null>(null);

  const detectBrowserLocation = useCallback((isAutoInit = false) => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      if (!isAutoInit) {
        setGpsStatusText('Browser tidak mendukung deteksi lokasi GPS.');
      }
      return;
    }

    setDetectingGps(true);
    setGpsStatusText('Mendeteksi lokasi Anda...');

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setUserLat(lat);
        setUserLng(lng);
        setSortBy('location');

        try {
          const geoRes = await fetch(`/api/v1/public/geocode?lat=${lat}&lng=${lng}`);
          const geoJson = await geoRes.json().catch(() => null);
          const detectedCity = geoJson?.data?.city || '';
          const detectedDistrict = geoJson?.data?.district || '';

          if (detectedCity) {
            setCityInput(detectedCity);
            setAppliedCity(detectedCity);
          }
          if (detectedDistrict) {
            setDistrictInput(detectedDistrict);
            setAppliedDistrict(detectedDistrict);
          }

          const pref = {
            lat,
            lng,
            city: detectedCity,
            district: detectedDistrict,
            timestamp: Date.now(),
          };
          localStorage.setItem('shafood_location_pref', JSON.stringify(pref));
          setGpsStatusText(
            detectedDistrict || detectedCity
              ? `GPS Aktif: ${detectedDistrict ? `${detectedDistrict}, ` : ''}${detectedCity}`
              : 'Koordinat GPS aktif untuk rekomendasi jarak terdekat'
          );
        } catch {
          setGpsStatusText('Koordinat GPS aktif untuk rekomendasi jarak terdekat');
        } finally {
          setDetectingGps(false);
        }
      },
      () => {
        setDetectingGps(false);
        if (!isAutoInit) {
          setGpsStatusText('Izin lokasi ditolak. Anda tetap bisa memilih daerah secara manual.');
        } else {
          setGpsStatusText(null);
        }
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 }
    );
  }, []);

  const fetchCart = useCallback(async () => {
    const token = localStorage.getItem('shafood_token');
    const userStr = localStorage.getItem('shafood_user');
    if (!token || !userStr) {
      setCart(null);
      return;
    }

    try {
      const u = JSON.parse(userStr);
      if (u.role !== 'CUSTOMER') {
        setCart(null);
        return;
      }

      const res = await fetch('/api/v1/customer/cart', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success) {
        setCart(json.data);
      }
    } catch {}
  }, []);

  // Init location (cached GPS < 15m -> saved customer address -> auto GPS detect) & active cart
  useEffect(() => {
    const token = localStorage.getItem('shafood_token');
    const userStr = localStorage.getItem('shafood_user');

    let usedCachedOrProfileLocation = false;

    try {
      const prefRaw = localStorage.getItem('shafood_location_pref');
      if (prefRaw) {
        const pref = JSON.parse(prefRaw);
        if (pref.timestamp && Date.now() - pref.timestamp < 15 * 60 * 1000) {
          if (typeof pref.lat === 'number' && typeof pref.lng === 'number') {
            setUserLat(pref.lat);
            setUserLng(pref.lng);
            usedCachedOrProfileLocation = true;
          }
          if (pref.city) {
            setCityInput(pref.city);
            setAppliedCity(pref.city);
          }
          if (pref.district) {
            setDistrictInput(pref.district);
            setAppliedDistrict(pref.district);
          }
          if (pref.district || pref.city) {
            setGpsStatusText(`GPS Aktif: ${pref.district ? `${pref.district}, ` : ''}${pref.city || ''}`);
          }
        }
      }
    } catch {}

    if (token && userStr) {
      try {
        const u = JSON.parse(userStr);
        setUserRole(u.role || null);
        if (u.role === 'CUSTOMER') {
          fetchCart();
          if (!usedCachedOrProfileLocation) {
            fetch('/api/v1/customer/address', {
              headers: { Authorization: `Bearer ${token}` },
            })
              .then((res) => res.json())
              .then((json) => {
                if (json.success && json.data) {
                  if (json.data.city) {
                    setCityInput(json.data.city);
                    setAppliedCity(json.data.city);
                  }
                  if (json.data.district) {
                    setDistrictInput(json.data.district);
                    setAppliedDistrict(json.data.district);
                  }
                } else {
                  detectBrowserLocation(true);
                }
              })
              .catch(() => detectBrowserLocation(true));
            return;
          }
        }
      } catch {}
    }

    if (!usedCachedOrProfileLocation) {
      detectBrowserLocation(true);
    }
  }, [fetchCart, detectBrowserLocation]);

  // Debounce search text & manual city/district inputs cleanly
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 280);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setAppliedCity(cityInput.trim());
      setAppliedDistrict(districtInput.trim());
    }, 280);
    return () => clearTimeout(timer);
  }, [cityInput, districtInput]);

  const loadFeed = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const storeSort =
        sortBy === 'price_asc' || sortBy === 'price_desc' ? 'location' : sortBy;
      const productSort =
        sortBy === 'products_desc' || sortBy === 'name_asc' ? 'location' : sortBy;

      const storeParams = new URLSearchParams();
      if (appliedCity) storeParams.set('city', appliedCity);
      if (appliedDistrict) storeParams.set('district', appliedDistrict);
      if (userLat !== null && userLng !== null) {
        storeParams.set('lat', String(userLat));
        storeParams.set('lng', String(userLng));
        storeParams.set('radiusKm', String(radiusKm));
      }
      if (debouncedSearch) storeParams.set('q', debouncedSearch);
      if (selectedCategoryId) storeParams.set('categoryId', selectedCategoryId);
      storeParams.set('sortBy', storeSort);

      const productParams = new URLSearchParams();
      if (appliedCity) productParams.set('city', appliedCity);
      if (appliedDistrict) productParams.set('district', appliedDistrict);
      if (userLat !== null && userLng !== null) {
        productParams.set('lat', String(userLat));
        productParams.set('lng', String(userLng));
        productParams.set('radiusKm', String(radiusKm));
      }
      if (debouncedSearch) productParams.set('q', debouncedSearch);
      if (selectedCategoryId) productParams.set('categoryId', selectedCategoryId);
      productParams.set('sortBy', productSort);
      productParams.set('limit', '12');

      const [storeRes, prodRes, catRes] = await Promise.all([
        fetch(`/api/v1/public/stores?${storeParams.toString()}`),
        fetch(`/api/v1/public/products?${productParams.toString()}`),
        fetch('/api/v1/public/categories'),
      ]);

      const storeJson = await storeRes.json().catch(() => null);
      const prodJson = await prodRes.json().catch(() => null);
      const catJson = await catRes.json().catch(() => null);

      if (catRes.ok && catJson?.success) {
        setCategories(catJson.data);
      }

      if (storeRes.ok && storeJson?.success) {
        setStores(storeJson.data);
        if (Array.isArray(storeJson.meta?.availableLocations)) {
          setAvailableLocations(storeJson.meta.availableLocations);
        }
      } else {
        setError(storeJson?.error?.message || 'Gagal memuat daftar toko');
      }

      if (prodRes.ok && prodJson?.success) {
        setProducts(prodJson.data);
      }
    } catch {
      setError('Gagal menghubungi server');
    } finally {
      setLoading(false);
    }
  }, [appliedCity, appliedDistrict, userLat, userLng, radiusKm, debouncedSearch, selectedCategoryId, sortBy]);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  const handleApplyPresetLocation = (newCity: string, newDistrict: string) => {
    setUserLat(null);
    setUserLng(null);
    setGpsStatusText(null);
    setCityInput(newCity);
    setDistrictInput(newDistrict);
    setAppliedCity(newCity);
    setAppliedDistrict(newDistrict);
  };

  const handleResetAllFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setSelectedCategoryId('');
    setSortBy('location');
  };

  const handleResetLocation = () => {
    setUserLat(null);
    setUserLng(null);
    setGpsStatusText(null);
    localStorage.removeItem('shafood_location_pref');
    setCityInput('');
    setDistrictInput('');
    setAppliedCity('');
    setAppliedDistrict('');
  };

  const handleAddToCart = async (product: ProductItem, replace = false) => {
    const token = localStorage.getItem('shafood_token');
    if (!token) {
      router.push('/auth/login');
      return;
    }

    setMutatingProductId(product.id);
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
            )?.message || product.store.name;
          setConflictModal({
            open: true,
            currentStoreName: currentStore,
            newStoreName: newStore,
            pendingProduct: product,
          });
          return;
        }
        setToast({
          message: json?.error?.message || 'Gagal menambahkan menu ke keranjang',
          severity: 'error',
        });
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
      setMutatingProductId(null);
    }
  };

  const handleStepCartItem = async (product: ProductItem, cartItemId: string, nextQty: number) => {
    const token = localStorage.getItem('shafood_token');
    if (!token) {
      router.push('/auth/login');
      return;
    }

    setMutatingProductId(product.id);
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
        setToast({
          message: json?.error?.message || 'Gagal memperbarui jumlah item',
          severity: 'error',
        });
        return;
      }
      setCart(json.data);
    } catch {
      setToast({ message: 'Gagal menghubungi server', severity: 'error' });
    } finally {
      setMutatingProductId(null);
    }
  };

  const handleConfirmSwitchStore = async () => {
    const pending = conflictModal.pendingProduct;
    setConflictModal((prev) => ({ ...prev, open: false, pendingProduct: null }));
    if (pending) {
      await handleAddToCart(pending, true);
    }
  };

  const formatRupiah = (val: string | number) => {
    const num = parseFloat(String(val));
    return isNaN(num)
      ? 'Rp0'
      : new Intl.NumberFormat('id-ID', {
          style: 'currency',
          currency: 'IDR',
          minimumFractionDigits: 0,
        }).format(num);
  };

  const getStoreInitials = (name: string) =>
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join('') || 'UM';

  const selectedCategoryName =
    categories.find((c) => c.id === selectedCategoryId)?.name || '';

  const hasActiveFilter = Boolean(debouncedSearch || selectedCategoryId);
  const hasLocationInput = Boolean(appliedCity || appliedDistrict);
  const noLocalStoreMatch =
    hasLocationInput &&
    stores.length > 0 &&
    !stores.some((s) => s.tier === 1 || s.tier === 2);

  const regionChips: RegionOption[] = React.useMemo(() => {
    const defaults: RegionOption[] = [
      { city: 'Tangerang Selatan', district: 'Pondok Aren' },
      { city: 'Tangerang Selatan', district: 'Ciputat' },
      { city: 'Jakarta Selatan', district: 'Tebet' },
    ];
    const map = new Map<string, RegionOption>();
    for (const loc of [...availableLocations, ...defaults]) {
      const key = `${loc.city.toLowerCase()}::${loc.district.toLowerCase()}`;
      if (!map.has(key)) map.set(key, loc);
    }
    return Array.from(map.values()).slice(0, 6);
  }, [availableLocations]);

  const selectedRegionDropdownValue = React.useMemo(() => {
    if (userLat !== null && userLng !== null) {
      return '__GPS__';
    }
    const match = availableLocations.find(
      (l) =>
        l.city.toLowerCase() === appliedCity.toLowerCase() &&
        l.district.toLowerCase() === appliedDistrict.toLowerCase()
    );
    if (match) {
      return `${match.city}::${match.district}`;
    }
    if (appliedCity && appliedDistrict) {
      return '__MANUAL__';
    }
    return '';
  }, [userLat, userLng, availableLocations, appliedCity, appliedDistrict]);

  const locationPillLabel =
    userLat !== null
      ? `${appliedDistrict || appliedCity || 'GPS Aktif'} • ${radiusKm} km`
      : hasLocationInput
      ? `${appliedDistrict ? `${appliedDistrict}, ` : ''}${appliedCity}`
      : 'Semua Daerah';

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', bgcolor: 'background.default' }}>
      {/* Top Sticky Navigation */}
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
          <Toolbar disableGutters sx={{ justifyContent: 'space-between', gap: 1.5, minHeight: 68 }}>
            {/* Brand + Interactive Location Pill */}
            <Stack direction="row" spacing={2} alignItems="center" sx={{ minWidth: 0 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
                <Box
                  sx={{
                    width: 36,
                    height: 36,
                    borderRadius: 2.5,
                    bgcolor: 'primary.main',
                    color: 'white',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <FastfoodIcon sx={{ fontSize: 20 }} />
                </Box>
                <Typography variant="h6" sx={{ fontWeight: 800, color: 'text.primary', letterSpacing: '-0.03em' }}>
                  ShaFood
                </Typography>
              </Box>

              <Button
                onClick={() => setLocationDialogOpen(true)}
                size="small"
                startIcon={
                  detectingGps ? (
                    <CircularProgress size={14} color="primary" />
                  ) : (
                    <LocationOnIcon sx={{ color: userLat !== null ? 'primary.main' : 'secondary.main' }} />
                  )
                }
                endIcon={<KeyboardArrowDownIcon fontSize="small" />}
                sx={{
                  display: { xs: 'none', md: 'inline-flex' },
                  bgcolor: '#F4F0EA',
                  color: 'text.primary',
                  border: '1px solid #E7E2DA',
                  borderRadius: 999,
                  px: 1.75,
                  py: 0.7,
                  maxWidth: 300,
                  '&:hover': { bgcolor: '#EAE3D8' },
                }}
              >
                <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>
                  {detectingGps ? 'Mendeteksi lokasi...' : locationPillLabel}
                </Typography>
              </Button>
            </Stack>

            {/* Right Controls */}
            <Stack direction="row" spacing={{ xs: 0.75, sm: 1.25 }} alignItems="center">
              {(userRole === null || userRole === 'CUSTOMER') && (
                <Button
                  variant="outlined"
                  color="primary"
                  size="small"
                  onClick={() => setCartDrawerOpen(true)}
                  startIcon={
                    <Badge badgeContent={cart?.totalItems || 0} color="secondary">
                      <ShoppingBagIcon fontSize="small" />
                    </Badge>
                  }
                  sx={{
                    fontWeight: 700,
                    borderRadius: 999,
                    borderColor: '#E7E2DA',
                    bgcolor: 'white',
                    minWidth: 'auto',
                    px: { xs: 1.25, sm: 2 },
                    py: 0.75,
                    '&:hover': { bgcolor: '#F4F0EA', borderColor: '#D6CEC2' },
                  }}
                >
                  <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                    Keranjang
                  </Box>
                </Button>
              )}
              <ProfileMenu onLogout={() => window.location.reload()} />
            </Stack>
          </Toolbar>
        </Container>
      </AppBar>

      {/* Compact Editorial Culinary Header */}
      <Box
        sx={{
          position: 'relative',
          color: 'white',
          py: { xs: 3.5, md: 4.5 },
          background:
            'radial-gradient(circle at 88% 20%, rgba(217, 93, 36, 0.28) 0%, transparent 45%), linear-gradient(135deg, #14532D 0%, #15803D 100%)',
          borderBottom: '1px solid #14532D',
        }}
      >
        <Container maxWidth="lg">
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 3 }}>
            <Box sx={{ maxWidth: 680 }}>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5, flexWrap: 'wrap' }} useFlexGap>
                <Chip
                  size="small"
                  icon={<WhatsAppIcon sx={{ color: '#4ADE80 !important', fontSize: 16 }} />}
                  label="Pesan Langsung via WhatsApp Toko"
                  sx={{
                    bgcolor: 'rgba(255,255,255,0.14)',
                    color: 'white',
                    fontWeight: 600,
                    border: '1px solid rgba(255,255,255,0.18)',
                  }}
                />
                <Chip
                  size="small"
                  label="Tanpa Biaya Tambahan Aplikasi"
                  sx={{
                    bgcolor: 'rgba(255,255,255,0.1)',
                    color: 'rgba(255,255,255,0.92)',
                    fontWeight: 500,
                  }}
                />
              </Stack>

              <Typography
                variant="h4"
                component="h1"
                sx={{ fontWeight: 800, lineHeight: 1.18, mb: 1, fontSize: { xs: '1.65rem', md: '2.25rem' } }}
              >
                Kuliner UMKM Lokal di Sekitar Anda
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.9, maxWidth: 560, lineHeight: 1.6 }}>
                Temukan makanan rumahan dan jajanan UMKM terdekat. Pilih menu favoritmu, lalu kirim pesanan rapi langsung ke WhatsApp resmi penjual.
              </Typography>
            </Box>

            {/* Quick Location Controls */}
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1}
              alignItems={{ xs: 'stretch', sm: 'center' }}
              sx={{
                width: { xs: '100%', md: 'auto' },
                bgcolor: 'rgba(255, 255, 255, 0.12)',
                p: 1,
                borderRadius: 3,
                border: '1px solid rgba(255,255,255,0.18)',
                backdropFilter: 'blur(8px)',
              }}
            >
              <Button
                size="small"
                variant="contained"
                onClick={() => detectBrowserLocation(false)}
                disabled={detectingGps}
                startIcon={detectingGps ? <CircularProgress size={14} color="inherit" /> : <MyLocationIcon fontSize="small" />}
                sx={{
                  bgcolor: 'white',
                  color: 'primary.dark',
                  fontWeight: 700,
                  '&:hover': { bgcolor: '#F4F0EA' },
                }}
              >
                {detectingGps ? 'Mendeteksi...' : 'Gunakan GPS'}
              </Button>
              <Button
                size="small"
                variant="text"
                onClick={() => setLocationDialogOpen(true)}
                endIcon={<KeyboardArrowDownIcon fontSize="small" />}
                sx={{ color: 'white', fontWeight: 600, '&:hover': { bgcolor: 'rgba(255,255,255,0.1)' } }}
              >
                {locationPillLabel}
              </Button>
            </Stack>
          </Box>
        </Container>
      </Box>

      {/* Main Discovery Feed */}
      <Container maxWidth="lg" sx={{ py: { xs: 3, md: 4 }, pb: { xs: 11, md: 6 } }}>
        {/* Search, Sort & Category Filter Bar */}
        <Box
          sx={{
            p: { xs: 2, sm: 2.5 },
            mb: 4,
            bgcolor: 'background.paper',
            borderRadius: 4,
            border: '1px solid #E7E2DA',
            boxShadow: '0 2px 10px rgba(28, 25, 23, 0.03)',
          }}
        >
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5}>
            <TextField
              fullWidth
              size="small"
              placeholder="Cari menu makanan, nama toko, atau daerah (kota/kecamatan)..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon color="action" fontSize="small" />
                  </InputAdornment>
                ),
                endAdornment: searchInput ? (
                  <InputAdornment position="end">
                    <IconButton size="small" aria-label="Hapus pencarian" onClick={() => setSearchInput('')}>
                      <ClearIcon fontSize="small" />
                    </IconButton>
                  </InputAdornment>
                ) : null,
              }}
            />

            <FormControl size="small" sx={{ minWidth: { xs: '100%', md: 230 } }}>
              <InputLabel id="sort-select-label">Urutkan</InputLabel>
              <Select
                labelId="sort-select-label"
                value={sortBy}
                label="Urutkan"
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                startAdornment={
                  <InputAdornment position="start">
                    <SortIcon fontSize="small" color="action" />
                  </InputAdornment>
                }
              >
                <MenuItem value="location">Prioritas Lokasi / Terdekat</MenuItem>
                <MenuItem value="products_desc">Toko Menu Terbanyak</MenuItem>
                <MenuItem value="price_asc">Harga Menu Termurah</MenuItem>
                <MenuItem value="price_desc">Harga Menu Termahal</MenuItem>
                <MenuItem value="newest">Terbaru</MenuItem>
                <MenuItem value="name_asc">Nama Toko A–Z</MenuItem>
              </Select>
            </FormControl>
          </Stack>

          {categories.length > 0 && (
            <Stack
              direction="row"
              spacing={1}
              sx={{
                mt: 2,
                overflowX: 'auto',
                pb: 0.5,
                '& .MuiChip-root': { flexShrink: 0 },
              }}
            >
              <Chip
                label="Semua Menu"
                color={selectedCategoryId === '' ? 'primary' : 'default'}
                variant={selectedCategoryId === '' ? 'filled' : 'outlined'}
                clickable
                onClick={() => setSelectedCategoryId('')}
                sx={{ borderColor: '#E7E2DA' }}
              />
              {categories.map((c) => (
                <Chip
                  key={c.id}
                  label={c.name}
                  color={selectedCategoryId === c.id ? 'primary' : 'default'}
                  variant={selectedCategoryId === c.id ? 'filled' : 'outlined'}
                  clickable
                  onClick={() => setSelectedCategoryId(c.id)}
                  sx={{ borderColor: '#E7E2DA' }}
                />
              ))}
            </Stack>
          )}
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 3, borderRadius: 3 }} onClose={() => setError(null)}>
            {error}
          </Alert>
        )}

        {!loading && noLocalStoreMatch && (
          <Alert
            severity="info"
            sx={{ mb: 3, borderRadius: 3, bgcolor: '#F4F0EA', color: 'text.primary', border: '1px solid #E7E2DA' }}
            action={
              <Button color="primary" size="small" onClick={handleResetLocation}>
                Semua Daerah
              </Button>
            }
          >
            Belum ada toko terdaftar di{' '}
            <b>{appliedDistrict ? `${appliedDistrict}, ` : ''}{appliedCity}</b>. Menampilkan toko aktif dari daerah lainnya.
          </Alert>
        )}

        {loading ? (
          <Stack spacing={5}>
            <Grid container spacing={2.5}>
              {[1, 2, 3, 4, 5, 6].map((idx) => (
                <Grid item xs={12} sm={6} md={4} key={idx}>
                  <Card>
                    <Skeleton variant="rectangular" height={148} />
                    <CardContent>
                      <Skeleton variant="text" width="70%" height={28} />
                      <Skeleton variant="text" width="90%" />
                      <Skeleton variant="text" width="40%" height={26} sx={{ mt: 1 }} />
                      <Skeleton variant="rounded" height={38} sx={{ mt: 2 }} />
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </Stack>
        ) : (
          <Stack spacing={6}>
            {/* Section 1: Menu Kuliner Pilihan */}
            <Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2.5, flexWrap: 'wrap', gap: 1 }}>
                <Box>
                  <Typography variant="h5" sx={{ fontWeight: 800 }}>
                    {hasActiveFilter ? 'Hasil Pencarian Menu' : 'Menu Kuliner Pilihan'}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {selectedCategoryName ? `Kategori: ${selectedCategoryName} • ` : ''}
                    {debouncedSearch ? `Kata kunci: "${debouncedSearch}" • ` : ''}
                    {userLat !== null && sortBy === 'location'
                      ? `Diurutkan berdasarkan GPS (radius ${radiusKm} km)${hasLocationInput ? ` • ${appliedDistrict ? `${appliedDistrict}, ` : ''}${appliedCity}` : ''}`
                      : hasLocationInput
                      ? `Prioritas daerah: ${appliedDistrict ? `${appliedDistrict}, ` : ''}${appliedCity}`
                      : 'Menampilkan seluruh menu aktif'}
                  </Typography>
                </Box>
                {hasActiveFilter && (
                  <Button size="small" variant="outlined" onClick={handleResetAllFilters}>
                    Reset Filter
                  </Button>
                )}
              </Box>

              {products.length === 0 ? (
                <Card sx={{ p: 5, textAlign: 'center', bgcolor: 'white' }}>
                  <SearchOffIcon sx={{ fontSize: 50, color: 'text.secondary', opacity: 0.55, mb: 1.5 }} />
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>
                    Menu Tidak Ditemukan
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75, maxWidth: 500, mx: 'auto' }}>
                    {debouncedSearch && selectedCategoryName
                      ? `Maaf, menu "${debouncedSearch}" pada kategori "${selectedCategoryName}" belum tersedia saat ini. Coba kata kunci lain atau pilih kategori lain.`
                      : debouncedSearch
                      ? `Maaf, menu dengan kata kunci "${debouncedSearch}" tidak ditemukan. Coba periksa ejaan atau cari menu lainnya.`
                      : selectedCategoryName
                      ? `Belum ada menu yang tersedia pada kategori "${selectedCategoryName}" saat ini.`
                      : 'Belum ada menu makanan yang tersedia saat ini.'}
                  </Typography>
                  {hasActiveFilter && (
                    <Button variant="contained" color="primary" onClick={handleResetAllFilters} sx={{ mt: 2.5 }}>
                      Tampilkan Semua Menu
                    </Button>
                  )}
                </Card>
              ) : (
                <Grid container spacing={2.5}>
                  {products.map((p) => {
                    const existingCartItem = cart?.items.find((ci) => ci.productId === p.id);
                    const isBusy = mutatingProductId === p.id;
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
                            badge={
                              <Chip
                                label={p.locationBadge}
                                size="small"
                                sx={{
                                  bgcolor:
                                    p.tier === 1
                                      ? '#15803D'
                                      : p.tier === 2
                                      ? '#D97706'
                                      : 'rgba(28, 25, 23, 0.75)',
                                  color: 'white',
                                  fontWeight: 700,
                                  fontSize: '0.7rem',
                                  backdropFilter: 'blur(4px)',
                                }}
                              />
                            }
                          />

                          <CardContent sx={{ flexGrow: 1, pb: 1.5 }}>
                            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 0.4, lineHeight: 1.3 }}>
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

                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', mb: 1 }}>
                              <Typography
                                variant="h6"
                                sx={{
                                  fontWeight: 800,
                                  color: 'primary.main',
                                  fontVariantNumeric: 'tabular-nums',
                                }}
                              >
                                {formatRupiah(p.price)}
                              </Typography>
                              <Typography
                                variant="caption"
                                color={p.stock > 0 ? 'text.secondary' : 'error.main'}
                                sx={{ fontWeight: 600 }}
                              >
                                {p.stock > 0 ? `Stok ${p.stock}` : 'Habis'}
                              </Typography>
                            </Box>

                            <Box
                              component="a"
                              href={`/stores/${p.store.slug}`}
                              sx={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 0.6,
                                color: 'text.secondary',
                                textDecoration: 'none',
                                '&:hover': { color: 'primary.main' },
                              }}
                            >
                              <StorefrontIcon sx={{ fontSize: 15 }} />
                              <Typography variant="caption" noWrap sx={{ fontWeight: 600 }}>
                                {p.store.name} • {p.store.district}
                              </Typography>
                            </Box>
                          </CardContent>

                          <Box sx={{ p: 2, pt: 0 }}>
                            {existingCartItem ? (
                              <Stack direction="row" spacing={1} alignItems="center">
                                <Box
                                  sx={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    flexGrow: 1,
                                    bgcolor: '#F4F0EA',
                                    borderRadius: 2.5,
                                    p: 0.4,
                                    border: '1px solid #E7E2DA',
                                  }}
                                >
                                  <IconButton
                                    size="small"
                                    disabled={isBusy}
                                    onClick={() =>
                                      handleStepCartItem(p, existingCartItem.id, existingCartItem.quantity - 1)
                                    }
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
                                    onClick={() =>
                                      handleStepCartItem(p, existingCartItem.id, existingCartItem.quantity + 1)
                                    }
                                    sx={{ bgcolor: 'primary.main', color: 'white', '&:hover': { bgcolor: 'primary.dark' } }}
                                  >
                                    <AddIcon fontSize="small" />
                                  </IconButton>
                                </Box>
                              </Stack>
                            ) : (
                              <Stack direction="row" spacing={1}>
                                <Button
                                  variant="contained"
                                  color="secondary"
                                  fullWidth
                                  startIcon={<AddShoppingCartIcon fontSize="small" />}
                                  disabled={p.stock <= 0 || isBusy}
                                  onClick={() => handleAddToCart(p)}
                                  sx={{ fontWeight: 700 }}
                                >
                                  {isBusy ? 'Menambah...' : p.stock > 0 ? 'Tambah' : 'Habis'}
                                </Button>
                                <Button
                                  variant="outlined"
                                  color="inherit"
                                  href={`/stores/${p.store.slug}`}
                                  sx={{
                                    borderColor: '#E7E2DA',
                                    color: 'text.primary',
                                    minWidth: 'auto',
                                    px: 1.5,
                                    '&:hover': { bgcolor: '#F4F0EA', borderColor: '#D6CEC2' },
                                  }}
                                >
                                  Toko
                                </Button>
                              </Stack>
                            )}
                          </Box>
                        </Card>
                      </Grid>
                    );
                  })}
                </Grid>
              )}
            </Box>

            <Divider />

            {/* Section 2: Daftar Toko & Kuliner */}
            <Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2.5, flexWrap: 'wrap', gap: 1 }}>
                <Box>
                  <Typography variant="h5" sx={{ fontWeight: 800 }}>
                    Daftar Toko &amp; Kuliner
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {userLat !== null && sortBy === 'location'
                      ? `Diurutkan berdasarkan GPS (radius ${radiusKm} km)${hasLocationInput ? ` • ${appliedDistrict ? `${appliedDistrict}, ` : ''}${appliedCity}` : ''}`
                      : hasLocationInput
                      ? `Diurutkan berdasarkan kedekatan: ${appliedDistrict ? `${appliedDistrict}, ` : ''}${appliedCity}`
                      : 'Menampilkan seluruh toko UMKM aktif'}
                  </Typography>
                </Box>
              </Box>

              {stores.length === 0 ? (
                <Card sx={{ p: 5, textAlign: 'center', bgcolor: 'white' }}>
                  <StorefrontIcon sx={{ fontSize: 48, color: 'text.secondary', mb: 1.5 }} />
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>
                    {hasActiveFilter ? 'Toko atau Kuliner Tidak Ditemukan' : 'Belum Ada Toko yang Ditemukan'}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, maxWidth: 500, mx: 'auto' }}>
                    {hasActiveFilter
                      ? `Tidak ada toko yang cocok dengan pencarian "${debouncedSearch || selectedCategoryName}". Silakan ubah kata kunci atau reset filter.`
                      : 'Belum ada pedagang yang mempublikasikan menu saat ini. Anda dapat mendaftar untuk membuka toko kuliner pertama!'}
                  </Typography>
                  {hasActiveFilter ? (
                    <Button variant="contained" color="primary" onClick={handleResetAllFilters} sx={{ mt: 2.5 }}>
                      Tampilkan Semua Toko
                    </Button>
                  ) : (
                    <Button variant="contained" color="secondary" href="/auth/register" sx={{ mt: 2.5 }}>
                      Buka Toko Sekarang
                    </Button>
                  )}
                </Card>
              ) : (
                <Grid container spacing={2.5}>
                  {stores.map((s) => (
                    <Grid item xs={12} sm={6} md={4} key={s.id}>
                      <Card
                        sx={{
                          height: '100%',
                          display: 'flex',
                          flexDirection: 'column',
                          transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                          '&:hover': {
                            transform: 'translateY(-3px)',
                            boxShadow: '0 10px 24px rgba(28, 25, 23, 0.08)',
                          },
                        }}
                      >
                        <CardContent sx={{ flexGrow: 1 }}>
                          <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1.75 }}>
                            <Avatar
                              sx={{
                                width: 46,
                                height: 46,
                                bgcolor: s.tier === 1 ? 'primary.main' : 'secondary.main',
                                fontWeight: 800,
                                fontSize: '1rem',
                              }}
                            >
                              {getStoreInitials(s.name)}
                            </Avatar>
                            <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                              <Typography variant="subtitle1" sx={{ fontWeight: 800, lineHeight: 1.25 }} noWrap>
                                {s.name}
                              </Typography>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.4, color: 'text.secondary', mt: 0.25 }}>
                                <LocationOnIcon sx={{ fontSize: 14 }} />
                                <Typography variant="caption" noWrap>
                                  {s.district}, {s.city}
                                </Typography>
                              </Box>
                            </Box>
                          </Stack>

                          <Stack direction="row" spacing={1} sx={{ mb: 1.5 }} flexWrap="wrap" useFlexGap>
                            <Chip
                              label={s.locationBadge}
                              size="small"
                              color={s.tier === 1 ? 'success' : s.tier === 2 ? 'warning' : 'default'}
                              variant={s.tier === 1 ? 'filled' : 'outlined'}
                            />
                            <Chip
                              icon={<RestaurantMenuIcon sx={{ fontSize: 14 }} />}
                              label={`${s._count.products} Menu`}
                              size="small"
                              variant="outlined"
                              sx={{ borderColor: '#E7E2DA' }}
                            />
                          </Stack>

                          <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{
                              minHeight: 40,
                              display: '-webkit-box',
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: 'vertical',
                              overflow: 'hidden',
                            }}
                          >
                            {s.description || 'Menyediakan aneka menu kuliner lokal lezat.'}
                          </Typography>
                        </CardContent>

                        <Box sx={{ p: 2, pt: 0 }}>
                          <Button
                            variant="contained"
                            color="primary"
                            fullWidth
                            href={`/stores/${s.slug}`}
                            endIcon={<ArrowForwardIcon fontSize="small" />}
                          >
                            Lihat Menu &amp; Pesan
                          </Button>
                        </Box>
                      </Card>
                    </Grid>
                  ))}
                </Grid>
              )}
            </Box>
          </Stack>
        )}
      </Container>

      {/* Location & Radius Dialog */}
      <Dialog
        open={locationDialogOpen}
        onClose={() => setLocationDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 800 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <MyLocationIcon color="primary" />
            Cari &amp; Urutkan Daerah
          </Box>
          <IconButton size="small" onClick={() => setLocationDialogOpen(false)}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.25} sx={{ pt: 0.5 }}>
            <Box
              sx={{
                p: 1.75,
                borderRadius: 2.5,
                bgcolor: '#F4F0EA',
                border: '1px solid #E7E2DA',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 1.5,
              }}
            >
              <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                  Deteksi Lokasi Otomatis (GPS)
                </Typography>
                <Typography variant="caption" color={userLat !== null ? 'success.main' : 'text.secondary'}>
                  {gpsStatusText || 'Temukan toko terdekat sesuai posisi Anda saat ini.'}
                </Typography>
              </Box>
              <Button
                size="small"
                variant="contained"
                startIcon={detectingGps ? <CircularProgress size={14} color="inherit" /> : <MyLocationIcon fontSize="small" />}
                disabled={detectingGps}
                onClick={() => detectBrowserLocation(false)}
              >
                {detectingGps ? 'Mendeteksi...' : 'Deteksi GPS'}
              </Button>
            </Box>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
              <FormControl size="small" fullWidth>
                <InputLabel>Pilih Daerah</InputLabel>
                <Select
                  label="Pilih Daerah"
                  value={selectedRegionDropdownValue}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === '__GPS__') {
                      detectBrowserLocation(false);
                      return;
                    }
                    if (!val) {
                      handleResetLocation();
                      return;
                    }
                    if (val === '__MANUAL__') return;
                    const [newCity, newDistrict] = val.split('::');
                    handleApplyPresetLocation(newCity || '', newDistrict || '');
                    setSortBy('location');
                  }}
                >
                  {userLat !== null && userLng !== null && (
                    <MenuItem value="__GPS__">
                      Sesuai GPS: {appliedDistrict ? `${appliedDistrict}, ` : ''}
                      {appliedCity || 'Lokasi Aktif'} ({radiusKm} km)
                    </MenuItem>
                  )}
                  <MenuItem value="">Semua Daerah (Urutan Default)</MenuItem>
                  {selectedRegionDropdownValue === '__MANUAL__' && (
                    <MenuItem value="__MANUAL__">
                      {appliedDistrict}, {appliedCity}
                    </MenuItem>
                  )}
                  {availableLocations.map((loc) => (
                    <MenuItem
                      key={`${loc.city}::${loc.district}`}
                      value={`${loc.city}::${loc.district}`}
                    >
                      {loc.district}, {loc.city}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <FormControl size="small" sx={{ minWidth: { xs: '100%', sm: 165 } }}>
                <InputLabel>Radius Jangkauan</InputLabel>
                <Select
                  label="Radius Jangkauan"
                  value={radiusKm}
                  onChange={(e) => {
                    const nextRadius = Number(e.target.value);
                    setRadiusKm(nextRadius);
                    setSortBy('location');
                    if (userLat === null || userLng === null) {
                      detectBrowserLocation(false);
                    }
                  }}
                >
                  <MenuItem value={5}>Radius 5 km</MenuItem>
                  <MenuItem value={10}>Radius 10 km</MenuItem>
                  <MenuItem value={20}>Radius 20 km</MenuItem>
                </Select>
              </FormControl>
            </Stack>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
              <TextField
                size="small"
                label="Kota / Kabupaten"
                fullWidth
                value={cityInput}
                onChange={(e) => {
                  setUserLat(null);
                  setUserLng(null);
                  setGpsStatusText(null);
                  setCityInput(e.target.value);
                }}
                placeholder="Contoh: Tangerang Selatan"
              />
              <TextField
                size="small"
                label="Kecamatan"
                fullWidth
                value={districtInput}
                onChange={(e) => {
                  setUserLat(null);
                  setUserLng(null);
                  setGpsStatusText(null);
                  setDistrictInput(e.target.value);
                }}
                placeholder="Contoh: Pondok Aren"
              />
            </Stack>

            <Box>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                Pintasan Daerah:
              </Typography>
              <Stack direction="row" spacing={0.8} flexWrap="wrap" useFlexGap>
                {regionChips.map((loc) => {
                  const isSelected =
                    appliedCity.toLowerCase() === loc.city.toLowerCase() &&
                    appliedDistrict.toLowerCase() === loc.district.toLowerCase();
                  return (
                    <Chip
                      key={`${loc.city}-${loc.district}`}
                      size="small"
                      label={`${loc.district} (${loc.city})`}
                      color={isSelected ? 'primary' : 'default'}
                      variant={isSelected ? 'filled' : 'outlined'}
                      onClick={() => handleApplyPresetLocation(loc.city, loc.district)}
                      clickable
                    />
                  );
                })}
              </Stack>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: { xs: 2, sm: 3 }, py: 2, justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
          <Button color="inherit" onClick={handleResetLocation} disabled={!hasLocationInput}>
            Reset Semua Daerah
          </Button>
          <Button variant="contained" onClick={() => setLocationDialogOpen(false)}>
            Terapkan
          </Button>
        </DialogActions>
      </Dialog>

      {/* Floating Cart Button for Buyer */}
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

      {/* Cart Drawer & Single-Store Conflict Dialog */}
      <CartDrawer
        open={cartDrawerOpen}
        onClose={() => setCartDrawerOpen(false)}
        cart={cart}
        onUpdateCart={fetchCart}
        conflictModal={{
          open: conflictModal.open,
          currentStoreName: conflictModal.currentStoreName,
          newStoreName: conflictModal.newStoreName,
          onCancel: () => setConflictModal((prev) => ({ ...prev, open: false, pendingProduct: null })),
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

      {/* Footer */}
      <Box sx={{ mt: 'auto', py: 4, bgcolor: '#1C1917', color: 'white', borderTop: '1px solid #292524' }}>
        <Container maxWidth="lg" sx={{ textAlign: 'center' }}>
          <Typography variant="body2" sx={{ opacity: 0.9, fontWeight: 600 }}>
            © {new Date().getFullYear()} ShaFood — Marketplace Kuliner &amp; UMKM Lokal
          </Typography>
          <Typography variant="caption" sx={{ opacity: 0.6, mt: 0.5, display: 'block' }}>
            ShaFood menghubungkan pelanggan dan pedagang via WhatsApp. Pembayaran &amp; pengiriman disepakati langsung bersama pedagang.
          </Typography>
        </Container>
      </Box>
    </Box>
  );
}
