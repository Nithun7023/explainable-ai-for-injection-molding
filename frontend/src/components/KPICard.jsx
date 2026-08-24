import React from 'react';
import { Box, Typography, Chip, LinearProgress } from '@mui/material';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';

const RISK_CONFIG = {
  LOW: { color: '#22C55E', bg: 'rgba(34,197,94,0.1)', label: '● LOW' },
  MEDIUM: { color: '#F59E0B', bg: 'rgba(245,158,11,0.1)', label: '▲ MEDIUM' },
  HIGH: { color: '#EF4444', bg: 'rgba(239,68,68,0.1)', label: '▲ HIGH' },
  CRITICAL: { color: '#DC2626', bg: 'rgba(220,38,38,0.15)', label: '⬆ CRITICAL' },
};

export default function KPICard({ title, value, unit = '', subtitle, trend, trendValue, risk, progress, progressColor, icon, color }) {
  const riskCfg = risk ? RISK_CONFIG[risk] : null;
  const trendUp = trend === 'up';
  const trendColor = trendUp ? '#22C55E' : '#EF4444';

  return (
    <Box sx={{
      background: 'linear-gradient(135deg, #0F1929 0%, #0D1F33 100%)',
      border: riskCfg ? `1px solid ${riskCfg.color}33` : '1px solid #1E293B',
      borderRadius: 2,
      p: 2.5,
      height: '100%',
      position: 'relative',
      overflow: 'hidden',
      transition: 'all 0.2s',
      '&:hover': { borderColor: '#334155', transform: 'translateY(-1px)' },
    }}>
      {/* Background accent */}
      {color && (
        <Box sx={{
          position: 'absolute', top: 0, right: 0,
          width: 80, height: 80,
          background: `radial-gradient(circle at top right, ${color}22, transparent 70%)`,
          pointerEvents: 'none',
        }} />
      )}

      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
        <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>
          {title}
        </Typography>
        {icon && <Box sx={{ color: color || '#94A3B8', opacity: 0.8 }}>{icon}</Box>}
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.5, mb: 0.5 }}>
        <Typography className="kpi-value" sx={{ color: riskCfg ? riskCfg.color : (color || '#F1F5F9') }}>
          {value}
        </Typography>
        {unit && <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>{unit}</Typography>}
      </Box>

      {subtitle && <Typography variant="caption" color="text.secondary">{subtitle}</Typography>}

      {trend && trendValue && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.5 }}>
          {trendUp ? <TrendingUpIcon sx={{ fontSize: 14, color: trendColor }} /> : <TrendingDownIcon sx={{ fontSize: 14, color: trendColor }} />}
          <Typography variant="caption" sx={{ color: trendColor, fontWeight: 600 }}>{trendValue}</Typography>
        </Box>
      )}

      {typeof progress === 'number' && (
        <Box sx={{ mt: 1.5 }}>
          <LinearProgress
            variant="determinate"
            value={Math.min(progress, 100)}
            sx={{ '& .MuiLinearProgress-bar': { backgroundColor: progressColor || color || '#3B82F6' } }}
          />
        </Box>
      )}

      {riskCfg && (
        <Box sx={{ mt: 1.5 }}>
          <Chip
            label={riskCfg.label}
            size="small"
            sx={{ backgroundColor: riskCfg.bg, color: riskCfg.color, fontWeight: 700, fontSize: '0.7rem', height: 20 }}
          />
        </Box>
      )}
    </Box>
  );
}
