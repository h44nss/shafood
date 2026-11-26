'use client';

import * as React from 'react';
import { useState } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import LocalCafeIcon from '@mui/icons-material/LocalCafe';
import BakeryDiningIcon from '@mui/icons-material/BakeryDining';
import RamenDiningIcon from '@mui/icons-material/RamenDining';
import LocalOfferIcon from '@mui/icons-material/LocalOffer';
import FastfoodIcon from '@mui/icons-material/Fastfood';

interface FoodVisualProps {
  name: string;
  categorySlug?: string | null;
  categoryName?: string | null;
  imageUrl?: string | null;
  height?: number;
  badge?: React.ReactNode;
}

const CATEGORY_PALETTES: Record<
  string,
  { bg: string; accent: string; icon: React.ReactNode }
> = {
  'makanan-berat': {
    bg: 'linear-gradient(135deg, #FEF3C7 0%, #FDE68A 100%)',
    accent: '#B45309',
    icon: <RestaurantIcon sx={{ fontSize: 38 }} />,
  },
  'minuman-segar-kopi': {
    bg: 'linear-gradient(135deg, #DCFCE7 0%, #BBF7D0 100%)',
    accent: '#15803D',
    icon: <LocalCafeIcon sx={{ fontSize: 38 }} />,
  },
  'camilan-gorengan': {
    bg: 'linear-gradient(135deg, #FFEDD5 0%, #FED7AA 100%)',
    accent: '#C2410C',
    icon: <FastfoodIcon sx={{ fontSize: 38 }} />,
  },
  'kuliner-tradisional': {
    bg: 'linear-gradient(135deg, #FCE7F3 0%, #FBCFE8 100%)',
    accent: '#9D174D',
    icon: <RamenDiningIcon sx={{ fontSize: 38 }} />,
  },
  'kue-roti-rumahan': {
    bg: 'linear-gradient(135deg, #FEF9C3 0%, #FDE047 65%)',
    accent: '#A16207',
    icon: <BakeryDiningIcon sx={{ fontSize: 38 }} />,
  },
  'paket-hemat-umkm': {
    bg: 'linear-gradient(135deg, #E0F2FE 0%, #BAE6FD 100%)',
    accent: '#0369A1',
    icon: <LocalOfferIcon sx={{ fontSize: 38 }} />,
  },
};

export default function FoodVisual({
  name,
  categorySlug,
  categoryName,
  imageUrl,
  height = 148,
  badge,
}: FoodVisualProps) {
  const [imgError, setImgError] = useState(false);
  const style = (categorySlug && CATEGORY_PALETTES[categorySlug]) || {
    bg: 'linear-gradient(135deg, #F4F0EA 0%, #E7E2DA 100%)',
    accent: '#78716C',
    icon: <RestaurantIcon sx={{ fontSize: 38 }} />,
  };

  const showImage = Boolean(imageUrl) && !imgError;

  return (
    <Box
      sx={{
        position: 'relative',
        height,
        width: '100%',
        overflow: 'hidden',
        background: showImage ? '#F4F0EA' : style.bg,
        borderBottom: '1px solid #E7E2DA',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {showImage ? (
        <Box
          component="img"
          src={imageUrl!}
          alt={name}
          onError={() => setImgError(true)}
          sx={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
          }}
        />
      ) : (
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 0.75,
            color: style.accent,
            opacity: 0.9,
            px: 2,
            textAlign: 'center',
          }}
        >
          <Box
            sx={{
              width: 60,
              height: 60,
              borderRadius: '50%',
              bgcolor: 'rgba(255,255,255,0.72)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
            }}
          >
            {style.icon}
          </Box>
          {categoryName && (
            <Typography
              variant="caption"
              sx={{
                fontWeight: 700,
                fontSize: '0.7rem',
                letterSpacing: '0.02em',
                color: style.accent,
                bgcolor: 'rgba(255,255,255,0.75)',
                px: 1.25,
                py: 0.25,
                borderRadius: 999,
              }}
            >
              {categoryName}
            </Typography>
          )}
        </Box>
      )}

      {badge && (
        <Box
          sx={{
            position: 'absolute',
            top: 10,
            right: 10,
            zIndex: 1,
          }}
        >
          {badge}
        </Box>
      )}
    </Box>
  );
}
