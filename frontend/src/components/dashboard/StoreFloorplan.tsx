import React, { useState } from 'react';
import { Layers, Users, ShoppingCart, ArrowRight, ShieldCheck, Eye } from 'lucide-react';
import styles from './StoreFloorplan.module.css';

interface StoreFloorplanProps {
  occupancy: number;
  queueCount: number;
  footfall: number;
}

export function StoreFloorplan({ occupancy, queueCount, footfall }: StoreFloorplanProps) {
  const [selectedZone, setSelectedZone] = useState<string | null>('checkout');

  const zones = [
    {
      id: 'entry',
      name: 'Main Entrance & Tripwire',
      type: 'Entry / Exit',
      shoppers: Math.max(1, Math.round(occupancy * 0.2)),
      dwell: '12s avg',
      status: 'Nominal',
      color: '#0284c7',
      x: '4%',
      y: '67%',
      width: '26%',
      height: '28%'
    },
    {
      id: 'produce',
      name: 'Produce & Fresh Market',
      type: 'High Dwell Area',
      shoppers: Math.max(2, Math.round(occupancy * 0.35)),
      dwell: '2m 14s avg',
      status: 'Active Dwell',
      color: '#059669',
      x: '4%',
      y: '6%',
      width: '43%',
      height: '54%'
    },
    {
      id: 'aisle_a',
      name: 'Aisle 1: Beverages & Dairy',
      type: 'Shelf ROI',
      shoppers: Math.max(1, Math.round(occupancy * 0.25)),
      dwell: '1m 05s avg',
      status: 'Monitored',
      color: '#2563eb',
      x: '51%',
      y: '6%',
      width: '21%',
      height: '54%'
    },
    {
      id: 'aisle_b',
      name: 'Aisle 2: Snacks & Pantry',
      type: 'Shelf ROI',
      shoppers: Math.max(1, Math.round(occupancy * 0.2)),
      dwell: '48s avg',
      status: '1 Low SKU',
      color: '#d97706',
      x: '75%',
      y: '6%',
      width: '21%',
      height: '54%'
    },
    {
      id: 'checkout',
      name: 'Express Checkout & Queuing',
      type: 'Queue Velocity',
      shoppers: queueCount,
      dwell: queueCount > 3 ? '3m 20s' : '1m 15s',
      status: queueCount > 4 ? 'Congestion Warning' : 'Smooth Flow',
      color: queueCount > 4 ? '#dc2626' : '#2563eb',
      x: '34%',
      y: '67%',
      width: '62%',
      height: '28%'
    }
  ];

  const currentZone = zones.find(z => z.id === selectedZone) || zones[0];

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <div className={styles.titleRow}>
            <Layers size={18} className={styles.titleIcon} />
            <h2 className={styles.title}>Live Store Spatial Blueprint</h2>
            <span className={styles.livePill}>
              <span className={styles.radarDot} />
              REAL-TIME CV MAPPING
            </span>
          </div>
          <p className={styles.subtitle}>
            Interactive floorplan telemetry: Click any store department to inspect live shopper density and dwell patterns.
          </p>
        </div>
        <div className={styles.legend}>
          <span className={styles.legendItem}>
            <span className={styles.legendDot} style={{ background: '#059669' }} /> Fresh Market
          </span>
          <span className={styles.legendItem}>
            <span className={styles.legendDot} style={{ background: '#2563eb' }} /> Groceries
          </span>
          <span className={styles.legendItem}>
            <span className={styles.legendDot} style={{ background: '#d97706' }} /> Checkout
          </span>
        </div>
      </div>

      <div className={styles.layout}>
        {/* Visual Architectural Floorplan Map */}
        <div className={styles.blueprintCard}>
          <div className={styles.mapGridOverlay} />

          {/* Zones */}
          {zones.map((zone) => {
            const isSelected = selectedZone === zone.id;
            return (
              <div
                key={zone.id}
                className={`${styles.zoneBox} ${isSelected ? styles.zoneSelected : ''}`}
                style={{
                  left: zone.x,
                  top: zone.y,
                  width: zone.width,
                  height: zone.height,
                  borderColor: isSelected ? zone.color : 'rgba(203, 213, 225, 0.9)',
                  backgroundColor: isSelected ? `${zone.color}15` : '#ffffff'
                }}
                onClick={() => setSelectedZone(zone.id)}
              >
                <div className={styles.zoneHeader}>
                  <span className={styles.zoneName}>{zone.name}</span>
                  <span 
                    className={styles.shopperChip}
                    style={{ backgroundColor: `${zone.color}20`, color: zone.color }}
                  >
                    <Users size={11} />
                    {zone.shoppers}
                  </span>
                </div>

                {/* Pulsing shoppers dots */}
                <div className={styles.dotsRow}>
                  {Array.from({ length: Math.min(6, zone.shoppers) }).map((_, i) => (
                    <span 
                      key={i} 
                      className={styles.shopperDot}
                      style={{ 
                        backgroundColor: zone.color,
                        animationDelay: `${i * 0.3}s` 
                      }} 
                    />
                  ))}
                  {zone.id === 'entry' && (
                    <span className={styles.entryTripwireTag}>
                      <ArrowRight size={10} /> {footfall} INGRESS
                    </span>
                  )}
                </div>

                <div className={styles.zoneFooter}>
                  <span className={styles.zoneType}>{zone.type}</span>
                  <span className={styles.zoneDwell}>{zone.dwell}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Live Zone Inspection Inspector Card */}
        <div className={styles.inspectorCard}>
          <div className={styles.inspectorHeader}>
            <div className={styles.inspectorBadge} style={{ color: currentZone.color, borderColor: `${currentZone.color}40`, background: `${currentZone.color}10` }}>
              <Eye size={12} /> ZONE INSPECTION
            </div>
            <h3 className={styles.inspectorZoneName}>{currentZone.name}</h3>
            <span className={styles.inspectorZoneType}>{currentZone.type}</span>
          </div>

          <div className={styles.metricsList}>
            <div className={styles.metricItem}>
              <span className={styles.metricLabel}>Current Shoppers</span>
              <span className={styles.metricVal} style={{ color: currentZone.color }}>
                {currentZone.shoppers} <span className={styles.metricSub}>persons</span>
              </span>
            </div>

            <div className={styles.metricItem}>
              <span className={styles.metricLabel}>Average Dwell</span>
              <span className={styles.metricVal}>{currentZone.dwell}</span>
            </div>

            <div className={styles.metricItem}>
              <span className={styles.metricLabel}>Operational Status</span>
              <span className={styles.statusPill} style={{ background: `${currentZone.color}15`, color: currentZone.color }}>
                {currentZone.status}
              </span>
            </div>

            <div className={styles.metricItem}>
              <span className={styles.metricLabel}>AI Camera ID</span>
              <span className={styles.cameraTag}>CAM-0{currentZone.id === 'checkout' ? '3' : '1'} (1080p @ 30fps)</span>
            </div>
          </div>

          <div className={styles.inspectorFooter}>
            <ShieldCheck size={14} className={styles.securityIcon} />
            <span>Computer vision bounding boxes updated at 30 FPS.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
