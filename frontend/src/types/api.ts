export interface FootfallDataPoint {
  bucket: string;
  entries: number;
  exits: number;
}

export interface OccupancyDataPoint {
  bucket: string;
  max_occupancy: number;
  avg_occupancy: number;
}

export interface HeatmapDataPoint {
  grid_x: number;
  grid_y: number;
  intensity: number;
}

export interface SalesAnalytics {
  timeseries: Array<{
    bucket: string;
    revenue: number;
    items_sold: number;
    transaction_count: number;
  }>;
  totals: {
    total_revenue: number;
    total_items_sold: number;
    total_transactions: number;
  };
  top_products: Array<{
    product_name: string;
    items_sold: number;
    revenue: number;
  }>;
}

export interface ZoneAnalytics {
  zone_name: string;
  zone_type: string;
  event_count: number;
  avg_dwell_time: number | null;
  avg_wait_time: number | null;
}

export interface Zone {
  zone_id: number;
  zone_name: string;
  zone_type: 'entry' | 'exit' | 'dwell' | 'checkout' | 'shelf';
  roi_coordinates: any;
  threshold_value: number | null;
  is_active: number;
}

export interface SystemConfig {
  confidence_threshold: number;
  occupancy_log_interval_seconds: number;
  queue_arrival_window: number;
  queue_service_window: number;
  theft_review_window_seconds: number;
}
