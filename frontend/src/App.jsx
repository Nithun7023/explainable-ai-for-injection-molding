import React, { useEffect } from 'react';
import { ThemeProvider, CssBaseline, Box } from '@mui/material';
import { Provider } from 'react-redux';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { store } from './app/store';
import industrialTheme from './theme/industrialTheme';
import { connectWebSocket, disconnectWebSocket } from './services/websocket';
import Sidebar from './components/Sidebar';
import LiveMonitoring from './pages/LiveMonitoring';

function AppContent() {
  useEffect(() => {
    connectWebSocket(store);
    return () => disconnectWebSocket();
  }, []);

  return (
    <Box sx={{ display: 'flex', height: '100vh', width: '100vw', backgroundColor: 'background.default' }}
      className="industrial-grid">
      <Sidebar />
      <Box component="main" sx={{
        flexGrow: 1,
        overflowY: 'auto',
        p: { xs: 2, md: 4 },
        ml: 0,
        position: 'relative'
      }}>
        {/* Ambient background glow */}
        <Box sx={{
          position: 'fixed', top: '-10%', left: '20%', width: '50vw', height: '50vw',
          background: 'radial-gradient(circle, rgba(59, 130, 246, 0.05) 0%, transparent 60%)',
          pointerEvents: 'none', zIndex: 0
        }} />
        <Routes>
          <Route path="/" element={<LiveMonitoring />} />
        </Routes>
      </Box>
    </Box>
  );
}

export default function App() {
  return (
    <Provider store={store}>
      <ThemeProvider theme={industrialTheme}>
        <CssBaseline />
        <Router>
          <AppContent />
        </Router>
      </ThemeProvider>
    </Provider>
  );
}
