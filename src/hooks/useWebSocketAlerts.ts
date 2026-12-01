import { useEffect, useState, useRef, useCallback } from 'react';

export interface GovtAlert {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  unread?: boolean;
}

export interface UseWebSocketReturn {
  status: 'connecting' | 'connected' | 'disconnected' | 'error';
  alerts: GovtAlert[];
  latestAlert: GovtAlert | null;
  clearAlerts: () => void;
  sendSubscription: (state?: string) => void;
  reconnect: () => void;
}

const formatToIst = (timestamp?: string): string => {
  if (timestamp) {
    return timestamp.includes('IST') ? timestamp : `${timestamp} IST`;
  }
  return (
    new Date().toLocaleTimeString('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }) + ' IST'
  );
};

export function useWebSocketAlerts(initialStateFilter: string = 'All India'): UseWebSocketReturn {
  const [status, setStatus] = useState<'connecting' | 'connected' | 'disconnected' | 'error'>('connecting');
  const [alerts, setAlerts] = useState<GovtAlert[]>([]);
  const [latestAlert, setLatestAlert] = useState<GovtAlert | null>(null);
  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pollingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const retryCountRef = useRef<number>(0);
  const hasOpenedRef = useRef<boolean>(false);
  const usingPollingFallbackRef = useRef<boolean>(false);
  const pollIndexRef = useRef<number>(0);
  const stateFilterRef = useRef<string>(initialStateFilter);
  const MAX_RETRIES = 2;

  const pushAlert = useCallback((data: { title?: string; message?: string; timestamp?: string }) => {
    const newAlert: GovtAlert = {
      id: `alert_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      title: data.title || 'Live Govt Alert',
      message: data.message || 'New updates available on portal',
      timestamp: formatToIst(data.timestamp),
      unread: true
    };
    setLatestAlert(newAlert);
    setAlerts((prev) => [newAlert, ...prev].slice(0, 10));
  }, []);

  const fetchHttpAlerts = useCallback(async (state?: string) => {
    try {
      const targetState = state || stateFilterRef.current || 'All India';
      const idx = pollIndexRef.current++;
      const res = await fetch(`/api/alerts?state=${encodeURIComponent(targetState)}&index=${idx}`);
      if (!res.ok) return false;
      const data = await res.json();
      if (data?.success && Array.isArray(data.alerts) && data.alerts.length > 0) {
        setStatus('connected');
        pushAlert(data.alerts[0]);
        return true;
      }
    } catch {
      // Ignore transient polling failures
    }
    return false;
  }, [pushAlert]);

  const startPollingFallback = useCallback(() => {
    if (usingPollingFallbackRef.current) return;
    usingPollingFallbackRef.current = true;
    void fetchHttpAlerts(stateFilterRef.current);
    pollingIntervalRef.current = setInterval(() => {
      void fetchHttpAlerts(stateFilterRef.current);
    }, 15000);
  }, [fetchHttpAlerts]);

  const connect = useCallback(() => {
    try {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
      usingPollingFallbackRef.current = false;

      if (socketRef.current) {
        socketRef.current.close();
      }

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const host = window.location.host;
      const wsUrl = `${protocol}//${host}/api/ws`;

      setStatus('connecting');
      const ws = new WebSocket(wsUrl);
      socketRef.current = ws;

      ws.onopen = () => {
        hasOpenedRef.current = true;
        setStatus('connected');
        retryCountRef.current = 0;
        // Subscribe to state alerts
        ws.send(JSON.stringify({
          type: 'SUBSCRIBE_ALERTS',
          state: stateFilterRef.current
        }));
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'GOVT_ALERT') {
            pushAlert(data);
          }
        } catch (e) {
          console.error('WebSocket parse error:', e);
        }
      };

      ws.onerror = () => {
        if (!hasOpenedRef.current) {
          // Serverless deployments (e.g. Vercel) do not support WebSocket upgrades
          startPollingFallback();
        } else {
          setStatus('error');
        }
      };

      ws.onclose = () => {
        if (usingPollingFallbackRef.current) return;
        if (!hasOpenedRef.current) {
          startPollingFallback();
          return;
        }
        setStatus('disconnected');
        // Auto-reconnect with backoff up to MAX_RETRIES
        if (retryCountRef.current < MAX_RETRIES) {
          retryCountRef.current += 1;
          const delay = Math.min(5000 * retryCountRef.current, 15000);
          reconnectTimeoutRef.current = setTimeout(() => {
            connect();
          }, delay);
        } else {
          startPollingFallback();
        }
      };
    } catch (err) {
      console.warn('WebSocket connection unavailable, using HTTP alert stream:', err);
      startPollingFallback();
    }
  }, [pushAlert, startPollingFallback]);

  useEffect(() => {
    stateFilterRef.current = initialStateFilter;
  }, [initialStateFilter]);

  useEffect(() => {
    connect();

    return () => {
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      if (pollingIntervalRef.current) clearInterval(pollingIntervalRef.current);
      if (socketRef.current) {
        socketRef.current.close();
      }
    };
  }, [connect]);

  const sendSubscription = useCallback((state?: string) => {
    const nextState = state || 'All India';
    stateFilterRef.current = nextState;
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({
        type: 'SUBSCRIBE_ALERTS',
        state: nextState
      }));
    } else if (usingPollingFallbackRef.current) {
      void fetchHttpAlerts(nextState);
    }
  }, [fetchHttpAlerts]);

  const clearAlerts = useCallback(() => {
    setAlerts([]);
    setLatestAlert(null);
  }, []);

  return {
    status,
    alerts,
    latestAlert,
    clearAlerts,
    sendSubscription,
    reconnect: connect
  };
}
