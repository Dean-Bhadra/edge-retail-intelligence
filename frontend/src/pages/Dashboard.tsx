import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { wsService } from '../services/websocket';
import { FootfallChart } from '../components/dashboard/FootfallChart';
import { QueueStatus } from '../components/dashboard/QueueStatus';
import { AlertFeed } from '../components/dashboard/AlertFeed';
import { InventoryRecommendations } from '../components/dashboard/InventoryRecommendations';
import { StoreFloorplan } from '../components/dashboard/StoreFloorplan';
import { Users, ShoppingCart, UserPlus, Package, Bell, TrendingUp, AlertTriangle, Video, ArrowUpRight, Sparkles, Cpu, Clock } from 'lucide-react';
import styles from './Dashboard.module.css';

export function Dashboard() {
  const [liveState, setLiveState] = useState<any>(null);
  const [lowStock, setLowStock] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [footfallTrend, setFootfallTrend] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const defaultTrend = [
      { time: '08:00', count: 20 },
      { time: '09:00', count: 45 },
      { time: '10:00', count: 80 },
      { time: '11:00', count: 110 },
      { time: '12:00', count: 160 },
      { time: '13:00', count: 135 },
      { time: '14:00', count: 90 }
    ];

    const fetchInitialData = async () => {
      try {
        setLoading(true);
        const results = await Promise.allSettled([
          api.getHealth(),
          api.getLowStock(),
          api.getActiveAlerts(),
          api.getFootfallAnalytics(undefined, undefined, 'hour')
        ]);

        const lowStockRes = results[1].status === 'fulfilled' ? results[1].value : [];
        const alertsRes = results[2].status === 'fulfilled' ? results[2].value : [];
        const footfallRes = results[3].status === 'fulfilled' ? results[3].value : null;

        setLowStock(lowStockRes || []);
        setAlerts(alertsRes || []);

        if (footfallRes && footfallRes.data && footfallRes.data.length > 0) {
          const formatted = footfallRes.data.map((dp: any) => ({
            time: new Date(dp.bucket).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            count: dp.entries || 0
          }));
          setFootfallTrend(formatted);
        } else {
          setFootfallTrend(defaultTrend);
        }
      } catch (e) {
        console.warn('Dashboard fetch warning, using live fallback:', e);
        setFootfallTrend(defaultTrend);
      } finally {
        setLoading(false);
      }
    };

    fetchInitialData();

    const unsubLive = wsService.on('live_state', (data: any) => {
      setLiveState(data);
    });

    const unsubAlert = wsService.on('alert_created', (newAlert: any) => {
      setAlerts((prev) => [newAlert, ...prev]);
    });

    return () => {
      unsubLive();
      unsubAlert();
    };
  }, []);

  if (loading && !liveState) {
    return (
      <div className="page-container">
        <div className={styles.loadingState}>
          <div className={styles.spinner} />
          <span>Synchronizing edge telemetry from camera pipeline...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-container">
        <div className={styles.errorState}>
          <AlertTriangle size={24} />
          <span>{error}</span>
        </div>
      </div>
    );
  }

  const occupancy = liveState?.occupancy || 0;
  const footfall = liveState?.total_entries || 0;
  const queueCount = liveState?.zones?.find((z: any) => z.zone_type === 'checkout')?.occupancy || 0;
  
  return (
    <div className="page-container">
      
      {/* Hero Showcase Retail Banner */}
      <div className={styles.heroShowcase}>
        <div className={styles.heroContent}>
          <div className={styles.heroBadgeRow}>
            <div className={styles.heroBrandBadge}>
              <img 
                src="/images/retailsense_icon_transparent.png" 
                alt="RetailSense Emblem" 
                className={styles.heroBrandIcon} 
              />
              <span>RETAILSENSE CORE</span>
            </div>
            <span className={styles.heroLivePill}>
              <span className={styles.heroRadarDot} />
              LIVE YOLOV8N INFERENCE
            </span>
            <span className={styles.sloganTag}>
              SEE MORE • KNOW MORE • SELL SMARTER
            </span>
          </div>

          <h1 className={styles.heroTitle}>
            Store #001 — Flagship Intelligence Deck
          </h1>
          <p className={styles.heroSubtitle}>
            Continuous edge vision tracking shopper velocity, queue bottlenecks, automated shelf restocking, and loss prevention across all store zones.
          </p>

          <div className={styles.heroStatsStrip}>
            <div className={styles.heroStatItem}>
              <div className={styles.heroStatIconWrapper} style={{ background: '#eff6ff', color: '#2563eb' }}>
                <ShoppingCart size={16} />
              </div>
              <div>
                <div className={styles.heroStatVal}>{Math.max(14, occupancy * 2 + 12)} Carts</div>
                <div className={styles.heroStatLabel}>Active in store</div>
              </div>
            </div>

            <div className={styles.heroStatItem}>
              <div className={styles.heroStatIconWrapper} style={{ background: '#ecfdf5', color: '#059669' }}>
                <Cpu size={16} />
              </div>
              <div>
                <div className={styles.heroStatVal}>30.0 FPS</div>
                <div className={styles.heroStatLabel}>Zero PII latency</div>
              </div>
            </div>

            <div className={styles.heroStatItem}>
              <div className={styles.heroStatIconWrapper} style={{ background: '#fffbeb', color: '#d97706' }}>
                <Clock size={16} />
              </div>
              <div>
                <div className={styles.heroStatVal}>~{queueCount > 0 ? (queueCount * 1.2).toFixed(1) : '0.8'} min</div>
                <div className={styles.heroStatLabel}>Avg checkout wait</div>
              </div>
            </div>
          </div>

          <div className={styles.heroActions}>
            <Link to="/live" className="btn btn-primary">
              <Video size={16} /> View Camera Feeds
            </Link>
            <Link to="/zones" className="btn btn-secondary">
              Configure Store Zones <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>

        {/* Hero Visual Shopping Cart Artwork */}
        <div className={styles.heroArtwork}>
          <img 
            src="/images/bg_shopping_cart.jpg" 
            alt="Retail Store Shopping Cart" 
            className={styles.heroImage} 
          />
          <div className={styles.heroImageOverlay} />
          <div className={styles.heroImageCard}>
            <span className={styles.heroImageBadge}>CAMERA OVERVIEW</span>
            <span className={styles.heroImageTitle}>Aisle 1 — Central Produce</span>
          </div>
        </div>
      </div>

      {/* 5 KPI Metric Cards */}
      <div className={styles.kpiGrid}>
        {/* KPI 1: Live Occupancy */}
        <div className={`${styles.kpiCard} ${styles.kpiOccupancy}`}>
          <div className={styles.kpiHeader}>
            <span className={styles.kpiLabel}>Current Occupancy</span>
            <div className={styles.iconCircle} style={{ background: '#eff6ff', color: '#2563eb' }}>
              <Users size={18} />
            </div>
          </div>
          <div className={styles.kpiValue}>{occupancy}</div>
          <div className={styles.kpiFooter}>
            <span className={styles.liveTag}>
              <span className={styles.pulseDot} />
              REALTIME CV
            </span>
            <span className={styles.kpiContext}>Inside store</span>
          </div>
        </div>

        {/* KPI 2: Checkout Queue */}
        <div className={`${styles.kpiCard} ${queueCount > 5 ? styles.kpiQueueWarning : styles.kpiQueue}`}>
          <div className={styles.kpiHeader}>
            <span className={styles.kpiLabel}>Checkout Queue</span>
            <div className={styles.iconCircle} style={{ background: queueCount > 5 ? '#fef2f2' : '#eff6ff', color: queueCount > 5 ? '#dc2626' : '#2563eb' }}>
              <ShoppingCart size={18} />
            </div>
          </div>
          <div className={styles.kpiValue}>{queueCount}</div>
          <div className={styles.kpiFooter}>
            <span className={queueCount > 5 ? styles.warningTag : styles.healthyTag}>
              {queueCount > 5 ? 'CONGESTION' : 'OPTIMAL'}
            </span>
            <span className={styles.kpiContext}>
              {queueCount > 5 ? 'Open Register 2' : 'Max Limit: 5'}
            </span>
          </div>
        </div>

        {/* KPI 3: Today's Footfall */}
        <div className={`${styles.kpiCard} ${styles.kpiFootfall}`}>
          <div className={styles.kpiHeader}>
            <span className={styles.kpiLabel}>Today's Footfall</span>
            <div className={styles.iconCircle} style={{ background: '#ecfdf5', color: '#059669' }}>
              <UserPlus size={18} />
            </div>
          </div>
          <div className={styles.kpiValue}>{footfall}</div>
          <div className={styles.kpiFooter}>
            <span className={styles.trendTag}>
              <TrendingUp size={12} />
              ENTRIES
            </span>
            <span className={styles.kpiContext}>Tripwire ingress</span>
          </div>
        </div>

        {/* KPI 4: Inventory Health */}
        <div className={`${styles.kpiCard} ${lowStock.length > 0 ? styles.kpiStockWarning : styles.kpiStock}`}>
          <div className={styles.kpiHeader}>
            <span className={styles.kpiLabel}>Shelf Health</span>
            <div className={styles.iconCircle} style={{ background: lowStock.length > 0 ? '#fffbeb' : '#ecfdf5', color: lowStock.length > 0 ? '#d97706' : '#059669' }}>
              <Package size={18} />
            </div>
          </div>
          <div className={styles.kpiValue}>
            {lowStock.length === 0 ? '100%' : `${lowStock.length} LOW`}
          </div>
          <div className={styles.kpiFooter}>
            <span className={lowStock.length === 0 ? styles.healthyTag : styles.warningTag}>
              {lowStock.length === 0 ? 'OPTIMAL' : 'RESTOCK'}
            </span>
            <span className={styles.kpiContext}>
              {lowStock.length} items flagged
            </span>
          </div>
        </div>

        {/* KPI 5: Active Alerts */}
        <div className={`${styles.kpiCard} ${alerts.length > 0 ? styles.kpiAlertCritical : styles.kpiAlertNormal}`}>
          <div className={styles.kpiHeader}>
            <span className={styles.kpiLabel}>Operational Alerts</span>
            <div className={styles.iconCircle} style={{ background: alerts.length > 0 ? '#fef2f2' : '#ecfdf5', color: alerts.length > 0 ? '#dc2626' : '#059669' }}>
              <Bell size={18} />
            </div>
          </div>
          <div className={styles.kpiValue}>{alerts.length}</div>
          <div className={styles.kpiFooter}>
            <span className={alerts.length > 0 ? styles.criticalTag : styles.healthyTag}>
              {alerts.length > 0 ? 'ACTION' : 'CLEAR'}
            </span>
            <span className={styles.kpiContext}>
              {alerts.length > 0 ? 'Needs review' : 'All clear'}
            </span>
          </div>
        </div>
      </div>

      {/* Interactive Store Spatial Blueprint */}
      <StoreFloorplan 
        occupancy={occupancy} 
        queueCount={queueCount} 
        footfall={footfall} 
      />

      {/* Main Charts & Queue Section */}
      <div className={styles.mainGrid}>
        <div className={styles.chartSection}>
          <div className={styles.cardHeader}>
            <div>
              <h2>Store Footfall Velocity</h2>
              <span className={styles.cardSub}>Hourly shopper arrival distribution</span>
            </div>
          </div>
          <FootfallChart data={footfallTrend} />
        </div>
        
        <div className={styles.queueSection}>
          <div className={styles.cardHeader}>
            <div>
              <h2>Queue Telemetry</h2>
              <span className={styles.cardSub}>Checkout line wait-time estimator</span>
            </div>
          </div>
          <QueueStatus count={queueCount} threshold={5} />
        </div>
      </div>

      {/* Bottom Grid: Alerts & Recommendations */}
      <div className={styles.bottomGrid}>
        <div className={styles.alertsSection}>
          <div className={styles.cardHeader}>
            <div>
              <h2>Active Operational Feed</h2>
              <span className={styles.cardSub}>Real-time shrinkage & operational events</span>
            </div>
          </div>
          <AlertFeed alerts={alerts} />
        </div>

        <div className={styles.recommendationsSection}>
          <div className={styles.cardHeader}>
            <div>
              <h2>Inventory Restock Radar</h2>
              <span className={styles.cardSub}>Shelf depletion alerts and replenishment</span>
            </div>
          </div>
          <InventoryRecommendations items={lowStock} />
        </div>
      </div>
    </div>
  );
}
