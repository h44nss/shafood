'use client';

import * as React from 'react';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Container from '@mui/material/Container';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Grid from '@mui/material/Grid';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Button from '@mui/material/Button';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Paper from '@mui/material/Paper';
import Chip from '@mui/material/Chip';
import Alert from '@mui/material/Alert';
import CircularProgress from '@mui/material/CircularProgress';
import ShieldIcon from '@mui/icons-material/Shield';
import StorefrontIcon from '@mui/icons-material/Storefront';
import PeopleIcon from '@mui/icons-material/People';
import HistoryIcon from '@mui/icons-material/History';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';

interface AdminStats {
  users: { total: number; merchants: number; customers: number };
  stores: { total: number; published: number };
  orders: { totalIntents: number; whatsappOpened: number; handoffRate: string };
  recentLogs: Array<{ id: string; resourceId?: string; action: string; resource: string; createdAt: string; details: any }>;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState(0);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [stores, setStores] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const fetchDashboardData = useCallback(async () => {
    const token = localStorage.getItem('shafood_token');
    if (!token) {
      router.push('/auth/login');
      return;
    }

    setError(null);

    try {
      const [statsRes, storesRes, usersRes] = await Promise.all([
        fetch('/api/v1/admin/dashboard', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/v1/admin/stores', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/v1/admin/users', { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      if (statsRes.status === 401 || storesRes.status === 401 || usersRes.status === 401) {
        router.push('/auth/login');
        return;
      }

      const statsJson = await statsRes.json().catch(() => null);
      const storesJson = await storesRes.json().catch(() => null);
      const usersJson = await usersRes.json().catch(() => null);

      if (!statsRes.ok || !statsJson?.success) {
        setError(
          statsRes.status === 403
            ? 'Akses ditolak: Hanya akun SUPER_ADMIN yang dapat mengakses halaman ini'
            : statsJson?.error?.message || 'Gagal memuat dashboard admin'
        );
        return;
      }

      setStats(statsJson.data);
      if (storesRes.ok && storesJson?.success) setStores(storesJson.data);
      if (usersRes.ok && usersJson?.success) setUsers(usersJson.data);
    } catch {
      setError('Gagal memuat data admin');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const handleModerateStore = async (storeId: string, newStatus: string) => {
    const token = localStorage.getItem('shafood_token');
    if (!token) {
      router.push('/auth/login');
      return;
    }

    setActionLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch(`/api/v1/admin/stores/${storeId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });

      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setError(json?.error?.message || 'Gagal memoderasi toko');
      } else {
        setSuccess(`Status toko berhasil diubah menjadi ${newStatus}`);
        await fetchDashboardData();
      }
    } catch {
      setError('Gagal menghubungi server');
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleUserStatus = async (userId: string, currentStatus: string) => {
    const token = localStorage.getItem('shafood_token');
    if (!token) {
      router.push('/auth/login');
      return;
    }

    const newStatus = currentStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    setActionLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch(`/api/v1/admin/users/${userId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });

      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setError(json?.error?.message || 'Gagal mengubah status pengguna');
      } else {
        setSuccess(`Status pengguna berhasil diubah menjadi ${newStatus}`);
        await fetchDashboardData();
      }
    } catch {
      setError('Gagal menghubungi server');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error && !stats) {
    return (
      <Container maxWidth="md" sx={{ py: 8, textAlign: 'center' }}>
        <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>
        <Button startIcon={<ArrowBackIcon />} onClick={() => router.push('/')}>
          Kembali ke Beranda
        </Button>
      </Container>
    );
  }

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', py: 4 }}>
      <Container maxWidth="lg">
        {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
              <ShieldIcon color="primary" sx={{ fontSize: { xs: 26, sm: 32 } }} />
              <Typography variant="h4" sx={{ fontWeight: 800, fontSize: { xs: '1.35rem', sm: '2.125rem' } }}>
                Panel Administrasi &amp; Moderasi
              </Typography>
            </Box>
            <Typography variant="body2" color="text.secondary">
              Pantau aktivitas marketplace, kelola pengguna, moderasi toko, dan tinjau log audit sistem
            </Typography>
          </Box>

          <Button startIcon={<ArrowBackIcon />} onClick={() => router.push('/')}>
            Kembali ke Beranda
          </Button>
        </Box>

        {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}
        {success && <Alert severity="success" sx={{ mb: 3 }}>{success}</Alert>}

        {/* Overview Stats Grid */}
        {stats && (
          <Grid container spacing={2.5} sx={{ mb: 4 }}>
            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                    TOTAL PENGGUNA
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 800, my: 0.5, color: 'primary.main' }}>
                    {stats.users.total}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {stats.users.customers} Pembeli • {stats.users.merchants} Penjual
                  </Typography>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                    TOKO TERDAFTAR
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 800, my: 0.5, color: 'secondary.main' }}>
                    {stats.stores.total}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {stats.stores.published} Toko Aktif Publik
                  </Typography>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                    TOTAL ORDER INTENT
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 800, my: 0.5 }}>
                    {stats.orders.totalIntents}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Pesanan dibuat oleh pembeli
                  </Typography>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <WhatsAppIcon color="success" fontSize="small" />
                    <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                      WHATSAPP DIBUKA
                    </Typography>
                  </Box>
                  <Typography variant="h4" sx={{ fontWeight: 800, my: 0.5, color: '#16a34a' }}>
                    {stats.orders.whatsappOpened}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Rasio Handoff: {stats.orders.handoffRate}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        )}

        {/* Navigation Tabs */}
        <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
          <Tabs
            value={activeTab}
            onChange={(_, val) => setActiveTab(val)}
            variant="scrollable"
            scrollButtons="auto"
            allowScrollButtonsMobile
          >
            <Tab icon={<StorefrontIcon />} iconPosition="start" label="Moderasi Toko" />
            <Tab icon={<PeopleIcon />} iconPosition="start" label="Manajemen Pengguna" />
            <Tab icon={<HistoryIcon />} iconPosition="start" label="Audit Log Sistem" />
          </Tabs>
        </Box>

        {/* Tab 0: Moderasi Toko */}
        {activeTab === 0 && (
          <TableContainer component={Paper} sx={{ borderRadius: 3, border: '1px solid #E7E2DA', boxShadow: 'none' }}>
            <Table>
              <TableHead sx={{ bgcolor: '#F4F0EA' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Nama Toko</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Lokasi</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Pemilik / WhatsApp</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Menu</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>Aksi Moderasi</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {stores.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                      Belum ada toko yang terdaftar
                    </TableCell>
                  </TableRow>
                ) : (
                  stores.map((s) => (
                    <TableRow key={s.id} hover>
                      <TableCell sx={{ fontWeight: 700 }}>{s.name}</TableCell>
                      <TableCell>{s.district}, {s.city}</TableCell>
                      <TableCell>
                        <Typography variant="body2">{s.merchant?.ownerName || '-'}</Typography>
                        <Typography variant="caption" color="text.secondary">
                          {s.whatsappSetting?.whatsappNumber ? `+${s.whatsappSetting.whatsappNumber}` : '-'}
                        </Typography>                      </TableCell>
                      <TableCell>{s._count?.products || 0} menu</TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={s.status}
                          color={
                            s.status === 'PUBLISHED'
                              ? 'success'
                              : s.status === 'SUSPENDED'
                              ? 'error'
                              : s.status === 'PAUSED'
                              ? 'warning'
                              : 'default'
                          }
                          sx={{ fontWeight: 700 }}
                        />
                      </TableCell>
                      <TableCell align="right">
                        {s.status === 'SUSPENDED' ? (
                          <Button
                            size="small"
                            variant="outlined"
                            color="success"
                            disabled={actionLoading}
                            onClick={() => handleModerateStore(s.id, 'PUBLISHED')}
                          >
                            Aktifkan Kembali
                          </Button>
                        ) : (
                          <Button
                            size="small"
                            variant="outlined"
                            color="error"
                            disabled={actionLoading}
                            onClick={() => handleModerateStore(s.id, 'SUSPENDED')}
                          >
                            Suspensi Toko
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        {/* Tab 1: Manajemen Pengguna */}
        {activeTab === 1 && (
          <TableContainer component={Paper} sx={{ borderRadius: 3, border: '1px solid #E7E2DA', boxShadow: 'none' }}>
            <Table>
              <TableHead sx={{ bgcolor: '#F4F0EA' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Nama Pengguna</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Email</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Peran (Role)</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>Aksi Akun</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {users.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                      Belum ada pengguna terdaftar
                    </TableCell>
                  </TableRow>
                ) : users.map((u) => (
                  <TableRow key={u.id} hover>
                    <TableCell sx={{ fontWeight: 700 }}>{u.name}</TableCell>
                    <TableCell>{u.email}</TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={u.role}
                        color={u.role === 'SUPER_ADMIN' ? 'secondary' : u.role === 'MERCHANT' ? 'primary' : 'default'}
                      />
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={u.status}
                        color={u.status === 'ACTIVE' ? 'success' : u.status === 'PENDING' ? 'warning' : 'error'}
                        sx={{ fontWeight: 700 }}
                      />
                    </TableCell>
                    <TableCell align="right">
                      {u.role !== 'SUPER_ADMIN' && (
                        <Button
                          size="small"
                          color={u.status === 'ACTIVE' ? 'error' : 'success'}
                          variant="outlined"
                          disabled={actionLoading}
                          onClick={() => handleToggleUserStatus(u.id, u.status)}
                        >
                          {u.status === 'ACTIVE' ? 'Nonaktifkan' : 'Aktifkan'}
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        {/* Tab 2: Audit Log */}
        {activeTab === 2 && (
          <TableContainer component={Paper} sx={{ borderRadius: 3, border: '1px solid #E7E2DA', boxShadow: 'none' }}>
            <Table>
              <TableHead sx={{ bgcolor: '#F4F0EA' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Waktu</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Aksi (Action)</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Target Resource</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Detail Tindakan</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {!stats?.recentLogs || stats.recentLogs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} align="center" sx={{ py: 4 }}>
                      Belum ada catatan log audit
                    </TableCell>
                  </TableRow>
                ) : (
                  stats.recentLogs.map((log) => (
                    <TableRow key={log.id} hover>
                      <TableCell>
                        {new Date(log.createdAt).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })}
                      </TableCell>
                      <TableCell>
                        <Chip size="small" label={log.action} color="primary" variant="outlined" />
                      </TableCell>
                      <TableCell sx={{ fontFamily: 'monospace' }}>
                        {log.resource} ({(log.resourceId || log.id).substring(0, 8)})
                      </TableCell>
                      <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.8rem', maxWidth: 280, wordBreak: 'break-word', overflowWrap: 'anywhere' }}>
                        {JSON.stringify(log.details)}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Container>
    </Box>
  );
}
