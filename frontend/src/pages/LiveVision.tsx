import React, { useState, useEffect, useRef } from 'react';
import { api } from '../services/api';
import type { VideoMetadata, VisionStartRequest } from '../types/vision';
import { useWebSocket } from '../hooks/useWebSocket';
import { wsService } from '../services/websocket';
import { 
  Upload, 
  Play, 
  Square, 
  RefreshCcw, 
  Camera, 
  MonitorPlay, 
  Settings2, 
  Trash2, 
  Activity, 
  Users, 
  Eye, 
  ArrowRightLeft,
  FileVideo,
  Radio,
  Cpu
} from 'lucide-react';
import styles from './LiveVision.module.css';

export function LiveVision() {
  const [sourceMode, setSourceMode] = useState<'webcam' | 'video' | 'simulator' | 'pi'>('pi');
  const [videos, setVideos] = useState<VideoMetadata[]>([]);
  const [selectedVideo, setSelectedVideo] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [webcamIndex, setWebcamIndex] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  
  // Telemetry and Event states
  const [telemetry, setTelemetry] = useState<any>(null);
  const [liveEvents, setLiveEvents] = useState<any[]>([]);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { liveState: analytics, isConnected } = useWebSocket();

  const fetchVideos = async () => {
    try {
      const v = await api.getVideos();
      setVideos(v);
      if (v.length > 0 && !selectedVideo) {
        setSelectedVideo(v[0].filename);
      }
    } catch (e) {
      console.error('Error fetching videos', e);
    }
  };

  const checkStatus = async () => {
    try {
      const status = await api.getVisionStatus();
      setIsRunning(status.running);
    } catch (e) {
      console.error('Error checking vision status', e);
    }
  };

  useEffect(() => {
    fetchVideos();
    checkStatus();
    const interval = setInterval(checkStatus, 3000);
    return () => clearInterval(interval);
  }, []);

  // Subscribe to websocket events
  useEffect(() => {
    const unsubTelemetry = wsService.on('cv_telemetry', (data) => {
      setTelemetry(data);
    });

    const unsubEvent = wsService.on('event_created', (data) => {
      setLiveEvents(prev => [data, ...prev].slice(0, 50));
    });

    return () => {
      unsubTelemetry();
      unsubEvent();
    };
  }, []);

  const handleStart = async () => {
    try {
      let sourceValue = '0';
      if (sourceMode === 'pi') {
        sourceValue = 'http://192.168.117.205:8080/?action=stream';
      } else if (sourceMode === 'webcam') {
        sourceValue = String(webcamIndex);
      } else if (sourceMode === 'video') {
        sourceValue = selectedVideo || '0';
      }
      
      const req: VisionStartRequest = {
        source: sourceValue,
        fps: 30
      };
      
      if (sourceMode === 'simulator') {
        alert("Simulator is managed via the backend script directly.");
        return;
      }
      
      await api.startVision(req);
      setIsRunning(true);
      setLiveEvents([]); // Clear event feed on start
      setTelemetry(null);
    } catch (e) {
      console.error("Failed to start vision", e);
    }
  };

  const handleStop = async () => {
    try {
      await api.stopVision();
      setIsRunning(false);
    } catch (e) {
      console.error("Failed to stop vision", e);
    }
  };

  const handleResetDemo = async () => {
    if (window.confirm("This will clear all demo events, occupancy, and alerts. Proceed?")) {
      try {
        await api.resetDemo();
        alert("Demo reset successfully!");
      } catch (e) {
        console.error("Failed to reset demo", e);
      }
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setIsUploading(true);
      setUploadError('');
      try {
        await api.uploadVideo(e.target.files[0], 'demo');
        await fetchVideos();
      } catch (err: any) {
        setUploadError(err.message || 'Upload failed');
      } finally {
        setIsUploading(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    }
  };

  const handleDeleteVideo = async (filename: string) => {
    if (window.confirm(`Delete ${filename}?`)) {
      try {
        await api.deleteVideo(filename);
        await fetchVideos();
        if (selectedVideo === filename) setSelectedVideo(null);
      } catch (e) {
        console.error("Failed to delete video", e);
      }
    }
  };

  const formatFileSize = (bytes: number) => {
    if (!bytes) return '0 B';
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(1)} MB`;
  };

  return (
    <div className="page-container page-bg-checkout">
      {/* Hero Showcase Banner */}
      <div className={styles.heroBanner}>
        <div className={styles.heroContent}>
          <div className={styles.hubTag}>
            <span className={styles.hubTagDot} />
            AUTONOMOUS CV CAMERA PIPELINE
          </div>
          <h1>Live Vision & Telemetry Console</h1>
          <p className={styles.subtitle}>
            Real-time multi-target tracking, line-crossing counters, and edge pipeline verification with zero PII latency.
          </p>
          <div className={styles.heroActionsRow}>
            <span className={styles.heroChip}>📹 Target: YOLOv8n @ 30 FPS</span>
            <span className={styles.heroChip}>🛡️ Zero PII Protocol Active</span>
            <button className="btn btn-secondary" onClick={handleResetDemo} style={{ marginLeft: 'auto' }}>
              <RefreshCcw size={14} /> Reset Demo Session
            </button>
          </div>
        </div>
        <div className={styles.heroArtwork}>
          <img src="/images/bg_checkout.jpg" alt="Retail Checkout" className={styles.heroImage} />
          <div className={styles.heroImageOverlay} />
          <div className={styles.heroImageCard}>
            <span className={styles.heroImageBadge}>STREAM HUB</span>
            <span className={styles.heroImageTitle}>Checkout Lanes CAM-03</span>
          </div>
        </div>
      </div>

      <div className={styles.layoutGrid}>
        {/* Left Column: Input Source & Video Library */}
        <div className={styles.sideCol}>
          
          <div className="card">
            <h2 className={styles.cardTitle}>
              <Settings2 size={16} className={styles.cardTitleIcon} />
              Input Source
            </h2>
            <div className={styles.modeSelector}>
              <button 
                className={`${styles.modeBtn} ${sourceMode === 'pi' ? styles.modeBtnActive : ''}`}
                onClick={() => setSourceMode('pi')}
              >
                <Radio size={15} /> Raspberry Pi
              </button>
              <button 
                className={`${styles.modeBtn} ${sourceMode === 'video' ? styles.modeBtnActive : ''}`}
                onClick={() => setSourceMode('video')}
              >
                <MonitorPlay size={15} /> Sample Video
              </button>
              <button 
                className={`${styles.modeBtn} ${sourceMode === 'webcam' ? styles.modeBtnActive : ''}`}
                onClick={() => setSourceMode('webcam')}
              >
                <Camera size={15} /> Live Webcam
              </button>
            </div>
          </div>

          {sourceMode === 'webcam' && (
            <div className="card">
              <h2 className={styles.cardTitle}>Webcam Parameters</h2>
              <div className="form-group">
                <label>Device Index</label>
                <input 
                  type="number" 
                  value={webcamIndex} 
                  onChange={(e) => setWebcamIndex(parseInt(e.target.value) || 0)} 
                  className="input"
                  min="0"
                />
              </div>
            </div>
          )}

          {sourceMode === 'video' && (
            <div className="card">
              <div className={styles.libraryHeader}>
                <h2 className={styles.cardTitle} style={{ marginBottom: 0 }}>Video Library</h2>
                <button 
                  className={`btn btn-secondary ${styles.uploadBtn}`}
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                >
                  <Upload size={13} /> {isUploading ? 'Uploading...' : 'Upload'}
                </button>
                <input 
                  type="file" 
                  accept="video/mp4,video/avi,video/quicktime" 
                  style={{ display: 'none' }} 
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                />
              </div>
              
              {uploadError && <div className={styles.uploadError}>{uploadError}</div>}

              <div className={styles.videoList}>
                {videos.length === 0 ? (
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '1rem' }}>
                    No videos available. Upload an MP4 to test.
                  </div>
                ) : (
                  videos.map(v => (
                    <div 
                      key={v.filename} 
                      className={`${styles.videoItem} ${selectedVideo === v.filename ? styles.videoItemSelected : ''}`}
                      onClick={() => setSelectedVideo(v.filename)}
                    >
                      <div className={styles.videoInfo}>
                        <FileVideo size={16} className={styles.videoFileIcon} />
                        <div>
                          <div className={styles.videoName}>{v.filename}</div>
                          <div className={styles.videoSize}>{formatFileSize(v.size)}</div>
                        </div>
                      </div>
                      <button 
                        className={styles.deleteBtn}
                        onClick={(e) => { e.stopPropagation(); handleDeleteVideo(v.filename); }}
                        title="Delete video"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Center Column: Viewfinder & Live Event Feed */}
        <div className={styles.centerCol}>
          <div className={styles.viewfinderCard}>
            <div className={styles.viewfinderToolbar}>
              <div className={styles.sourceBadge}>
                <span className={`status-dot ${isRunning ? 'status-active' : 'status-inactive'}`} />
                <span>
                  {sourceMode === 'pi' ? 'Source: Raspberry Pi' : sourceMode === 'webcam' ? 'Source: Live Webcam' : `Source: ${selectedVideo || 'None'}`}
                </span>
              </div>
              <div>
                {!isRunning ? (
                  <button 
                    className="btn btn-primary" 
                    onClick={handleStart} 
                    disabled={sourceMode === 'video' && !selectedVideo && sourceMode !== 'pi'}
                  >
                    <Play size={15} /> Start AI Analysis
                  </button>
                ) : (
                  <button className="btn btn-danger" onClick={handleStop}>
                    <Square size={15} /> Stop Pipeline
                  </button>
                )}
              </div>
            </div>

            {/* Viewfinder HUD Container */}
            <div className={styles.screenContainer}>
              {/* Corner HUD Brackets */}
              <div className={styles.hudCornerTL} />
              <div className={styles.hudCornerTR} />
              <div className={styles.hudCornerBL} />
              <div className={styles.hudCornerBR} />

              {/* Viewfinder Top Bar Overlay */}
              <div className={styles.hudTopBar}>
                <div className={`${styles.hudChip} ${isRunning ? styles.hudChipActive : ''}`}>
                  <Radio size={11} />
                  <span>{isRunning ? 'STREAM: 8001/stream' : 'STANDBY'}</span>
                </div>
                <div className={styles.hudChip}>
                  <Cpu size={11} />
                  <span>YOLOv8n • 320x320</span>
                </div>
              </div>

              {/* Viewfinder Bottom Bar Overlay */}
              {isRunning && (
                <div className={styles.hudBottomBar}>
                  <div className={styles.hudChip}>
                    <span>TRACKS: {telemetry?.tracked_count || 0}</span>
                  </div>
                  <div className={styles.hudChip}>
                    <span>FPS: {telemetry?.fps?.toFixed(1) || '30.0'}</span>
                  </div>
                </div>
              )}

              {/* Video Screen */}
              {isRunning ? (
                <img 
                  src="http://127.0.0.1:8001/stream" 
                  alt="Edge CV Stream" 
                  className={styles.streamImage}
                  onError={(e) => {
                    setTimeout(() => {
                      (e.target as HTMLImageElement).src = `http://127.0.0.1:8001/stream?t=${Date.now()}`;
                    }, 2000);
                  }}
                />
              ) : (
                <div className={styles.stoppedState}>
                  <div className={styles.standbyRadar}>
                    <MonitorPlay size={28} />
                  </div>
                  <div>
                    <div className={styles.standbyTitle}>Edge Pipeline Ready</div>
                    <div className={styles.standbySub}>
                      Select video or camera, then click "Start AI Analysis" to begin inference
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Real-time Event Feed */}
          <div className="card">
            <h2 className={styles.cardTitle}>
              <Activity size={16} className={styles.cardTitleIcon} />
              Live Edge Event Stream
            </h2>
            <div className={styles.eventLogContainer}>
              {liveEvents.length === 0 ? (
                <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '1.5rem' }}>
                  No live events recorded yet. Awaiting camera activity...
                </div>
              ) : (
                liveEvents.map((evt, idx) => {
                  const isCrossing = evt.event_type === 'entry' || evt.event_type === 'exit';
                  const isDwell = evt.event_type === 'dwell';

                  return (
                    <div key={idx} className={styles.eventLogRow}>
                      <div className={styles.eventLeft}>
                        <div 
                          className={styles.eventIconBadge}
                          style={{
                            background: isCrossing ? 'rgba(99, 102, 241, 0.15)' : isDwell ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                            color: isCrossing ? '#818cf8' : isDwell ? 'var(--status-healthy)' : 'var(--status-warning)'
                          }}
                        >
                          {isCrossing ? <ArrowRightLeft size={14} /> : isDwell ? <Activity size={14} /> : <Eye size={14} />}
                        </div>
                        <div>
                          <div className={styles.eventTitle}>
                            {evt.event_type} event detected
                          </div>
                          <div className={styles.eventMeta}>
                            {evt.metadata?.duration_seconds ? `Dwell: ${evt.metadata.duration_seconds.toFixed(1)}s` : ''} 
                            {evt.metadata?.track_id ? <span className={styles.trackChip}>Track #{evt.metadata.track_id}</span> : ''}
                          </div>
                        </div>
                      </div>
                      <span className={styles.eventTime}>
                        {new Date(evt.timestamp || Date.now()).toLocaleTimeString()}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Live Metrics & Hub Status */}
        <div className={styles.sideCol}>
          <div className="card">
            <h2 className={styles.cardTitle}>
              <Activity size={16} className={styles.cardTitleIcon} />
              CV Engine Telemetry
            </h2>
            <div className={styles.telemetryRows}>
              <div className={styles.telemetryRow}>
                <span className={styles.telemetryLabel}>Processing Rate</span>
                <span className={styles.fpsValue}>{telemetry?.fps?.toFixed(1) || '0.0'} FPS</span>
              </div>
              <div className={styles.telemetryRow}>
                <span className={styles.telemetryLabel}>People Detected</span>
                <span className={styles.telemetryValue}>{telemetry?.people_detected || 0}</span>
              </div>
              <div className={styles.telemetryRow}>
                <span className={styles.telemetryLabel}>Tracked Targets</span>
                <span className={styles.telemetryValue}>{telemetry?.tracked_count || 0}</span>
              </div>
              <div className={styles.telemetryRow}>
                <span className={styles.telemetryLabel}>Events Dispatched</span>
                <span className={styles.telemetryValue}>{telemetry?.events_generated || 0}</span>
              </div>
              <div className={styles.telemetryDivider} />
              <div className={styles.telemetryRow}>
                <span className={styles.telemetryLabel}>Execution State</span>
                <span style={{ 
                  color: isRunning ? 'var(--status-healthy)' : 'var(--text-muted)', 
                  fontWeight: 700, 
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.75rem' 
                }}>
                  {isRunning ? telemetry?.processing_state || 'ACTIVE' : 'IDLE'}
                </span>
              </div>
            </div>
          </div>

          <div className="card">
            <h2 className={styles.cardTitle}>
              <Users size={16} className={styles.cardTitleIcon} />
              Store Telemetry Hub
            </h2>
            <div className={styles.telemetryRows}>
              <div className={styles.telemetryRow}>
                <span className={styles.telemetryLabel}>Live Occupancy</span>
                <span className={styles.telemetryValue}>{analytics?.occupancy || 0}</span>
              </div>
              <div className={styles.telemetryRow}>
                <span className={styles.telemetryLabel}>Checkout Queue</span>
                <span className={styles.telemetryValue}>{analytics?.queue?.queue_length || 0}</span>
              </div>
              <div className={styles.telemetryRow}>
                <span className={styles.telemetryLabel}>Daily Entries</span>
                <span className={styles.telemetryValue}>{analytics?.entries || 0}</span>
              </div>
              <div className={styles.telemetryDivider} />
              <div className={styles.telemetryRow}>
                <span className={styles.telemetryLabel}>WebSocket Link</span>
                <span style={{ 
                  color: isConnected ? 'var(--status-healthy)' : 'var(--status-critical)', 
                  fontWeight: 700, 
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.75rem' 
                }}>
                  {isConnected ? 'STREAMING' : 'OFFLINE'}
                </span>
              </div>
            </div>
          </div>
          
        </div>
      </div>
    </div>
  );
}
