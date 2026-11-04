import { useEffect, useState } from 'react';
import { wsService } from '../services/websocket';

export function useWebSocket() {
  const [isConnected, setIsConnected] = useState(false);
  const [liveState, setLiveState] = useState<any>(null);

  useEffect(() => {
    const unsubConnection = wsService.on('connection_change', (data) => {
      setIsConnected(data.status === 'connected');
    });

    const unsubLive = wsService.on('live_state', (payload) => {
      setLiveState(payload);
    });

    wsService.connect();

    return () => {
      unsubConnection();
      unsubLive();
      // We don't disconnect on unmount of a single component if we want a global connection,
      // but if this hook is used in the app root, it's fine.
    };
  }, []);

  return { isConnected, liveState };
}
