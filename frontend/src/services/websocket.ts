type EventHandler = (data: any) => void;

export class WebSocketService {
  private socket: WebSocket | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly url = 'ws://localhost:8000/ws/live';
  private handlers: Map<string, Set<EventHandler>> = new Map();
  private reconnectAttempts = 0;
  private isIntentionalDisconnect = false;

  public on(eventType: string, handler: EventHandler) {
    if (!this.handlers.has(eventType)) {
      this.handlers.set(eventType, new Set());
    }
    this.handlers.get(eventType)?.add(handler);
    return () => this.off(eventType, handler); // return unsubscribe function
  }

  public off(eventType: string, handler: EventHandler) {
    this.handlers.get(eventType)?.delete(handler);
  }

  private notify(eventType: string, data: any) {
    this.handlers.get(eventType)?.forEach(handler => handler(data));
  }

  public connect() {
    if (this.socket?.readyState === WebSocket.OPEN) return;
    this.isIntentionalDisconnect = false;

    try {
      this.socket = new WebSocket(this.url);

      this.socket.onopen = () => {
        this.reconnectAttempts = 0;
        this.notify('connection_change', { status: 'connected' });
        console.log('WebSocket Connected');
      };

      this.socket.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload.type === 'live_state') {
            this.notify('live_state', payload);
          } else if (payload.type === 'alert_updated') {
            this.notify('alert_updated', payload.data);
          } else {
            this.notify(payload.type, payload.data);
          }
        } catch (error) {
          console.error('Failed to parse WebSocket message', error);
        }
      };

      this.socket.onclose = () => {
        this.socket = null;
        this.notify('connection_change', { status: 'disconnected' });
        this.scheduleReconnect();
      };

      this.socket.onerror = (error) => {
        console.error('WebSocket error:', error);
        this.socket?.close();
      };
    } catch (err) {
      this.scheduleReconnect();
    }
  }

  public disconnect() {
    this.isIntentionalDisconnect = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
  }

  private scheduleReconnect() {
    if (this.isIntentionalDisconnect) return;
    
    // Exponential backoff maxing at 10 seconds
    const delay = Math.min(1000 * Math.pow(1.5, this.reconnectAttempts), 10000);
    this.reconnectAttempts++;
    
    console.log(`Reconnecting in ${Math.round(delay / 1000)}s...`);
    
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
    }
    
    this.reconnectTimer = setTimeout(() => {
      this.connect();
    }, delay);
  }
}

export const wsService = new WebSocketService();
