'use client';

import * as React from 'react';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Container from '@mui/material/Container';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Paper from '@mui/material/Paper';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import CircularProgress from '@mui/material/CircularProgress';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SearchIcon from '@mui/icons-material/Search';
import InputAdornment from '@mui/material/InputAdornment';
import ProfileMenu from '@/components/ProfileMenu';
import {
  validateOptionalLength,
  validateOptionalUrl,
  validatePriceField,
  validateRequiredLength,
  validateStockField,
} from '@/lib/form-validation';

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
  imageUrl?: string;
  status: 'DRAFT' | 'ACTIVE' | 'INACTIVE' | 'OUT_OF_STOCK';
  categoryId: string;
  category?: Category;
}

export default function MerchantProductsPage() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);

  // Delete confirm state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Form state
  const [form, setForm] = useState({
    name: '',
    description: '',
    categoryId: '',
    price: '',
    stock: '10',
    imageUrl: '',
    status: 'ACTIVE' as Product['status'],
  });
  const [initialForm, setInitialForm] = useState({
    name: '',
    description: '',
    categoryId: '',
    price: '',
    stock: '10',
    imageUrl: '',
    status: 'ACTIVE' as Product['status'],
  });
  const [formTouched, setFormTouched] = useState({
    name: false,
    price: false,
    stock: false,
    imageUrl: false,
    description: false,
  });

  const fetchData = useCallback(async () => {
    const token = localStorage.getItem('shafood_token');
    if (!token) {
      router.push('/auth/login');
      return;
    }

    try {
      const queryParams = new URLSearchParams();
      if (search) queryParams.set('search', search);
      if (statusFilter) queryParams.set('status', statusFilter);

      const [prodRes, catRes] = await Promise.all([
        fetch(`/api/v1/merchant/products?${queryParams.toString()}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch('/api/v1/public/categories'),
      ]);

      const prodJson = await prodRes.json().catch(() => null);
      const catJson = await catRes.json().catch(() => null);

      if (prodRes.status === 401) {
        router.push('/auth/login');
        return;
      }

      if (catRes.ok && catJson?.success) {
        setCategories(catJson.data);
      }

      if (prodRes.ok && prodJson?.success) {
        setProducts(prodJson.data);
      } else if (prodJson?.error?.code === 'STORE_NOT_FOUND') {
        router.push('/merchant/store');
      } else {
        setError(prodJson?.error?.message || 'Gagal memuat produk');
      }
    } catch {
      setError('Gagal menghubungi server');
    } finally {
      setLoading(false);
    }
  }, [router, search, statusFilter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleOpenAdd = () => {
    setEditingProduct(null);
    const blank = {
      name: '',
      description: '',
      categoryId: categories[0]?.id || '',
      price: '',
      stock: '10',
      imageUrl: '',
      status: 'ACTIVE' as Product['status'],
    };
    setForm(blank);
    setInitialForm(blank);
    setFormTouched({ name: false, price: false, stock: false, imageUrl: false, description: false });
    setDialogOpen(true);
  };

  const handleOpenEdit = (p: Product) => {
    setEditingProduct(p);
    const loaded = {
      name: p.name,
      description: p.description || '',
      categoryId: p.categoryId,
      price: String(p.price),
      stock: String(p.stock),
      imageUrl: p.imageUrl || '',
      status: p.status,
    };
    setForm(loaded);
    setInitialForm(loaded);
    setFormTouched({ name: false, price: false, stock: false, imageUrl: false, description: false });
    setDialogOpen(true);
  };

  const formErrors = {
    name: validateRequiredLength(form.name, 'Nama menu', 2, 180),
    categoryId: form.categoryId ? null : 'Kategori wajib dipilih',
    price: validatePriceField(form.price),
    stock: validateStockField(form.stock),
    imageUrl: validateOptionalUrl(form.imageUrl),
    description: validateOptionalLength(form.description, 'Deskripsi', 2000),
  };
  const isProductFormValid =
    !formErrors.name &&
    !formErrors.categoryId &&
    !formErrors.price &&
    !formErrors.stock &&
    !formErrors.imageUrl &&
    !formErrors.description;
  const isProductDirty =
    !editingProduct ||
    form.name !== initialForm.name ||
    form.description !== initialForm.description ||
    form.categoryId !== initialForm.categoryId ||
    form.price !== initialForm.price ||
    form.stock !== initialForm.stock ||
    form.imageUrl !== initialForm.imageUrl ||
    form.status !== initialForm.status;

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormTouched({ name: true, price: true, stock: true, imageUrl: true, description: true });
    if (!isProductFormValid || !isProductDirty) return;

    setSaving(true);
    setError(null);
    setSuccess(null);

    const token = localStorage.getItem('shafood_token');
    if (!token) {
      router.push('/auth/login');
      return;
    }
    const isEdit = !!editingProduct;
    const url = isEdit
      ? `/api/v1/merchant/products/${editingProduct.id}`
      : '/api/v1/merchant/products';
    const method = isEdit ? 'PATCH' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: form.name.trim(),
          description: form.description.trim() || null,
          categoryId: form.categoryId,
          price: form.price.trim(),
          stock: parseInt(form.stock, 10),
          imageUrl: form.imageUrl.trim() || null,
          status: form.status,
        }),
      });

      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setError(json?.error?.message || 'Gagal menyimpan produk');
      } else {
        setSuccess(isEdit ? 'Produk berhasil diubah!' : 'Produk baru berhasil ditambahkan!');
        setDialogOpen(false);
        fetchData();
      }
    } catch {
      setError('Gagal menghubungi server');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async () => {
    if (!productToDelete) return;
    const token = localStorage.getItem('shafood_token');
    if (!token) {
      router.push('/auth/login');
      return;
    }
    setDeleting(true);

    try {
      const res = await fetch(`/api/v1/merchant/products/${productToDelete.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      const json = await res.json().catch(() => null);
      if (res.ok && json?.success) {
        setSuccess('Produk berhasil dihapus');
        setDeleteDialogOpen(false);
        fetchData();
      } else {
        setError(json?.error?.message || 'Gagal menghapus produk');
      }
    } catch {
      setError('Gagal menghubungi server');
    } finally {
      setDeleting(false);
    }
  };

  const formatRupiah = (val: string | number) => {
    const num = parseFloat(String(val));
    return isNaN(num)
      ? 'Rp0'
      : new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num);
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', py: 4 }}>
      <Container maxWidth="lg">
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 1 }}>
          <Button
            startIcon={<ArrowBackIcon />}
            onClick={() => router.push('/merchant/dashboard')}
          >
            Kembali ke Dashboard
          </Button>
          <ProfileMenu />
        </Box>

        {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 800, fontSize: { xs: '1.5rem', sm: '2.125rem' } }}>
              Katalog Menu Produk
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Atur menu makanan, harga, ketersediaan stok, dan foto untuk toko Anda
            </Typography>
          </Box>

          <Button
            variant="contained"
            color="primary"
            startIcon={<AddIcon />}
            onClick={handleOpenAdd}
            sx={{ fontWeight: 700, width: { xs: '100%', sm: 'auto' } }}
          >
            Tambah Menu Baru
          </Button>
        </Box>

        {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}
        {success && <Alert severity="success" sx={{ mb: 3 }}>{success}</Alert>}

        {/* Search & Filters */}
        <Card sx={{ p: 2, mb: 3 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              size="small"
              placeholder="Cari menu..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              fullWidth
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                ),
              }}
            />

            <FormControl size="small" sx={{ minWidth: 180 }}>
              <InputLabel>Filter Status</InputLabel>
              <Select
                value={statusFilter}
                label="Filter Status"
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <MenuItem value="">Semua Status</MenuItem>
                <MenuItem value="ACTIVE">Aktif (Bisa Dipesan)</MenuItem>
                <MenuItem value="OUT_OF_STOCK">Habis (Out of Stock)</MenuItem>
                <MenuItem value="INACTIVE">Nonaktif</MenuItem>
                <MenuItem value="DRAFT">Draft</MenuItem>
              </Select>
            </FormControl>
          </Stack>
        </Card>

        {/* Mobile Card View (xs - sm) */}
        <Box sx={{ display: { xs: 'block', md: 'none' } }}>
          {loading ? (
            <Box sx={{ p: 5, textAlign: 'center' }}>
              <CircularProgress />
            </Box>
          ) : products.length === 0 ? (
            <Card sx={{ p: 4, textAlign: 'center' }}>
              <Typography variant="h6" color="text.secondary">
                Belum ada produk
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1, mb: 2 }}>
                Mulai tambahkan menu jualan Anda agar pembeli dapat melakukan pemesanan.
              </Typography>
              <Button variant="outlined" startIcon={<AddIcon />} onClick={handleOpenAdd}>
                Tambah Menu Sekarang
              </Button>
            </Card>
          ) : (
            <Stack spacing={2}>
              {products.map((p) => (
                <Card key={p.id} sx={{ p: 2 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1, mb: 1 }}>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                        {p.name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {p.category?.name || 'Umum'}
                      </Typography>
                    </Box>
                    <Chip
                      size="small"
                      label={
                        p.status === 'ACTIVE'
                          ? 'Aktif'
                          : p.status === 'OUT_OF_STOCK'
                          ? 'Habis'
                          : p.status === 'INACTIVE'
                          ? 'Nonaktif'
                          : 'Draft'
                      }
                      color={
                        p.status === 'ACTIVE'
                          ? 'success'
                          : p.status === 'OUT_OF_STOCK'
                          ? 'error'
                          : 'default'
                      }
                      sx={{ fontWeight: 700, flexShrink: 0 }}
                    />
                  </Box>

                  {p.description && (
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1.25 }}>
                      {p.description}
                    </Typography>
                  )}

                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pt: 1, borderTop: '1px solid #E7E2DA' }}>
                    <Box>
                      <Typography variant="subtitle1" sx={{ fontWeight: 800, color: 'primary.main', fontVariantNumeric: 'tabular-nums' }}>
                        {formatRupiah(p.price)}
                      </Typography>
                      <Typography variant="caption" color={p.stock === 0 ? 'error.main' : 'text.secondary'}>
                        Stok: {p.stock} porsi
                      </Typography>
                    </Box>
                    <Stack direction="row" spacing={0.5}>
                      <IconButton size="small" color="primary" onClick={() => handleOpenEdit(p)}>
                        <EditIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => {
                          setProductToDelete(p);
                          setDeleteDialogOpen(true);
                        }}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Stack>
                  </Box>
                </Card>
              ))}
            </Stack>
          )}
        </Box>

        {/* Desktop Table of products (md+) */}
        <TableContainer
          component={Paper}
          sx={{ display: { xs: 'none', md: 'block' }, borderRadius: 3, border: '1px solid #E7E2DA', boxShadow: 'none' }}
        >
          {loading ? (
            <Box sx={{ p: 5, textAlign: 'center' }}>
              <CircularProgress />
            </Box>
          ) : products.length === 0 ? (
            <Box sx={{ p: 5, textAlign: 'center' }}>
              <Typography variant="h6" color="text.secondary">
                Belum ada produk
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1, mb: 2 }}>
                Mulai tambahkan menu jualan Anda agar pembeli dapat melakukan pemesanan.
              </Typography>
              <Button variant="outlined" startIcon={<AddIcon />} onClick={handleOpenAdd}>
                Tambah Menu Sekarang
              </Button>
            </Box>
          ) : (
            <Table>
              <TableHead sx={{ bgcolor: '#F4F0EA' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Menu Produk</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Kategori</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Harga</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Stok</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>Aksi</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {products.map((p) => (
                  <TableRow key={p.id} hover>
                    <TableCell>
                      <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                        {p.name}
                      </Typography>
                      {p.description && (
                        <Typography variant="caption" color="text.secondary" noWrap sx={{ maxWidth: 260, display: 'block' }}>
                          {p.description}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Chip label={p.category?.name || 'Umum'} size="small" variant="outlined" />
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700, color: 'primary.main' }}>
                      {formatRupiah(p.price)}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: p.stock <= 5 ? 700 : 400, color: p.stock === 0 ? 'error.main' : 'inherit' }}>
                        {p.stock} porsi
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={
                          p.status === 'ACTIVE'
                            ? 'Aktif'
                            : p.status === 'OUT_OF_STOCK'
                            ? 'Habis'
                            : p.status === 'INACTIVE'
                            ? 'Nonaktif'
                            : 'Draft'
                        }
                        color={
                          p.status === 'ACTIVE'
                            ? 'success'
                            : p.status === 'OUT_OF_STOCK'
                            ? 'error'
                            : 'default'
                        }
                        sx={{ fontWeight: 700 }}
                      />
                    </TableCell>
                    <TableCell align="right">
                      <IconButton size="small" color="primary" onClick={() => handleOpenEdit(p)}>
                        <EditIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => {
                          setProductToDelete(p);
                          setDeleteDialogOpen(true);
                        }}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </TableContainer>

        {/* Add/Edit Dialog */}
        <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
          <Box component="form" onSubmit={handleSaveProduct} noValidate>
            <DialogTitle sx={{ fontWeight: 800 }}>
              {editingProduct ? 'Ubah Menu Produk' : 'Tambah Menu Baru'}
            </DialogTitle>
            <DialogContent dividers>
              <Stack spacing={2.5} sx={{ pt: 1 }}>
                <TextField
                  label="Nama Menu Makanan / Minuman"
                  type="text"
                  required
                  fullWidth
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  onBlur={() => setFormTouched((p) => ({ ...p, name: true }))}
                  error={formTouched.name && Boolean(formErrors.name)}
                  helperText={formTouched.name && formErrors.name ? formErrors.name : 'Minimal 2 karakter'}
                  placeholder="Contoh: Nasi Ayam Bakar Komplit"
                  inputProps={{ maxLength: 180 }}
                />

                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <FormControl fullWidth required error={Boolean(formErrors.categoryId)}>
                    <InputLabel>Kategori</InputLabel>
                    <Select
                      value={form.categoryId}
                      label="Kategori"
                      onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                    >
                      {categories.map((c) => (
                        <MenuItem key={c.id} value={c.id}>
                          {c.name}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  <FormControl fullWidth>
                    <InputLabel>Status</InputLabel>
                    <Select
                      value={form.status}
                      label="Status"
                      onChange={(e) => setForm({ ...form, status: e.target.value as Product['status'] })}
                    >
                      <MenuItem value="ACTIVE">Aktif (Bisa Dipesan)</MenuItem>
                      <MenuItem value="OUT_OF_STOCK">Habis</MenuItem>
                      <MenuItem value="INACTIVE">Nonaktif</MenuItem>
                      <MenuItem value="DRAFT">Draft</MenuItem>
                    </Select>
                  </FormControl>
                </Stack>

                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <TextField
                    label="Harga (Rp)"
                    required
                    fullWidth
                    type="number"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    onBlur={() => setFormTouched((p) => ({ ...p, price: true }))}
                    error={formTouched.price && Boolean(formErrors.price)}
                    helperText={formTouched.price && formErrors.price ? formErrors.price : 'Angka > 0 (contoh: 25000)'}
                    placeholder="Contoh: 25000"
                    inputProps={{ min: 1, step: 'any', inputMode: 'numeric' }}
                    InputProps={{
                      startAdornment: <InputAdornment position="start">Rp</InputAdornment>,
                    }}
                  />

                  <TextField
                    label="Stok Tersedia"
                    required
                    fullWidth
                    type="number"
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    onBlur={() => setFormTouched((p) => ({ ...p, stock: true }))}
                    error={formTouched.stock && Boolean(formErrors.stock)}
                    helperText={formTouched.stock && formErrors.stock ? formErrors.stock : 'Bilangan bulat ≥ 0'}
                    inputProps={{ min: 0, step: 1, inputMode: 'numeric' }}
                  />
                </Stack>

                <TextField
                  label="URL Foto Menu (Opsional)"
                  type="url"
                  fullWidth
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  onBlur={() => setFormTouched((p) => ({ ...p, imageUrl: true }))}
                  error={formTouched.imageUrl && Boolean(formErrors.imageUrl)}
                  placeholder="https://..."
                  helperText={
                    formTouched.imageUrl && formErrors.imageUrl
                      ? formErrors.imageUrl
                      : 'Tautan foto diawali http:// atau https:// (opsional)'
                  }
                />

                <TextField
                  label="Deskripsi / Komposisi Menu"
                  type="text"
                  multiline
                  rows={3}
                  fullWidth
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  onBlur={() => setFormTouched((p) => ({ ...p, description: true }))}
                  error={formTouched.description && Boolean(formErrors.description)}
                  helperText={
                    formTouched.description && formErrors.description
                      ? formErrors.description
                      : `${form.description.length}/2000 karakter (opsional)`
                  }
                  placeholder="Nasi dengan ayam bakar bumbu kecap manis, sambal bajak, lalapan timun dan kemangi..."
                  inputProps={{ maxLength: 2000 }}
                />
              </Stack>
            </DialogContent>
            <DialogActions sx={{ p: 2.5 }}>
              <Button onClick={() => setDialogOpen(false)}>Batal</Button>
              <Button
                type="submit"
                variant="contained"
                color="primary"
                disabled={saving || !isProductDirty || !isProductFormValid}
                sx={{ fontWeight: 700 }}
              >
                {saving ? <CircularProgress size={24} color="inherit" /> : 'Simpan Menu'}
              </Button>
            </DialogActions>
          </Box>
        </Dialog>

        {/* Delete Confirm Dialog */}
        <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)} maxWidth="xs" fullWidth>
          <DialogTitle sx={{ fontWeight: 700 }}>Hapus Menu?</DialogTitle>
          <DialogContent>
            <Typography variant="body2" color="text.secondary">
              Apakah Anda yakin ingin menghapus menu <b>{productToDelete?.name}</b>? Tindakan ini tidak dapat dibatalkan.
            </Typography>
          </DialogContent>
          <DialogActions sx={{ p: 2 }}>
            <Button onClick={() => setDeleteDialogOpen(false)}>Batal</Button>
            <Button color="error" variant="contained" onClick={handleDeleteProduct} disabled={deleting}>
              {deleting ? 'Menghapus...' : 'Ya, Hapus'}
            </Button>
          </DialogActions>
        </Dialog>
      </Container>
    </Box>
  );
}
