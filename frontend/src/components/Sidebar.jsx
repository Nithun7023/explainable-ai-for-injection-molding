import React from 'react';
import { Box, Drawer, Typography, Chip, Divider } from '@mui/material';
import { useSelector } from 'react-redux';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import PrecisionManufacturingIcon from '@mui/icons-material/PrecisionManufacturing';
import SettingsInputAntennaIcon from '@mui/icons-material/SettingsInputAntenna';

const DRAWER_WIDTH = 260;

const STATUS_COLORS = {
  RUNNING: '#22C55E',
  CONNECTING: '#F59E0B',
  RECONNECTING: '#F59E0B',
  OFFLINE: '#EF4444',
};

export default function Sidebar() {
  const { status, alerts, currentData } = useSelector(s => s.machine);
  const openAlerts = (alerts || []).filter(a => a.status === 'OPEN').length;

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: DRAWER_WIDTH,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: DRAWER_WIDTH,
          boxSizing: 'border-box',
          background: 'rgba(6, 13, 26, 0.7)',
          backdropFilter: 'blur(16px)',
          borderRight: '1px solid rgba(30, 41, 59, 0.5)',
          pt: 0,
        },
      }}
    >
      {/* Logo */}
      <Box sx={{ px: 3, py: 3, borderBottom: '1px solid rgba(30, 41, 59, 0.5)' }}>
        <Typography variant="h3" sx={{ 
          color: '#3B82F6', fontWeight: 800, letterSpacing: '-0.02em', 
          display: 'flex', alignItems: 'center', gap: 1 
        }}>
          <PrecisionManufacturingIcon /> SmartMold AI
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
          Predictive Quality System
        </Typography>
      </Box>

      {/* Machine Status */}
      <Box sx={{ px: 3, py: 3, borderBottom: '1px solid rgba(30, 41, 59, 0.5)' }}>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5, textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>
          Live Connection
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
          <Box sx={{
            width: 10, height: 10, borderRadius: '50%',
            backgroundColor: STATUS_COLORS[status] || '#475569',
            animation: status === 'RUNNING' ? 'pulse-dot 1.5s infinite' : 'none',
            boxShadow: `0 0 10px ${STATUS_COLORS[status] || '#475569'}`
          }} className="pulse-dot" />
          <Typography variant="h4" sx={{ color: STATUS_COLORS[status] || '#94A3B8', fontWeight: 700 }}>
            {status}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <SettingsInputAntennaIcon sx={{ color: '#64748B', fontSize: 16 }} />
          <Typography variant="body2" color="text.secondary">
            TIG MES Interface Active
          </Typography>
        </Box>
      </Box>

      {/* Production Info */}
      <Box sx={{ px: 3, py: 3 }}>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2, textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>
          Machine Details
        </Typography>
        <Box sx={{ mb: 2 }}>
          <Typography variant="caption" color="text.disabled">Equipment ID</Typography>
          <Typography variant="body2" sx={{ fontWeight: 600, color: '#E2E8F0' }}>ENGEL E-MAC 310/100</Typography>
        </Box>
        <Box sx={{ mb: 2 }}>
          <Typography variant="caption" color="text.disabled">Location</Typography>
          <Typography variant="body2" sx={{ fontWeight: 600, color: '#E2E8F0' }}>Plant A - Sector 4</Typography>
        </Box>
        <Box sx={{ mb: 2 }}>
          <Typography variant="caption" color="text.disabled">Active Part</Typography>
          <Typography variant="body2" sx={{ fontWeight: 600, color: '#3B82F6' }}>{currentData.part_id}</Typography>
        </Box>
      </Box>

      {/* Alerts badge */}
      {openAlerts > 0 && (
        <Box sx={{ px: 3, py: 2, mt: 'auto', borderTop: '1px solid rgba(30, 41, 59, 0.5)', backgroundColor: 'rgba(245, 158, 11, 0.05)' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <NotificationsActiveIcon sx={{ color: '#F59E0B', fontSize: 18 }} />
            <Typography variant="body2" color="warning.main" fontWeight={600}>
              {openAlerts} Active Alert{openAlerts > 1 ? 's' : ''}
            </Typography>
          </Box>
        </Box>
      )}

      {/* Footer */}
      <Box sx={{ px: 3, py: 2, borderTop: '1px solid rgba(30, 41, 59, 0.5)', mt: openAlerts > 0 ? 0 : 'auto' }}>
        <Typography variant="caption" color="text.disabled">SmartMold AI v1.0</Typography>
        <Typography variant="caption" color="text.disabled" sx={{ display: 'block' }}>Powered by XGBoost & SHAP</Typography>
      </Box>
    </Drawer>
  );
}
