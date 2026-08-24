import React from 'react';
import { useSelector } from 'react-redux';
import { Grid, Box, Typography, Chip, LinearProgress, Divider } from '@mui/material';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, AreaChart, Area } from 'recharts';
import ThermostatIcon from '@mui/icons-material/Thermostat';
import SpeedIcon from '@mui/icons-material/Speed';
import TimerIcon from '@mui/icons-material/Timer';
import WaterIcon from '@mui/icons-material/Water';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';

const QUALITY_COLORS = { TARGET: '#22C55E', ACCEPTABLE: '#3B82F6', WASTE: '#EF4444', INEFFICIENT: '#F59E0B' };

function SensorGauge({ label, value, unit, min, max, warning, critical, icon, color }) {
  const pct = Math.min(Math.max(((value - min) / (max - min)) * 100, 0), 100);
  const isWarning = value >= warning;
  const isCritical = critical && value >= critical;
  const barColor = isCritical ? '#EF4444' : isWarning ? '#F59E0B' : color || '#22C55E';

  return (
    <Box sx={{ 
      p: 2.5, 
      background: 'rgba(15, 25, 41, 0.4)', 
      backdropFilter: 'blur(20px)',
      border: `1px solid ${barColor}33`, 
      borderRadius: 3,
      position: 'relative',
      overflow: 'hidden',
      transition: 'all 0.3s ease',
      boxShadow: `0 4px 20px ${barColor}11`
    }}>
      {/* Ambient background glow for critical states */}
      {isCritical && (
        <Box sx={{
          position: 'absolute', top: 0, right: 0, bottom: 0, left: 0,
          background: `radial-gradient(circle at 100% 0%, ${barColor}22 0%, transparent 70%)`,
          animation: 'pulse-dot 1.5s infinite',
          pointerEvents: 'none'
        }} />
      )}
      
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5, position: 'relative', zIndex: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Box sx={{ 
            color: barColor, 
            background: `${barColor}15`,
            p: 0.8,
            borderRadius: 2,
            display: 'flex'
          }}>{icon}</Box>
          <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 700 }}>{label}</Typography>
        </Box>
        <Chip label={isCritical ? 'CRITICAL' : isWarning ? 'WARNING' : 'NORMAL'} size="small"
          sx={{ height: 20, fontSize: '0.62rem', fontWeight: 800, letterSpacing: '0.05em', backgroundColor: `${barColor}15`, color: barColor, border: `1px solid ${barColor}33` }} />
      </Box>
      <Typography sx={{ fontSize: '2.5rem', fontWeight: 900, letterSpacing: '-0.04em', color: barColor, lineHeight: 1, textShadow: `0 0 20px ${barColor}66` }}>
        {typeof value === 'number' ? value.toFixed(1) : '—'}
        <Typography component="span" variant="caption" sx={{ ml: 0.5, fontSize: '0.9rem', color: 'text.secondary', fontWeight: 600 }}>{unit}</Typography>
      </Typography>
      
      <Box sx={{ mt: 2.5, position: 'relative', height: 8, backgroundColor: '#1E293B', borderRadius: 4, overflow: 'hidden' }}>
        <Box sx={{ 
          position: 'absolute', top: 0, left: 0, width: `${pct}%`, height: '100%', 
          background: `linear-gradient(90deg, ${barColor}99, ${barColor})`, 
          borderRadius: 4, 
          transition: 'width 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
          boxShadow: `0 0 10px ${barColor}`
        }} />
      </Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 0.8 }}>
        <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 600, fontSize: '0.65rem' }}>{min}{unit}</Typography>
        <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 600, fontSize: '0.65rem' }}>{max}{unit}</Typography>
      </Box>
    </Box>
  );
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <Box sx={{ background: 'rgba(6, 13, 26, 0.9)', backdropFilter: 'blur(10px)', border: '1px solid #1E293B', borderRadius: 2, p: 1.5, boxShadow: '0 8px 32px rgba(0,0,0,0.5)' }}>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>{label}</Typography>
      {payload.map((p, i) => (
        <Box key={i} sx={{ display: 'flex', justifyContent: 'space-between', gap: 3, mb: 0.5 }}>
          <Typography variant="caption" sx={{ color: p.color, fontWeight: 600 }}>{p.name}</Typography>
          <Typography variant="caption" sx={{ color: p.color, fontWeight: 800 }}>{typeof p.value === 'number' ? p.value.toFixed(2) : p.value}</Typography>
        </Box>
      ))}
    </Box>
  );
};

const SENSORS = [
  { key: 'melt_temperature', label: 'Melt Temperature', unit: '°C', min: 100, max: 300, warning: 270, critical: 290, icon: <ThermostatIcon fontSize="small" />, color: '#3B82F6' },
  { key: 'mold_temperature', label: 'Mold Temperature', unit: '°C', min: 50, max: 150, warning: 130, critical: 145, icon: <ThermostatIcon fontSize="small" />, color: '#06B6D4' },
  { key: 'injection_pressure', label: 'Injection Pressure', unit: ' bar', min: 800, max: 2000, warning: 1800, icon: <SpeedIcon fontSize="small" />, color: '#8B5CF6' },
  { key: 'cycle_time', label: 'Cycle Time', unit: 's', min: 30, max: 120, warning: 100, critical: 115, icon: <TimerIcon fontSize="small" />, color: '#F59E0B' },
  { key: 'shot_volume', label: 'Shot Volume', unit: ' cm³', min: 14, max: 24, warning: 22, icon: <WaterIcon fontSize="small" />, color: '#22C55E' },
];

export default function LiveMonitoring() {
  const { currentData, history } = useSelector(s => s.machine);
  const latestQuality = currentData.quality?.toUpperCase();
  const qColor = QUALITY_COLORS[latestQuality] || '#94A3B8';

  const explanation = currentData.explanation || {};
  const features = explanation.top_features || [];
  const maxImpact = features.length ? Math.max(...features.map(f => Math.abs(f.impact))) : 1;
  const actions = explanation.corrective_actions || [];

  const isWaste = latestQuality === 'WASTE';

  return (
    <Box sx={{ pb: 6 }}>
      <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <Box>
          <Typography variant="h1" sx={{ fontSize: '2.5rem', fontWeight: 900, letterSpacing: '-0.03em', mb: 0.5 }}>Live Intelligence</Typography>
          <Typography variant="body1" color="text.secondary" sx={{ letterSpacing: '0.02em' }}>
            Real-time SCADA View — Autonomous Quality Control
          </Typography>
        </Box>
        <Box sx={{ textAlign: 'right' }}>
          <Typography variant="caption" sx={{ color: 'text.disabled', letterSpacing: '0.1em', fontWeight: 700, textTransform: 'uppercase' }}>System Status</Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
            <Box className="pulse-dot" sx={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#22C55E', boxShadow: '0 0 12px #22C55E' }} />
            <Typography variant="body2" sx={{ color: '#22C55E', fontWeight: 700 }}>PREDICTION ENGINE ACTIVE</Typography>
          </Box>
        </Box>
      </Box>

      {/* Hero Banner: Prediction & Risk */}
      <Box sx={{
        mb: 4, p: 4, borderRadius: 4, position: 'relative', overflow: 'hidden',
        background: `rgba(15, 25, 41, 0.4)`,
        backdropFilter: 'blur(20px)',
        border: `1px solid ${qColor}44`,
        boxShadow: `0 8px 32px ${qColor}15`
      }}>
        {/* Animated background gradient based on quality */}
        <Box sx={{
          position: 'absolute', top: '-50%', left: '-50%', width: '200%', height: '200%',
          background: `radial-gradient(circle at 50% 50%, ${qColor}11 0%, transparent 50%)`,
          animation: isWaste ? 'pulse-dot 2s infinite' : 'none',
          pointerEvents: 'none', zIndex: 0
        }} />
        
        <Grid container spacing={4} sx={{ position: 'relative', zIndex: 1 }}>
          <Grid item xs={12} md={3}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, letterSpacing: '0.1em' }}>CURRENT PART ID</Typography>
            <Typography variant="h2" sx={{ mt: 1, fontSize: '2rem', fontWeight: 800 }}>{currentData.part_id}</Typography>
          </Grid>
          <Grid item xs={12} md={4}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, letterSpacing: '0.1em' }}>AI CLASSIFICATION</Typography>
            <Typography variant="h2" sx={{ mt: 1, fontSize: '2.5rem', fontWeight: 900, color: qColor, textShadow: `0 0 20px ${qColor}66` }}>
              {latestQuality || 'UNKNOWN'}
            </Typography>
          </Grid>
          <Grid item xs={12} md={2}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, letterSpacing: '0.1em' }}>CONFIDENCE</Typography>
            <Typography variant="h2" sx={{ mt: 1, fontSize: '2rem', fontWeight: 800, color: '#F1F5F9' }}>
              {currentData.confidence}<span style={{ fontSize: '1rem', color: '#94A3B8' }}>%</span>
            </Typography>
          </Grid>
          <Grid item xs={12} md={3} sx={{ textAlign: 'right' }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, letterSpacing: '0.1em', display: 'block', mb: 1.5 }}>DEFECT RISK LEVEL</Typography>
            <Chip label={currentData.risk} size="medium" sx={{ 
              px: 2, py: 2.5, fontSize: '1rem', fontWeight: 800, letterSpacing: '0.05em',
              backgroundColor: `${qColor}22`, color: qColor, border: `2px solid ${qColor}44`,
              animation: isWaste ? 'pulse-dot 1s infinite' : 'none'
            }} />
          </Grid>
        </Grid>
      </Box>

      {/* Live AI Explainability & Corrective Actions */}
      <Grid container spacing={4} sx={{ mb: 4 }}>
        {/* Explainability - Why Defect? */}
        <Grid item xs={12} md={6}>
          <Box sx={{ 
            background: 'rgba(15, 25, 41, 0.4)', backdropFilter: 'blur(20px)', 
            border: '1px solid #1E293B', borderRadius: 4, p: 3, height: '100%',
            position: 'relative', overflow: 'hidden'
          }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
              <Box>
                <Typography variant="h3" sx={{ fontWeight: 800, color: '#F1F5F9' }}>Real-Time Inference (SHAP)</Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                  Feature impact on current prediction
                </Typography>
              </Box>
              <Chip label="LIVE" size="small" sx={{ backgroundColor: '#EF444422', color: '#EF4444', fontWeight: 800, letterSpacing: '0.1em', animation: 'pulse-dot 1s infinite' }} />
            </Box>
            
            {features.length > 0 ? features.slice(0, 5).map((f, i) => {
              const pct = (Math.abs(f.impact) / maxImpact) * 100;
              const isRisk = f.direction === 'increases_risk';
              const barColor = isRisk ? '#EF4444' : '#22C55E';
              return (
                <Box key={i} sx={{ mb: 2 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.8 }}>
                    <Typography variant="body2" sx={{ fontWeight: 600, color: '#E2E8F0' }}>{f.name}</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 800, color: barColor }}>{f.impact_pct}</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    {!isRisk && <Box sx={{ flex: 1, display: 'flex', justifyContent: 'flex-end' }}>
                      <Box sx={{ height: 8, width: `${pct}%`, background: `linear-gradient(-90deg, ${barColor}99, ${barColor})`, borderRadius: 2, transition: 'width 0.4s ease' }} />
                    </Box>}
                    <Divider orientation="vertical" flexItem sx={{ borderColor: '#334155', borderWidth: 1 }} />
                    {isRisk ? <Box sx={{ flex: 1 }}>
                      <Box sx={{ height: 8, width: `${pct}%`, background: `linear-gradient(90deg, ${barColor}99, ${barColor})`, borderRadius: 2, transition: 'width 0.4s ease' }} />
                    </Box> : <Box sx={{ flex: 1 }} />}
                  </Box>
                </Box>
              );
            }) : (
              <Box sx={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Typography color="text.secondary">Waiting for inference data...</Typography>
              </Box>
            )}
          </Box>
        </Grid>
        
        {/* Corrective Actions - What to change? */}
        <Grid item xs={12} md={6}>
          <Box sx={{ 
            background: isWaste ? 'rgba(239, 68, 68, 0.05)' : 'rgba(59, 130, 246, 0.05)', 
            backdropFilter: 'blur(20px)', 
            border: `1px solid ${isWaste ? '#EF444444' : '#3B82F633'}`, 
            borderRadius: 4, p: 3, height: '100%' 
          }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
              {isWaste ? <WarningAmberIcon sx={{ color: '#EF4444', fontSize: 32 }} /> : <SpeedIcon sx={{ color: '#3B82F6', fontSize: 32 }} />}
              <Box>
                <Typography variant="h3" sx={{ fontWeight: 800, color: isWaste ? '#EF4444' : '#3B82F6' }}>Actionable Intelligence</Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                  {isWaste ? 'Critical adjustments required immediately' : 'Optimal parameters maintained'}
                </Typography>
              </Box>
            </Box>

            {actions.length > 0 ? (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {actions.slice(0, 3).map((act, i) => {
                  const isRisk = act.direction === 'increases_risk';
                  return (
                    <Box key={i} sx={{ 
                      p: 2, 
                      background: 'rgba(6, 13, 26, 0.6)', 
                      borderRadius: 2, 
                      borderLeft: `4px solid ${isRisk ? '#EF4444' : '#22C55E'}`,
                      boxShadow: '0 4px 12px rgba(0,0,0,0.2)'
                    }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1 }}>
                        <Typography sx={{ fontSize: '1.2rem' }}>{act.icon}</Typography>
                        <Typography variant="body1" sx={{ color: isRisk ? '#EF4444' : '#22C55E', fontWeight: 700 }}>{act.feature}</Typography>
                      </Box>
                      <Typography variant="body2" sx={{ color: '#F1F5F9', pl: 4, fontWeight: 500, letterSpacing: '0.01em', lineHeight: 1.5 }}>
                        {act.action}
                      </Typography>
                    </Box>
                  );
                })}
              </Box>
            ) : (
              <Box sx={{ height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(6, 13, 26, 0.4)', borderRadius: 2 }}>
                <Typography color="text.secondary" sx={{ fontWeight: 600 }}>System stabilizing. No immediate actions required.</Typography>
              </Box>
            )}
          </Box>
        </Grid>
      </Grid>

      {/* Sensor gauges */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {SENSORS.map(sensor => (
          <Grid item xs={12} sm={6} md={4} lg={2.4} key={sensor.key}>
            <SensorGauge {...sensor} value={currentData[sensor.key]} />
          </Grid>
        ))}
      </Grid>

      {/* Real-time charts */}
      <Typography variant="h3" sx={{ fontWeight: 800, mb: 3, px: 1 }}>Process Telemetry</Typography>
      <Grid container spacing={3}>
        {[
          { key: 'waste_probability', name: 'Defect Probability (%)', stroke: '#EF4444', fill: '#EF4444', ref: 50, max: 100 },
          { key: 'melt_temperature', name: 'Melt Temp (°C)', stroke: '#3B82F6', fill: '#3B82F6', ref: 220 },
          { key: 'injection_pressure', name: 'Inj. Pressure (bar)', stroke: '#8B5CF6', fill: '#8B5CF6', ref: 1200 },
        ].map(({ key, name, stroke, fill, ref, max }) => (
          <Grid item xs={12} md={4} key={key}>
            <Box sx={{ 
              background: 'rgba(15, 25, 41, 0.4)', backdropFilter: 'blur(20px)', 
              border: '1px solid #1E293B', borderRadius: 3, p: 2.5 
            }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="body1" sx={{ fontWeight: 700, color: '#E2E8F0' }}>{name}</Typography>
                <Box className="pulse-dot" sx={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: stroke }} />
              </Box>
              <Box sx={{ height: 180 }}>
                <ResponsiveContainer>
                  <AreaChart data={history}>
                    <defs>
                      <linearGradient id={`fill_${key}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={fill} stopOpacity={0.3}/>
                        <stop offset="95%" stopColor={fill} stopOpacity={0.0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                    <XAxis dataKey="timestamp" stroke="#475569" tick={{ fontSize: 9 }} interval="preserveStartEnd" minTickGap={20} />
                    <YAxis stroke="#475569" tick={{ fontSize: 9 }} domain={[0, max || 'auto']} />
                    <Tooltip content={<CustomTooltip />} />
                    <ReferenceLine y={ref} stroke={stroke} strokeDasharray="4 2" strokeOpacity={0.5} />
                    <Area type="monotone" dataKey={key} name={name} stroke={stroke} strokeWidth={3} fillOpacity={1} fill={`url(#fill_${key})`} isAnimationActive={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </Box>
            </Box>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
}
