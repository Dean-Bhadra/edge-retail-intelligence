export interface VideoMetadata {
  filename: string;
  size: number;
  category: string;
  created_at: string;
}

export interface VisionStartRequest {
  source: string;
  category?: string;
  fps?: number;
}

export interface VisionStatus {
  running: boolean;
}
