// src/hooks/useGateSocket.js
// Custom hook untuk koneksi WebSocket ke gate_server.py dengan auto-reconnect

import { useEffect, useRef, useCallback, useState } from 'react';

const GATE_SERVER_WS  = 'ws://localhost:8765/ws';
const GATE_SERVER_URL = 'http://localhost:8765';

export function useGateSocket({ onMessage } = {}) {
  const wsRef          = useRef(null);
  const reconnectTimer = useRef(null);
  const [connected, setConnected]       = useState(false);
  const [serverOnline, setServerOnline] = useState(false);

  const connect = useCallback(() => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) return;

    const ws = new WebSocket(GATE_SERVER_WS);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      setServerOnline(true);
      clearTimeout(reconnectTimer.current);
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        onMessage && onMessage(data);
      } catch (e) {
        console.error('[WS] Parse error:', e);
      }
    };

    ws.onclose = () => {
      setConnected(false);
      // Auto-reconnect setelah 3 detik
      reconnectTimer.current = setTimeout(connect, 3000);
    };

    ws.onerror = () => {
      setServerOnline(false);
      ws.close();
    };
  }, [onMessage]);

  useEffect(() => {
    connect();
    return () => {
      clearTimeout(reconnectTimer.current);
      if (wsRef.current) wsRef.current.close();
    };
  }, [connect]);

  return {
    connected,
    serverOnline,
    streamMasukUrl:  `${GATE_SERVER_URL}/stream/masuk`,
    streamKeluarUrl: `${GATE_SERVER_URL}/stream/keluar`,
    statusUrl:       `${GATE_SERVER_URL}/status`,
  };
}
