import { configureStore, createSlice } from '@reduxjs/toolkit';

const EMPTY_EXPLANATION = { top_features: [], recommendations: [], corrective_actions: [] };

const machineSlice = createSlice({
  name: 'machine',
  initialState: {
    status: 'CONNECTING',
    currentData: {
      machine_id: 'ENGEL-001',
      part_id: '—',
      melt_temperature: 0,
      mold_temperature: 0,
      cycle_time: 0,
      injection_pressure: 0,
      plasticizing_time: 0,
      shot_volume: 0,
      closing_force: 0,
      back_pressure: 0,
      screw_position: 0,
      torque_peak: 0,
      quality: 'UNKNOWN',
      risk: 'LOW',
      confidence: 0,
      waste_probability: 0,
      probabilities: { Waste: 0, Acceptable: 0, Target: 0, Inefficient: 0 },
      explanation: EMPTY_EXPLANATION,
    },
    history: [],
    alerts: [],
    partCount: 0,
    wasteCount: 0,
    goodCount: 0,
  },
  reducers: {
    updateMachineData: (state, action) => {
      const payload = action.payload;
      state.currentData = payload;
      state.status = 'RUNNING';
      state.partCount += 1;
      if (payload.quality === 'Waste') state.wasteCount += 1;
      else state.goodCount += 1;

      state.history.push({
        melt_temperature: payload.melt_temperature,
        mold_temperature: payload.mold_temperature,
        cycle_time: payload.cycle_time,
        injection_pressure: payload.injection_pressure,
        waste_probability: payload.waste_probability,
        quality: payload.quality,
        timestamp: new Date().toLocaleTimeString('en-US', { hour12: false }),
      });
      if (state.history.length > 60) state.history.shift();
    },
    setStatus: (state, action) => {
      state.status = action.payload;
    },
    setAlerts: (state, action) => {
      state.alerts = action.payload;
    },
    resetCounters: (state) => {
      state.partCount = 0;
      state.wasteCount = 0;
      state.goodCount = 0;
    },
  },
});

export const { updateMachineData, setStatus, setAlerts, resetCounters } = machineSlice.actions;

export const store = configureStore({
  reducer: { machine: machineSlice.reducer },
});
