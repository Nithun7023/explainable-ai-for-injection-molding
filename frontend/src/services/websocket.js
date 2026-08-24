import { updateMachineData, setStatus } from '../app/store';

let ws = null;
let reconnectTimer = null;

export const connectWebSocket = (store) => {
  if (ws && ws.readyState === WebSocket.OPEN) return;

  store.dispatch(setStatus('CONNECTING'));
  ws = new WebSocket('ws://localhost:8000/machine-stream');

  ws.onopen = () => {
    store.dispatch(setStatus('RUNNING'));
    console.log('[WS] Connected to machine stream');
  };

  ws.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      store.dispatch(updateMachineData(data));
    } catch (err) {
      console.error('[WS] Parse error:', err);
    }
  };

  ws.onclose = () => {
    store.dispatch(setStatus('RECONNECTING'));
    console.log('[WS] Disconnected. Reconnecting in 3s...');
    if (reconnectTimer) clearTimeout(reconnectTimer);
    reconnectTimer = setTimeout(() => connectWebSocket(store), 3000);
  };

  ws.onerror = () => {
    ws.close();
  };
};

export const disconnectWebSocket = () => {
  if (reconnectTimer) clearTimeout(reconnectTimer);
  if (ws) { ws.close(); ws = null; }
};
