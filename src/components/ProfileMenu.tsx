'use client';

import * as React from 'react';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Avatar from '@mui/material/Avatar';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Divider from '@mui/material/Divider';
import Typography from '@mui/material/Typography';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import PersonIcon from '@mui/icons-material/Person';
import ShoppingBagIcon from '@mui/icons-material/ShoppingBag';
import StorefrontIcon from '@mui/icons-material/Storefront';
import DashboardIcon from '@mui/icons-material/Dashboard';
import RestaurantMenuIcon from '@mui/icons-material/RestaurantMenu';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import ShieldIcon from '@mui/icons-material/Shield';
import ExploreIcon from '@mui/icons-material/Explore';
import LogoutIcon from '@mui/icons-material/Logout';

interface StoredUser {
  id?: string;
  name?: string;
  email?: string;
  role?: 'CUSTOMER' | 'MERCHANT' | 'SUPER_ADMIN';
}

interface ProfileMenuProps {
  /** Optional callback to override default logout behavior */
  onLogout?: () => void;
}

export default function ProfileMenu({ onLogout }: ProfileMenuProps) {
  const router = useRouter();
  const [user, setUser] = useState<StoredUser | null>(null);
  const [mounted, setMounted] = useState(false);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  useEffect(() => {
    setMounted(true);
    const loadUser = () => {
      const token = localStorage.getItem('shafood_token');
      const userStr = localStorage.getItem('shafood_user');
      if (!token || !userStr) {
        setUser(null);
        return;
      }
      try {
        setUser(JSON.parse(userStr));
      } catch {
        setUser(null);
      }
    };

    loadUser();
    window.addEventListener('storage', loadUser);
    return () => window.removeEventListener('storage', loadUser);
  }, []);

  const handleOpenMenu = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleCloseMenu = () => {
    setAnchorEl(null);
  };

  const handleNavigate = (href: string) => {
    handleCloseMenu();
    router.push(href);
  };

  const handleLogout = () => {
    handleCloseMenu();
    localStorage.removeItem('shafood_token');
    localStorage.removeItem('shafood_user');
    setUser(null);
    if (onLogout) {
      onLogout();
    } else {
      router.push('/auth/login');
    }
  };

  if (!mounted) {
    return null;
  }

  if (!user) {
    return (
      <Stack direction="row" spacing={{ xs: 0.75, sm: 1.25 }} alignItems="center">
        <Button
          variant="outlined"
          color="primary"
          size="small"
          onClick={() => router.push('/auth/login')}
          sx={{ px: { xs: 1.5, sm: 2 }, py: 0.75 }}
        >
          Masuk
        </Button>
        <Button
          variant="contained"
          color="primary"
          size="small"
          onClick={() => router.push('/auth/register')}
          sx={{ px: { xs: 1.5, sm: 2 }, py: 0.75 }}
        >
          Daftar
        </Button>
      </Stack>
    );
  }

  const displayName = user.name || 'Pengguna';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'U';

  const roleLabel =
    user.role === 'MERCHANT'
      ? 'Penjual UMKM'
      : user.role === 'SUPER_ADMIN'
      ? 'Super Admin'
      : 'Pembeli';

  const avatarBg =
    user.role === 'MERCHANT'
      ? 'secondary.main'
      : user.role === 'SUPER_ADMIN'
      ? '#7c3aed'
      : 'primary.main';

  const open = Boolean(anchorEl);

  return (
    <>
      <Button
        onClick={handleOpenMenu}
        color="inherit"
        aria-controls={open ? 'shafood-profile-menu' : undefined}
        aria-haspopup="true"
        aria-expanded={open ? 'true' : undefined}
        endIcon={<KeyboardArrowDownIcon />}
        sx={{
          textTransform: 'none',
          borderRadius: 999,
          px: 1.25,
          py: 0.6,
          border: '1px solid #E7E2DA',
          bgcolor: 'white',
          '&:hover': { bgcolor: '#F4F0EA', borderColor: '#D6CEC2' },
        }}
      >
        <Avatar
          sx={{
            width: 30,
            height: 30,
            fontSize: '0.8rem',
            fontWeight: 700,
            bgcolor: avatarBg,
            mr: 1,
          }}
        >
          {initials}
        </Avatar>
        <Box sx={{ textAlign: 'left', mr: 0.5, display: { xs: 'none', sm: 'block' } }}>
          <Typography variant="body2" sx={{ fontWeight: 700, lineHeight: 1.15, maxWidth: 140 }} noWrap>
            {displayName}
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1 }}>
            {roleLabel}
          </Typography>
        </Box>
      </Button>

      <Menu
        id="shafood-profile-menu"
        anchorEl={anchorEl}
        open={open}
        onClose={handleCloseMenu}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
        slotProps={{
          paper: {
            elevation: 3,
            sx: {
              minWidth: 240,
              maxWidth: 'calc(100vw - 32px)',
              mt: 1,
              borderRadius: 2.5,
              border: '1px solid #E7E2DA',
              boxShadow: '0 10px 25px rgba(28, 25, 23, 0.08)',
            },
          },
        }}
      >
        {/* User Summary Header */}
        <Box sx={{ px: 2, py: 1.5 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 800 }} noWrap>
            {displayName}
          </Typography>
          {user.email && (
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.75 }} noWrap>
              {user.email}
            </Typography>
          )}
          <Chip
            size="small"
            label={roleLabel}
            color={
              user.role === 'MERCHANT'
                ? 'secondary'
                : user.role === 'SUPER_ADMIN'
                ? 'primary'
                : 'success'
            }
            variant="outlined"
            sx={{ fontWeight: 700, height: 22, fontSize: '0.7rem' }}
          />
        </Box>

        <Divider />

        {/* Customer Menu Items */}
        {user.role === 'CUSTOMER' && [
          <MenuItem key="cust-profile" onClick={() => handleNavigate('/customer/profile')}>
            <ListItemIcon>
              <PersonIcon fontSize="small" color="primary" />
            </ListItemIcon>
            <ListItemText primary="Profil & Alamat Saya" />
          </MenuItem>,
          <MenuItem key="cust-orders" onClick={() => handleNavigate('/customer/orders')}>
            <ListItemIcon>
              <ShoppingBagIcon fontSize="small" color="primary" />
            </ListItemIcon>
            <ListItemText primary="Riwayat Pesanan" />
          </MenuItem>,
          <MenuItem key="cust-home" onClick={() => handleNavigate('/')}>
            <ListItemIcon>
              <ExploreIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText primary="Jelajahi Marketplace" />
          </MenuItem>,
        ]}

        {/* Merchant Menu Items */}
        {user.role === 'MERCHANT' && [
          <MenuItem key="merch-profile" onClick={() => handleNavigate('/merchant/profile')}>
            <ListItemIcon>
              <PersonIcon fontSize="small" color="secondary" />
            </ListItemIcon>
            <ListItemText primary="Profil Akun Penjual" />
          </MenuItem>,
          <MenuItem key="merch-dash" onClick={() => handleNavigate('/merchant/dashboard')}>
            <ListItemIcon>
              <DashboardIcon fontSize="small" color="primary" />
            </ListItemIcon>
            <ListItemText primary="Dashboard Toko" />
          </MenuItem>,
          <MenuItem key="merch-store" onClick={() => handleNavigate('/merchant/store')}>
            <ListItemIcon>
              <StorefrontIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText primary="Profil & Lokasi Toko" />
          </MenuItem>,
          <MenuItem key="merch-products" onClick={() => handleNavigate('/merchant/products')}>
            <ListItemIcon>
              <RestaurantMenuIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText primary="Katalog Menu Produk" />
          </MenuItem>,
          <MenuItem key="merch-wa" onClick={() => handleNavigate('/merchant/whatsapp')}>
            <ListItemIcon>
              <WhatsAppIcon fontSize="small" sx={{ color: '#25D366' }} />
            </ListItemIcon>
            <ListItemText primary="WhatsApp & Template" />
          </MenuItem>,
          <MenuItem key="merch-home" onClick={() => handleNavigate('/')}>
            <ListItemIcon>
              <ExploreIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText primary="Lihat Marketplace" />
          </MenuItem>,
        ]}

        {/* Super Admin Menu Items */}
        {user.role === 'SUPER_ADMIN' && [
          <MenuItem key="admin-dash" onClick={() => handleNavigate('/admin/dashboard')}>
            <ListItemIcon>
              <ShieldIcon fontSize="small" color="primary" />
            </ListItemIcon>
            <ListItemText primary="Panel Admin" />
          </MenuItem>,
          <MenuItem key="admin-home" onClick={() => handleNavigate('/')}>
            <ListItemIcon>
              <ExploreIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText primary="Lihat Marketplace" />
          </MenuItem>,
        ]}

        <Divider />

        <MenuItem onClick={handleLogout} sx={{ color: 'error.main' }}>
          <ListItemIcon>
            <LogoutIcon fontSize="small" color="error" />
          </ListItemIcon>
          <ListItemText primary="Keluar" />
        </MenuItem>
      </Menu>
    </>
  );
}
