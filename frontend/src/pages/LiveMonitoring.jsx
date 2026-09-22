import React, { useState, useCallback } from 'react';
import { useSelector } from 'react-redux';
import {
  Grid, Box, Typography, Chip, Divider, Slider,
  Button, CircularProgress, Collapse, Tooltip,
} from '@mui/material';
import {
  XAxis, YAxis, CartesianGrid, Tooltip as ReTooltip,
  ResponsiveContainer, ReferenceLine, AreaChart, Area,
} from 'recharts';
import ThermostatIcon from '@mui/icons-material/Thermostat';
import SpeedIcon from '@mui/icons-material/Speed';
import TimerIcon from '@mui/icons-material/Timer';
import WaterIcon from '@mui/icons-material/Water';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import TuneIcon from '@mui/icons-material/Tune';
import AutoFixHighIcon from '@mui/icons-material/AutoFixHigh';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import SyncIcon from '@mui/icons-material/Sync';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { autoOptimize, applyParameters } from '../services/api';

const QUALITY_COLORS = { TARGET: '#22C55E', ACCEPTABLE: '#3B82F6', WASTE: '#EF4444', INEFFICIENT: '#F59E0B' };

function SensorGauge({ label, value, unit, min, max, warning, critical, icon, color }) {
  const pct = Math.min(Math.max(((value - min) / (max - min)) * 100, 0), 100);
  const isWarning = value >= warning;
  const isCritical = critical && value >= critical;
  const barColor = isCritical ? '#EF4444' : isWarning ? '#F59E0B' : color || '#22C55E';
  return (
    <Box sx={{ p: 2.5, background: 'rgba(15,25,41,0.4)', backdropFilter: 'blur(20px)', border: `1px solid ${barColor}33`, borderRadius: 3, position: 'relative', overflow: 'hidden', transition: 'all 0.3s ease', boxShadow: `0 4px 20px ${barColor}11` }}>
      {isCritical && <Box sx={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, background: `radial-gradient(circle at 100% 0%, ${barColor}22 0%, transparent 70%)`, animation: 'pulse-dot 1.5s infinite', pointerEvents: 'none' }} />}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5, position: 'relative', zIndex: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Box sx={{ color: barColor, background: `${barColor}15`, p: 0.8, borderRadius: 2, display: 'flex' }}>{icon}</Box>
          <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 700 }}>{label}</Typography>
        </Box>
        <Chip label={isCritical ? 'CRITICAL' : isWarning ? 'WARNING' : 'NORMAL'} size="small" sx={{ height: 20, fontSize: '0.62rem', fontWeight: 800, letterSpacing: '0.05em', backgroundColor: `${barColor}15`, color: barColor, border: `1px solid ${barColor}33` }} />
      </Box>
      <Typography sx={{ fontSize: '2.5rem', fontWeight: 900, letterSpacing: '-0.04em', color: barColor, lineHeight: 1, textShadow: `0 0 20px ${barColor}66` }}>
        {typeof value === 'number' ? value.toFixed(1) : '\u2014'}
        <Typography component="span" variant="caption" sx={{ ml: 0.5, fontSize: '0.9rem', color: 'text.secondary', fontWeight: 600 }}>{unit}</Typography>
      </Typography>
      <Box sx={{ mt: 2.5, position: 'relative', height: 8, backgroundColor: '#1E293B', borderRadius: 4, overflow: 'hidden' }}>
        <Box sx={{ position: 'absolute', top: 0, left: 0, width: `${pct}%`, height: '100%', background: `linear-gradient(90deg, ${barColor}99, ${barColor})`, borderRadius: 4, transition: 'width 0.4s cubic-bezier(0.4,0,0.2,1)', boxShadow: `0 0 10px ${barColor}` }} />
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
    <Box sx={{ background: 'rgba(6,13,26,0.9)', backdropFilter: 'blur(10px)', border: '1px solid #1E293B', borderRadius: 2, p: 1.5, boxShadow: '0 8px 32px rgba(0,0,0,0.5)' }}>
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
  { key: 'melt_temperature',   label: 'Melt Temperature',   unit: '\u00b0C',  min: 100, max: 300, warning: 270, critical: 290, icon: <ThermostatIcon fontSize="small" />, color: '#3B82F6' },
  { key: 'mold_temperature',   label: 'Mold Temperature',   unit: '\u00b0C',  min: 50,  max: 150, warning: 130, critical: 145, icon: <ThermostatIcon fontSize="small" />, color: '#06B6D4' },
  { key: 'injection_pressure', label: 'Injection Pressure', unit: ' bar', min: 800, max: 2000, warning: 1800,              icon: <SpeedIcon fontSize="small" />,       color: '#8B5CF6' },
  { key: 'cycle_time',         label: 'Cycle Time',         unit: 's',    min: 30,  max: 120, warning: 100, critical: 115, icon: <TimerIcon fontSize="small" />,       color: '#F59E0B' },
  { key: 'shot_volume',        label: 'Shot Volume',        unit: ' cm\u00b3', min: 14,  max: 24,  warning: 22,               icon: <WaterIcon fontSize="small" />,       color: '#22C55E' },
];

const SIM_PARAMS = [
  { field: 'melt_temperature',        label: 'Melt Temperature',        unit: '\u00b0C',   min: 180, max: 260,  step: 1   },
  { field: 'mold_temperature',        label: 'Mold Temperature',        unit: '\u00b0C',   min: 40,  max: 120,  step: 1   },
  { field: 'injection_pressure_peak', label: 'Injection Pressure Peak', unit: ' bar', min: 600, max: 1800, step: 10  },
  { field: 'cycle_time',              label: 'Cycle Time',              unit: 's',    min: 30,  max: 120,  step: 1   },
  { field: 'back_pressure_peak',      label: 'Back Pressure Peak',      unit: ' bar', min: 2,   max: 30,   step: 0.5 },
  { field: 'shot_volume',             label: 'Shot Volume',             unit: ' cm\u00b3', min: 10,  max: 30,   step: 0.5 },
  { field: 'closing_force',           label: 'Closing Force',           unit: ' kN',  min: 400, max: 1800, step: 25  },
  { field: 'screw_position_hold',     label: 'Screw Position (Hold)',   unit: ' mm',  min: 1,   max: 20,   step: 0.5 },
];

function SimParamRow({ param, value, suggestedValue, onChange }) {
  const hasSuggestion = suggestedValue !== undefined && Math.abs(suggestedValue - value) > 0.01;
  const dir = hasSuggestion ? (suggestedValue > value ? '\u2191' : '\u2193') : null;
  return (
    <Box sx={{ mb: 2.5 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.8 }}>
        <Typography variant="caption" sx={{ color: '#94A3B8', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{param.label}</Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {hasSuggestion && (
            <Tooltip title={`AI suggests: ${suggestedValue}${param.unit}`}>
              <Chip label={`${dir} ${suggestedValue}${param.unit}`} size="small"
                sx={{ height: 20, fontSize: '0.65rem', fontWeight: 800, background: 'rgba(34,197,94,0.12)', color: '#22C55E', border: '1px solid rgba(34,197,94,0.3)', cursor: 'pointer', '&:hover': { background: 'rgba(34,197,94,0.2)' } }}
                onClick={() => onChange(suggestedValue)} />
            </Tooltip>
          )}
          <Typography variant="caption" sx={{ color: '#F1F5F9', fontWeight: 800, fontSize: '0.85rem', minWidth: 60, textAlign: 'right' }}>
            {typeof value === 'number' ? value.toFixed(1) : value}{param.unit}
          </Typography>
        </Box>
      </Box>
      <Slider value={value} min={param.min} max={param.max} step={param.step} onChange={(_, v) => onChange(v)}
        sx={{ color: hasSuggestion ? '#22C55E' : '#3B82F6', height: 4,
          '& .MuiSlider-thumb': { width: 14, height: 14, boxShadow: `0 0 8px ${hasSuggestion ? '#22C55E' : '#3B82F6'}88` },
          '& .MuiSlider-track': { border: 'none' },
          '& .MuiSlider-rail': { opacity: 0.2, backgroundColor: '#475569' } }} />
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: -0.5 }}>
        <Typography variant="caption" sx={{ color: '#334155', fontSize: '0.6rem' }}>{param.min}{param.unit}</Typography>
        <Typography variant="caption" sx={{ color: '#334155', fontSize: '0.6rem' }}>{param.max}{param.unit}</Typography>
      </Box>
    </Box>
  );
}

function WasteProbGauge({ label, value, color }) {
  const pct = Math.min(value, 100);
  return (
    <Box sx={{ textAlign: 'center', flex: 1 }}>
      <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', display: 'block', mb: 1 }}>{label}</Typography>
      <Box sx={{ position: 'relative', display: 'inline-flex' }}>
        <CircularProgress variant="determinate" value={100} size={90} sx={{ color: 'rgba(30,41,59,0.8)', position: 'absolute' }} thickness={6} />
        <CircularProgress variant="determinate" value={pct} size={90} thickness={6} sx={{ color, filter: `drop-shadow(0 0 6px ${color}88)` }} />
        <Box sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Typography sx={{ fontSize: '1.1rem', fontWeight: 900, color, lineHeight: 1 }}>
            {typeof value === 'number' ? value.toFixed(1) : '\u2014'}
            <Typography component="span" sx={{ fontSize: '0.65rem', color: '#64748B' }}>%</Typography>
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}

export default function LiveMonitoring() {
  const { currentData, history } = useSelector(s => s.machine);
  const latestQuality = currentData.quality?.toUpperCase();
  const qColor = QUALITY_COLORS[latestQuality] || '#94A3B8';
  const explanation = currentData.explanation || {};
  const features = explanation.top_features || [];
  const maxImpact = features.length ? Math.max(...features.map(f => Math.abs(f.impact))) : 1;
  const actions = explanation.corrective_actions || [];
  const isWaste = latestQuality === 'WASTE';

  const [simOpen, setSimOpen] = useState(false);
  const [simParams, setSimParams] = useState({});
  const [optimizing, setOptimizing] = useState(false);
  const [optimizeResult, setOptimizeResult] = useState(null);

  const handleOpenSim = useCallback(() => {
    const live = {
      melt_temperature:        currentData.melt_temperature ?? 220,
      mold_temperature:        currentData.mold_temperature ?? 80,
      injection_pressure_peak: currentData.injection_pressure ?? 1200,
      cycle_time:              currentData.cycle_time ?? 75,
      back_pressure_peak:      currentData.back_pressure ?? 10,
      shot_volume:             currentData.shot_volume ?? 18,
      closing_force:           currentData.closing_force ?? 900,
      screw_position_hold:     currentData.screw_position ?? 5,
    };
    setSimParams(live);
    setOptimizeResult(null);
    setSimOpen(prev => !prev);
  }, [currentData]);

  const handleParamChange = (field, val) => setSimParams(p => ({ ...p, [field]: val }));

  
  const [autoPilot, setAutoPilot] = useState(false);
  const autoPilotRef = React.useRef(false);
  autoPilotRef.current = autoPilot;

  React.useEffect(() => {
    if (autoPilotRef.current && latestQuality === 'WASTE' && !optimizing) {
      handleAutoOptimize(true);
    }
  }, [latestQuality]);

  const handleAutoOptimize = async (isAuto = false) => {

    setOptimizing(true);
    setOptimizeResult(null);
    try {
      const payload = {
        melt_temperature:        simParams.melt_temperature ?? 220,
        mold_temperature:        simParams.mold_temperature ?? 80,
        injection_pressure_peak: simParams.injection_pressure_peak ?? 1200,
        cycle_time:              simParams.cycle_time ?? 75,
        back_pressure_peak:      simParams.back_pressure_peak ?? 10,
        shot_volume:             simParams.shot_volume ?? 18,
        closing_force:           simParams.closing_force ?? 900,
        screw_position_hold:     simParams.screw_position_hold ?? 5,
        time_to_fill:            currentData.time_to_fill ?? 6.5,
        plasticizing_time:       currentData.plasticizing_time ?? 3.5,
        clamping_force_peak:     currentData.closing_force ?? 900,
        torque_peak:             currentData.torque_peak ?? 50,
        torque_mean:             currentData.torque_mean ?? 40,
      };
      const { data } = await autoOptimize(payload);
      setOptimizeResult(data);
      if (isAuto && data?.suggested_params) {
        await applyParameters(data.suggested_params);
        setSimParams(prev => ({ ...prev, ...data.suggested_params }));
      }

    } catch (e) {
      console.error('Auto-optimize failed', e);
    } finally {
      setOptimizing(false);
    }
  };

  
  const handleApplySuggestions = async () => {
    if (!optimizeResult?.suggested_params) return;
    await applyParameters(optimizeResult.suggested_params);
    const sp = optimizeResult.suggested_params;
    setSimParams(prev => ({
      ...prev,
      melt_temperature:        sp.melt_temperature        ?? prev.melt_temperature,
      mold_temperature:        sp.mold_temperature        ?? prev.mold_temperature,
      injection_pressure_peak: sp.injection_pressure_peak ?? prev.injection_pressure_peak,
      cycle_time:              sp.cycle_time              ?? prev.cycle_time,
      back_pressure_peak:      sp.back_pressure_peak      ?? prev.back_pressure_peak,
      shot_volume:             sp.shot_volume             ?? prev.shot_volume,
      closing_force:           sp.closing_force           ?? prev.closing_force,
      screw_position_hold:     sp.screw_position_hold     ?? prev.screw_position_hold,
    }));
  };

  const riskColors = { CRITICAL: '#EF4444', HIGH: '#F97316', MEDIUM: '#F59E0B', LOW: '#22C55E' };
  const riskColor = riskColors[currentData.risk] || '#94A3B8';

  return (
    <Box sx={{ pb: 6 }}>
      <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <Box>
          <Typography variant="h1" sx={{ fontSize: '2.5rem', fontWeight: 900, letterSpacing: '-0.03em', mb: 0.5 }}>Live Intelligence</Typography>
          <Typography variant="body1" color="text.secondary" sx={{ letterSpacing: '0.02em' }}>Real-time SCADA View \u2014 Autonomous Quality Control</Typography>
        </Box>
        <Box sx={{ textAlign: 'right' }}>
          <Typography variant="caption" sx={{ color: 'text.disabled', letterSpacing: '0.1em', fontWeight: 700, textTransform: 'uppercase' }}>System Status</Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
            <Box className="pulse-dot" sx={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#22C55E', boxShadow: '0 0 12px #22C55E' }} />
            <Typography variant="body2" sx={{ color: '#22C55E', fontWeight: 700 }}>PREDICTION ENGINE ACTIVE</Typography>
          </Box>
        </Box>
      </Box>

      <Box sx={{ mb: 4, p: 4, borderRadius: 4, position: 'relative', overflow: 'hidden', background: 'rgba(15,25,41,0.4)', backdropFilter: 'blur(20px)', border: `1px solid ${qColor}44`, boxShadow: `0 8px 32px ${qColor}15` }}>
        <Box sx={{ position: 'absolute', top: '-50%', left: '-50%', width: '200%', height: '200%', background: `radial-gradient(circle at 50% 50%, ${qColor}11 0%, transparent 50%)`, animation: isWaste ? 'pulse-dot 2s infinite' : 'none', pointerEvents: 'none', zIndex: 0 }} />
        <Grid container spacing={4} sx={{ position: 'relative', zIndex: 1 }}>
          <Grid item xs={12} md={3}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, letterSpacing: '0.1em' }}>CURRENT PART ID</Typography>
            <Typography variant="h2" sx={{ mt: 1, fontSize: '2rem', fontWeight: 800 }}>{currentData.part_id}</Typography>
          </Grid>
          <Grid item xs={12} md={4}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, letterSpacing: '0.1em' }}>AI CLASSIFICATION</Typography>
            <Typography variant="h2" sx={{ mt: 1, fontSize: '2.5rem', fontWeight: 900, color: qColor, textShadow: `0 0 20px ${qColor}66` }}>{latestQuality || 'UNKNOWN'}</Typography>
          </Grid>
          <Grid item xs={12} md={2}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, letterSpacing: '0.1em' }}>CONFIDENCE</Typography>
            <Typography variant="h2" sx={{ mt: 1, fontSize: '2rem', fontWeight: 800, color: '#F1F5F9' }}>
              {currentData.confidence}<span style={{ fontSize: '1rem', color: '#94A3B8' }}>%</span>
            </Typography>
          </Grid>
          <Grid item xs={12} md={3} sx={{ textAlign: 'right' }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, letterSpacing: '0.1em', display: 'block', mb: 1.5 }}>DEFECT RISK LEVEL</Typography>
            <Chip label={currentData.risk} size="medium"
              sx={{ px: 2, py: 2.5, fontSize: '1rem', fontWeight: 800, letterSpacing: '0.05em', backgroundColor: `${riskColor}22`, color: riskColor, border: `2px solid ${riskColor}44`, animation: currentData.risk === 'CRITICAL' ? 'pulse-dot 1s infinite' : 'none' }} />
          </Grid>
        </Grid>
      </Box>

      <Grid container spacing={4} sx={{ mb: 4 }}>
        <Grid item xs={12} md={6}>
          <Box sx={{ background: 'rgba(15,25,41,0.4)', backdropFilter: 'blur(20px)', border: '1px solid #1E293B', borderRadius: 4, p: 3, height: '100%', position: 'relative', overflow: 'hidden' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
              <Box>
                <Typography variant="h3" sx={{ fontWeight: 800, color: '#F1F5F9' }}>Real-Time Inference (SHAP)</Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>Feature impact on current prediction</Typography>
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
                    {!isRisk && <Box sx={{ flex: 1, display: 'flex', justifyContent: 'flex-end' }}><Box sx={{ height: 8, width: `${pct}%`, background: `linear-gradient(-90deg, ${barColor}99, ${barColor})`, borderRadius: 2, transition: 'width 0.4s ease' }} /></Box>}
                    <Divider orientation="vertical" flexItem sx={{ borderColor: '#334155', borderWidth: 1 }} />
                    {isRisk ? <Box sx={{ flex: 1 }}><Box sx={{ height: 8, width: `${pct}%`, background: `linear-gradient(90deg, ${barColor}99, ${barColor})`, borderRadius: 2, transition: 'width 0.4s ease' }} /></Box> : <Box sx={{ flex: 1 }} />}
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
        <Grid item xs={12} md={6}>
          <Box sx={{ background: isWaste ? 'rgba(239,68,68,0.05)' : 'rgba(59,130,246,0.05)', backdropFilter: 'blur(20px)', border: `1px solid ${isWaste ? '#EF444444' : '#3B82F633'}`, borderRadius: 4, p: 3, height: '100%' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
              {isWaste ? <WarningAmberIcon sx={{ color: '#EF4444', fontSize: 32 }} /> : <SpeedIcon sx={{ color: '#3B82F6', fontSize: 32 }} />}
              <Box>
                <Typography variant="h3" sx={{ fontWeight: 800, color: isWaste ? '#EF4444' : '#3B82F6' }}>Actionable Intelligence</Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>{isWaste ? 'Critical adjustments required immediately' : 'Optimal parameters maintained'}</Typography>
              </Box>
            </Box>
            {actions.length > 0 ? (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {actions.slice(0, 3).map((act, i) => {
                  const isRisk = act.direction === 'increases_risk';
                  return (
                    <Box key={i} sx={{ p: 2, background: 'rgba(6,13,26,0.6)', borderRadius: 2, borderLeft: `4px solid ${isRisk ? '#EF4444' : '#22C55E'}`, boxShadow: '0 4px 12px rgba(0,0,0,0.2)' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1 }}>
                        <Typography sx={{ fontSize: '1.2rem' }}>{act.icon}</Typography>
                        <Typography variant="body1" sx={{ color: isRisk ? '#EF4444' : '#22C55E', fontWeight: 700 }}>{act.feature}</Typography>
                      </Box>
                      <Typography variant="body2" sx={{ color: '#F1F5F9', pl: 4, fontWeight: 500, letterSpacing: '0.01em', lineHeight: 1.5 }}>{act.action}</Typography>
                    </Box>
                  );
                })}
              </Box>
            ) : (
              <Box sx={{ height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(6,13,26,0.4)', borderRadius: 2 }}>
                <Typography color="text.secondary" sx={{ fontWeight: 600 }}>System stabilizing. No immediate actions required.</Typography>
              </Box>
            )}
          </Box>
        </Grid>
      </Grid>

      <Grid container spacing={3} sx={{ mb: 4 }}>
        {SENSORS.map(sensor => (
          <Grid item xs={12} sm={6} md={4} lg={2.4} key={sensor.key}>
            <SensorGauge {...sensor} value={currentData[sensor.key]} />
          </Grid>
        ))}
      </Grid>

      <Box sx={{ mb: 4 }}>
        <Box onClick={handleOpenSim} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', p: 3, borderRadius: simOpen ? '16px 16px 0 0' : 4, background: simOpen ? 'rgba(59,130,246,0.12)' : 'rgba(15,25,41,0.5)', backdropFilter: 'blur(20px)', border: `1px solid ${simOpen ? '#3B82F644' : '#1E293B'}`, cursor: 'pointer', transition: 'all 0.3s ease', '&:hover': { background: 'rgba(59,130,246,0.1)', borderColor: '#3B82F633' } }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box sx={{ p: 1, borderRadius: 2, background: 'rgba(59,130,246,0.15)', color: '#3B82F6', display: 'flex' }}><TuneIcon /></Box>
            <Box>
              <Typography variant="h3" sx={{ fontWeight: 800, color: '#F1F5F9' }}>What-If Simulation &amp; Waste Optimizer</Typography>
              <Typography variant="caption" color="text.secondary">Adjust parameters \u2022 AI auto-suggests optimized values to reduce waste</Typography>
            </Box>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>

            <Box onClick={e => e.stopPropagation()} sx={{ display: 'flex', alignItems: 'center', gap: 1, mr: 1 }}>
              <Typography variant="caption" sx={{ color: autoPilot ? '#22C55E' : '#64748B', fontWeight: 700 }}>AUTOPILOT</Typography>
              <div 
                onClick={() => setAutoPilot(!autoPilot)}
                style={{ width: 36, height: 20, borderRadius: 10, background: autoPilot ? '#22C55E' : '#334155', position: 'relative', cursor: 'pointer', transition: 'all 0.3s' }}>
                <div style={{ width: 16, height: 16, borderRadius: '50%', background: '#fff', position: 'absolute', top: 2, left: autoPilot ? 18 : 2, transition: 'all 0.3s' }} />
              </div>
            </Box>
            {isWaste && !simOpen && !autoPilot && (
              <Chip label="AUTO-FIX AVAILABLE" size="small" sx={{ background: 'rgba(34,197,94,0.12)', color: '#22C55E', border: '1px solid rgba(34,197,94,0.3)', fontWeight: 800, fontSize: '0.65rem', letterSpacing: '0.05em', animation: 'pulse-dot 2s infinite' }} />
            )}
            {simOpen ? <ExpandLessIcon sx={{ color: '#64748B' }} /> : <ExpandMoreIcon sx={{ color: '#64748B' }} />}
          </Box>
        </Box>

        <Collapse in={simOpen}>
          <Box sx={{ p: 3, background: 'rgba(6,13,26,0.6)', backdropFilter: 'blur(20px)', border: '1px solid #1E293B', borderTop: 'none', borderRadius: '0 0 16px 16px' }}>
            <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
              <Button variant="outlined" startIcon={<SyncIcon />} onClick={handleOpenSim} size="small"
                sx={{ borderColor: '#334155', color: '#94A3B8', fontSize: '0.75rem', '&:hover': { borderColor: '#3B82F6', color: '#3B82F6', background: 'rgba(59,130,246,0.08)' } }}>
                Sync from Live
              </Button>
              <Button variant="contained" startIcon={optimizing ? <CircularProgress size={14} sx={{ color: 'inherit' }} /> : <AutoFixHighIcon />}
                onClick={handleAutoOptimize} disabled={optimizing} size="small"
                sx={{ background: 'linear-gradient(135deg,#22C55E,#16A34A)', color: '#fff', fontSize: '0.75rem', fontWeight: 700, boxShadow: '0 4px 14px rgba(34,197,94,0.3)', '&:hover': { background: 'linear-gradient(135deg,#16A34A,#15803D)' }, '&:disabled': { background: '#1E293B', color: '#475569' } }}>
                {optimizing ? 'Optimizing\u2026' : 'AI Auto-Optimize'}
              </Button>
              {optimizeResult?.improvement && (
                <Button variant="outlined" startIcon={<CheckCircleIcon />} onClick={handleApplySuggestions} size="small"
                  sx={{ borderColor: '#22C55E44', color: '#22C55E', fontSize: '0.75rem', '&:hover': { borderColor: '#22C55E', background: 'rgba(34,197,94,0.08)' } }}>
                  Apply All Suggestions
                </Button>
              )}
            </Box>

            <Grid container spacing={4}>
              <Grid item xs={12} lg={7}>
                <Typography variant="body2" sx={{ color: '#64748B', fontWeight: 700, mb: 2, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Process Parameters</Typography>
                <Grid container spacing={3}>
                  {SIM_PARAMS.map(param => (
                    <Grid item xs={12} sm={6} key={param.field}>
                      <SimParamRow param={param} value={simParams[param.field] ?? param.min} suggestedValue={optimizeResult?.suggested_params?.[param.field]} onChange={val => handleParamChange(param.field, val)} />
                    </Grid>
                  ))}
                </Grid>
              </Grid>

              <Grid item xs={12} lg={5}>
                <Typography variant="body2" sx={{ color: '#64748B', fontWeight: 700, mb: 2, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Optimization Results</Typography>
                <Box sx={{ p: 3, borderRadius: 3, background: 'rgba(15,25,41,0.6)', border: '1px solid #1E293B', mb: 3 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-around', mb: 2 }}>
                    <WasteProbGauge label="Current" value={optimizeResult?.original_waste_probability ?? currentData.waste_probability ?? 0} color="#EF4444" />
                    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                      {optimizeResult ? (
                        <Box sx={{ textAlign: 'center' }}>
                          <Typography sx={{ fontSize: '1.5rem', fontWeight: 900, color: optimizeResult.improvement ? '#22C55E' : '#F59E0B' }}>
                            {optimizeResult.improvement ? '\u25bc' : '\u25b2'} {Math.abs(optimizeResult.waste_probability_delta)}%
                          </Typography>
                          <Typography variant="caption" sx={{ color: '#64748B' }}>{optimizeResult.improvement ? 'Reduction' : 'Change'}</Typography>
                        </Box>
                      ) : <Typography sx={{ color: '#334155', fontSize: '1.5rem' }}>\u2192</Typography>}
                    </Box>
                    <WasteProbGauge label="Optimized" value={optimizeResult?.optimized_waste_probability ?? 0} color={optimizeResult?.improvement ? '#22C55E' : '#F59E0B'} />
                  </Box>
                  {optimizeResult && (
                    <Box sx={{ p: 1.5, borderRadius: 2, background: optimizeResult.improvement ? 'rgba(34,197,94,0.08)' : 'rgba(245,158,11,0.08)', border: `1px solid ${optimizeResult.improvement ? 'rgba(34,197,94,0.2)' : 'rgba(245,158,11,0.2)'}` }}>
                      <Typography variant="caption" sx={{ color: optimizeResult.improvement ? '#22C55E' : '#F59E0B', fontWeight: 700, display: 'block', textAlign: 'center' }}>{optimizeResult.summary}</Typography>
                    </Box>
                  )}
                  {!optimizeResult && !optimizing && (
                    <Box sx={{ textAlign: 'center', py: 2 }}>
                      <Typography variant="body2" sx={{ color: '#334155', fontWeight: 600 }}>Click <span style={{ color: '#22C55E' }}>AI Auto-Optimize</span> to find the best parameter adjustments</Typography>
                    </Box>
                  )}
                  {optimizing && (
                    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.5, py: 2 }}>
                      <CircularProgress size={32} sx={{ color: '#22C55E' }} />
                      <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 600 }}>Running SHAP-guided coordinate optimization\u2026</Typography>
                    </Box>
                  )}
                </Box>

                {optimizeResult?.parameter_changes && Object.keys(optimizeResult.parameter_changes).length > 0 && (
                  <Box sx={{ p: 2.5, borderRadius: 3, background: 'rgba(15,25,41,0.6)', border: '1px solid #1E293B' }}>
                    <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', mb: 1.5 }}>Suggested Adjustments</Typography>
                    {Object.entries(optimizeResult.parameter_changes).map(([key, ch]) => (
                      <Box key={key} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 1, borderBottom: '1px solid rgba(30,41,59,0.5)', '&:last-child': { borderBottom: 'none', pb: 0 } }}>
                        <Typography variant="caption" sx={{ color: '#94A3B8', fontWeight: 600, flex: 1, fontSize: '0.72rem' }}>
                          {key.replace(/ZUx - |ZDx - |APVs - Specific |APSs - Specific |SKx - |SKs - |Ms - |Mm - |CPn - |SVo - /g, '')}
                        </Typography>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                          <Typography variant="caption" sx={{ color: '#475569', textDecoration: 'line-through', fontSize: '0.7rem' }}>{ch.original}</Typography>
                          <Typography variant="caption" sx={{ color: '#22C55E', fontWeight: 800 }}>{ch.delta > 0 ? '+' : ''}{ch.delta} \u2192 {ch.suggested}</Typography>
                        </Box>
                      </Box>
                    ))}
                  </Box>
                )}
              </Grid>
            </Grid>
          </Box>
        </Collapse>
      </Box>

      <Typography variant="h3" sx={{ fontWeight: 800, mb: 3, px: 1 }}>Process Telemetry</Typography>
      <Grid container spacing={3}>
        {[
          { key: 'waste_probability',  name: 'Defect Probability (%)', stroke: '#EF4444', fill: '#EF4444', ref: 50,   max: 100 },
          { key: 'melt_temperature',   name: 'Melt Temp (\u00b0C)',    stroke: '#3B82F6', fill: '#3B82F6', ref: 220 },
          { key: 'injection_pressure', name: 'Inj. Pressure (bar)',    stroke: '#8B5CF6', fill: '#8B5CF6', ref: 1200 },
        ].map(({ key, name, stroke, fill, ref, max }) => (
          <Grid item xs={12} md={4} key={key}>
            <Box sx={{ background: 'rgba(15,25,41,0.4)', backdropFilter: 'blur(20px)', border: '1px solid #1E293B', borderRadius: 3, p: 2.5 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="body1" sx={{ fontWeight: 700, color: '#E2E8F0' }}>{name}</Typography>
                <Box className="pulse-dot" sx={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: stroke }} />
              </Box>
              <Box sx={{ height: 180 }}>
                <ResponsiveContainer>
                  <AreaChart data={history}>
                    <defs>
                      <linearGradient id={`fill_${key}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor={fill} stopOpacity={0.3} />
                        <stop offset="95%" stopColor={fill} stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                    <XAxis dataKey="timestamp" stroke="#475569" tick={{ fontSize: 9 }} interval="preserveStartEnd" minTickGap={20} />
                    <YAxis stroke="#475569" tick={{ fontSize: 9 }} domain={[0, max || 'auto']} />
                    <ReTooltip content={<CustomTooltip />} />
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
