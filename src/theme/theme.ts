import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#15803D', // Rich Pandan Green — grounded, appetizing, high contrast
      light: '#22C55E',
      dark: '#14532D',
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: '#D95D24', // Warm Terracotta / Sambal Ember — culinary accent
      light: '#FB923C',
      dark: '#B44615',
      contrastText: '#FFFFFF',
    },
    background: {
      default: '#FAF8F5', // Warm alabaster paper (replaces cold SaaS slate)
      paper: '#FFFFFF',
    },
    text: {
      primary: '#1C1917', // Deep warm espresso charcoal
      secondary: '#6B6560', // Warm muted stone
    },
    divider: '#E7E2DA',
  },
  typography: {
    fontFamily: [
      '"Plus Jakarta Sans"',
      '"Inter"',
      '-apple-system',
      'BlinkMacSystemFont',
      '"Segoe UI"',
      'Roboto',
      'sans-serif',
    ].join(','),
    h1: { fontWeight: 800, letterSpacing: '-0.025em' },
    h2: { fontWeight: 800, letterSpacing: '-0.025em' },
    h3: { fontWeight: 800, letterSpacing: '-0.02em' },
    h4: { fontWeight: 800, letterSpacing: '-0.02em' },
    h5: { fontWeight: 700, letterSpacing: '-0.015em' },
    h6: { fontWeight: 700, letterSpacing: '-0.01em' },
    button: {
      textTransform: 'none',
      fontWeight: 600,
      letterSpacing: '-0.005em',
    },
  },
  shape: {
    borderRadius: 12,
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: '#FAF8F5',
          color: '#1C1917',
          WebkitFontSmoothing: 'antialiased',
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 10,
          boxShadow: 'none',
          transition: 'all 0.18s ease',
          '&:hover': {
            boxShadow: 'none',
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 16,
          boxShadow: '0 1px 2px rgba(28, 25, 23, 0.04)',
          border: '1px solid #E7E2DA',
          backgroundImage: 'none',
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          fontWeight: 600,
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 10,
          backgroundColor: '#FFFFFF',
          '& .MuiOutlinedInput-notchedOutline': {
            borderColor: '#DDD6CC',
          },
          '&:hover .MuiOutlinedInput-notchedOutline': {
            borderColor: '#B8AEA2',
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
        },
      },
    },
  },
});
