import type { SystemConfig, FootfallDataPoint, OccupancyDataPoint, ZoneAnalytics, SalesAnalytics } from '../types/api';
import type { VideoMetadata, VisionStartRequest, VisionStatus } from '../types/vision';

export const API_BASE_URL = 'http://localhost:8000/api';

async function fetchApi<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`API Error ${response.status}: ${error}`);
  }

  return response.json();
}

export const api = {
  // System
  getHealth: () => fetchApi<any>('/health'),
  getRuntime: () => fetchApi<any>('/runtime'),

  // Events & Alerts
  getEvents: () => fetchApi<any[]>('/events'),
  getAlerts: () => fetchApi<any[]>('/alerts'),
  getActiveAlerts: () => fetchApi<any[]>('/alerts/active'),
  acknowledgeAlert: (alertId: number) => fetchApi<any>(`/alerts/${alertId}/acknowledge`, { method: 'PATCH' }),
  resolveAlert: (alertId: number) => fetchApi<any>(`/alerts/${alertId}/resolve`, { method: 'PATCH' }),

  // Inventory
  getInventory: () => fetchApi<any[]>('/inventory'),
  getLowStock: () => fetchApi<any[]>('/inventory/low-stock'),
  getInventoryItem: (id: number) => fetchApi<any>(`/inventory/${id}`),
  updateInventory: (id: number, data: any) => fetchApi<any>(`/inventory/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  }),
  adjustInventory: (id: number, data: any) => fetchApi<any>(`/inventory/${id}/adjust`, {
    method: 'POST',
    body: JSON.stringify(data),
  }),

  // Products
  getProducts: () => fetchApi<any[]>('/products'),
  createProduct: (data: any) => fetchApi<any>('/products', { method: 'POST', body: JSON.stringify(data) }),
  updateProduct: (id: number, data: any) => fetchApi<any>(`/products/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteProduct: (id: number) => fetchApi<any>(`/products/${id}`, { method: 'DELETE' }),

  // Predictions
  getStockDepletion: (productId: number) => fetchApi<any>(`/predictive/stock-depletion/${productId}`),

  // Zones
  getZones: () => fetchApi<import('../types/api').Zone[]>('/zones'),
  getZone: (id: number) => fetchApi<import('../types/api').Zone>(`/zones/${id}`),
  createZone: (data: any) => fetchApi<import('../types/api').Zone>('/zones', { method: 'POST', body: JSON.stringify(data) }),
  updateZone: (id: number, data: any) => fetchApi<import('../types/api').Zone>(`/zones/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),

  // System Config
  getConfig: () => fetchApi<SystemConfig>('/system/config'),
  updateConfig: (data: Partial<SystemConfig>) => fetchApi<SystemConfig>('/system/config', { method: 'PATCH', body: JSON.stringify(data) }),

  // Analytics
  getFootfallAnalytics: (start?: string, end?: string, interval: string = 'hour') => {
    const params = new URLSearchParams({ interval });
    if (start) params.append('start', start);
    if (end) params.append('end', end);
    return fetchApi<{ data: import('../types/api').FootfallDataPoint[] }>(`/analytics/footfall?${params.toString()}`);
  },
  getOccupancyAnalytics: (start?: string, end?: string, interval: string = 'hour') => {
    const params = new URLSearchParams({ interval });
    if (start) params.append('start', start);
    if (end) params.append('end', end);
    return fetchApi<{ data: import('../types/api').OccupancyDataPoint[] }>(`/analytics/occupancy?${params.toString()}`);
  },
  getHeatmapAnalytics: (start?: string, end?: string) => {
    const params = new URLSearchParams();
    if (start) params.append('start', start);
    if (end) params.append('end', end);
    return fetchApi<{ data: import('../types/api').HeatmapDataPoint[] }>(`/analytics/heatmap?${params.toString()}`);
  },
  getSalesAnalytics: (start?: string, end?: string, interval: string = 'day') => {
    const params = new URLSearchParams({ interval });
    if (start) params.append('start', start);
    if (end) params.append('end', end);
    return fetchApi<import('../types/api').SalesAnalytics>(`/analytics/sales?${params.toString()}`);
  },
  getZoneAnalytics: (start?: string, end?: string) => {
    const params = new URLSearchParams();
    if (start) params.append('start', start);
    if (end) params.append('end', end);
    return fetchApi<{ data: import('../types/api').ZoneAnalytics[] }>(`/analytics/zones?${params.toString()}`);
  },
  // Vision / Testing APIs
  async getVideos(): Promise<VideoMetadata[]> {
    return fetchApi<VideoMetadata[]>('/vision/videos');
  },
  
  async uploadVideo(file: File, category: string = 'general'): Promise<any> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('category', category);
    
    const response = await fetch(`${API_BASE_URL}/vision/videos`, {
      method: 'POST',
      body: formData,
    });
    if (!response.ok) throw new Error('Failed to upload video');
    return response.json();
  },
  
  async deleteVideo(filename: string): Promise<any> {
    return fetchApi(`/vision/videos/${encodeURIComponent(filename)}`, { method: 'DELETE' });
  },
  
  async startVision(req: VisionStartRequest): Promise<any> {
    return fetchApi('/vision/start', {
      method: 'POST',
      body: JSON.stringify(req)
    });
  },
  
  async stopVision(): Promise<any> {
    return fetchApi('/vision/stop', { method: 'POST' });
  },
  
  async getVisionStatus(): Promise<VisionStatus> {
    return fetchApi<VisionStatus>('/vision/status');
  },
  
  async resetDemo(): Promise<any> {
    return fetchApi('/vision/reset', { method: 'POST' });
  },

  // Mock POS
  getPOSProducts: () => fetchApi<any[]>('/mock-pos/products'),
  processPOSCheckout: (items: Array<{product_id: number; quantity: number}>, payment_method: string = 'cash') =>
    fetchApi<any>('/mock-pos/checkout', {
      method: 'POST',
      body: JSON.stringify({ items, payment_method }),
    }),
  getPOSTransactions: (limit: number = 20) => fetchApi<any[]>(`/mock-pos/transactions?limit=${limit}`),
};
