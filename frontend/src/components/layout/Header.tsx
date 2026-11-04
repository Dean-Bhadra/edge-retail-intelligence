import React, { useEffect, useState } from 'react';
import { useWebSocket } from '../../hooks/useWebSocket';
import { api } from '../../services/api';
import { Store, Wifi, Activity, Clock } from 'lucide-react';
import styles from './Header.module.css';

export function Header() {
  const { isConnected } = useWebSocket();
  const [health, setHealth] = useState<any>(null);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    // Keep ticking time live every second
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    // Initial fetch of system health
    api.getHealth()
      .then(setHealth)
      .catch(console.error);
  }, []);

  const timeString = currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const dateString = currentTime.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });

  return (
    <header className={styles.header}>
      <div className={styles.leftSection}>
        <div className={styles.storePill}>
          <img 
            src="/images/retailsense_icon_transparent.png" 
            alt="RetailSense Emblem" 
            className={styles.headerLogoIcon} 
          />
          <span className={styles.storeName}>Store #001 — Flagship</span>
          <span className={styles.liveIndicator}>PROD</span>
        </div>

        <div className={styles.timeWidget}>
          <Clock size={13} className={styles.clockIcon} />
          <span className={styles.timeValue}>{timeString}</span>
          <span className={styles.dateValue}>{dateString}</span>
        </div>
      </div>

      <div className={styles.rightSection}>
        <div className={`${styles.statusPill} ${isConnected ? styles.pillConnected : styles.pillDisconnected}`}>
          <span className={`${styles.statusDot} ${isConnected ? styles.dotConnected : styles.dotDisconnected}`} />
          <span className={styles.statusLabel}>
            {isConnected ? 'TELEMETRY LIVE' : 'RECONNECTING'}
          </span>
          <Wifi size={13} className={styles.wifiIcon} />
        </div>
        
        <div className={styles.edgeBadge}>
          <Activity size={13} className={styles.edgeIcon} />
          <span>EDGE PIPELINE: {health?.camera_ok ? 'ACTIVE' : 'READY'}</span>
        </div>
      </div>
    </header>
  );
}
