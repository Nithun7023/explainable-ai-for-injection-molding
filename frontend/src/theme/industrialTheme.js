import { createTheme } from '@mui/material/styles';

const industrialTheme = createTheme({
  palette: {
    mode: 'dark',
    background: {
      default: '#060D1A',
      paper: '#0F1929',
    },
    primary: { main: '#3B82F6' },
    secondary: { main: '#06B6D4' },
    success: { main: '#22C55E' },
    warning: { main: '#F59E0B' },
    error: { main: '#EF4444' },
    info: { main: '#8B5CF6' },
    text: {
      primary: '#F1F5F9',
      secondary: '#94A3B8',
      disabled: '#475569',
    },
    divider: '#1E293B',
  },
  typography: {
    fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
    h1: { fontSize: '1.75rem', fontWeight: 700, letterSpacing: '-0.02em' },
    h2: { fontSize: '1.4rem', fontWeight: 600, letterSpacing: '-0.01em' },
    h3: { fontSize: '1.1rem', fontWeight: 600 },
    h4: { fontSize: '0.95rem', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase' },
    body1: { fontSize: '0.9rem' },
    body2: { fontSize: '0.8rem' },
    caption: { fontSize: '0.72rem', letterSpacing: '0.04em' },
  },
  shape: { borderRadius: 10 },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          scrollbarWidth: 'thin',
          scrollbarColor: '#1E293B #060D1A',
          '&::-webkit-scrollbar': { width: 6 },
          '&::-webkit-scrollbar-track': { background: '#060D1A' },
          '&::-webkit-scrollbar-thumb': { background: '#1E293B', borderRadius: 3 },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          background: 'linear-gradient(135deg, #0F1929 0%, #0D1F33 100%)',
          border: '1px solid #1E293B',
          borderRadius: 12,
          boxShadow: '0 4px 24px rgba(0,0,0,0.4)',
          transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
          '&:hover': {
            borderColor: '#334155',
            boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
          },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { fontWeight: 600, letterSpacing: '0.03em' },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: { fontWeight: 600, borderRadius: 8, textTransform: 'none', letterSpacing: '0.02em' },
      },
    },
    MuiLinearProgress: {
      styleOverrides: {
        root: { borderRadius: 4, height: 6, backgroundColor: '#1E293B' },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: { textTransform: 'none', fontWeight: 600, fontSize: '0.85rem' },
      },
    },
  },
});

export default industrialTheme;
