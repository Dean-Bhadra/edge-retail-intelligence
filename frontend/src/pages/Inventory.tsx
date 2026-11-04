import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import styles from './Inventory.module.css';
import { PackageCheck, AlertTriangle, PackageX, Layers, Search } from 'lucide-react';
import { wsService } from '../services/websocket';

export function Inventory() {
  const [inventory, setInventory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchFilter, setSearchFilter] = useState('');

  useEffect(() => {
    fetchInventory();

    const unsubInventory = wsService.on('inventory_update', (updatedItem: any) => {
      setInventory(prevInventory => 
        prevInventory.map(item => 
          item.inventory_id === updatedItem.inventory_id 
            ? { ...item, current_qty: updatedItem.current_qty } 
            : item
        )
      );
    });

    return () => {
      unsubInventory();
    };
  }, []);

  const fetchInventory = async () => {
    try {
      setLoading(true);
      const data = await api.getInventory();
      setInventory(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filteredInventory = inventory.filter(item => 
    item.product_name.toLowerCase().includes(searchFilter.toLowerCase()) ||
    item.sku.toLowerCase().includes(searchFilter.toLowerCase()) ||
    (item.zone_name && item.zone_name.toLowerCase().includes(searchFilter.toLowerCase()))
  );

  const totalSKUs = inventory.length;
  const lowCount = inventory.filter(i => {
    const p = (i.current_qty / Math.max(1, i.expected_qty)) * 100;
    return p < 30 && p > 0;
  }).length;
  const outCount = inventory.filter(i => i.current_qty === 0).length;
  const optimalCount = totalSKUs - lowCount - outCount;

  return (
    <div className="page-container page-bg-shelves">
      {/* Hero Retail Shelf Banner */}
      <div className={styles.heroBanner}>
        <div className={styles.heroContent}>
          <div className={styles.deckTag}>
            <span className={styles.deckTagDot} />
            REAL-TIME VISION SHELF AUDITING
          </div>
          <h1>Inventory & Stock Intelligence</h1>
          <p className={styles.subtitle}>
            Vision-based shelf depletion tracking, reorder thresholds, and shrinkage anomaly detection across aisles.
          </p>
          
          <div className={styles.searchBox}>
            <Search size={15} className={styles.searchIcon} />
            <input 
              type="text" 
              placeholder="Search SKU or product name..." 
              value={searchFilter} 
              onChange={(e) => setSearchFilter(e.target.value)} 
              className={styles.searchInput} 
            />
          </div>
        </div>
        <div className={styles.heroArtwork}>
          <img src="/images/bg_shelves.jpg" alt="Retail Shelves" className={styles.heroImage} />
          <div className={styles.heroImageOverlay} />
          <div className={styles.heroImageCard}>
            <span className={styles.heroImageBadge}>SHELF SENSOR</span>
            <span className={styles.heroImageTitle}>Aisle 2 — Grocery & Snacks</span>
          </div>
        </div>
      </div>

      {/* Inventory Stat Cards */}
      <div className={styles.statGrid}>
        <div className="card" style={{ padding: '1rem 1.25rem' }}>
          <div className={styles.statHeader}>
            <span className={styles.statLabel}>Tracked SKUs</span>
            <Layers size={16} color="#818cf8" />
          </div>
          <div className={styles.statValue}>{totalSKUs}</div>
          <div className={styles.statSub}>Across store zones</div>
        </div>

        <div className="card" style={{ padding: '1rem 1.25rem' }}>
          <div className={styles.statHeader}>
            <span className={styles.statLabel}>Optimal Shelf Stock</span>
            <PackageCheck size={16} color="var(--status-healthy)" />
          </div>
          <div className={styles.statValue} style={{ color: 'var(--status-healthy)' }}>{optimalCount}</div>
          <div className={styles.statSub}>Above reorder thresholds</div>
        </div>

        <div className="card" style={{ padding: '1rem 1.25rem' }}>
          <div className={styles.statHeader}>
            <span className={styles.statLabel}>Low Stock Alert</span>
            <AlertTriangle size={16} color="var(--status-warning)" />
          </div>
          <div className={styles.statValue} style={{ color: 'var(--status-warning)' }}>{lowCount}</div>
          <div className={styles.statSub}>Restock queue priority</div>
        </div>

        <div className="card" style={{ padding: '1rem 1.25rem' }}>
          <div className={styles.statHeader}>
            <span className={styles.statLabel}>Depleted / Zero Stock</span>
            <PackageX size={16} color="var(--status-critical)" />
          </div>
          <div className={styles.statValue} style={{ color: 'var(--status-critical)' }}>{outCount}</div>
          <div className={styles.statSub}>Immediate replenishment</div>
        </div>
      </div>

      {loading ? (
        <div className={styles.empty}>Scanning shelf sensors & inventory...</div>
      ) : (
        <div className={styles.grid}>
          {filteredInventory.map(item => {
            const percent = Math.round((item.current_qty / Math.max(1, item.expected_qty)) * 100);
            const isLow = percent < 30 && percent > 0;
            const isOut = item.current_qty === 0;
            
            let statusClass = styles.statusNormal;
            let cardGlow = styles.cardNormal;
            let badgeText = 'OPTIMAL';
            
            if (isOut) {
              statusClass = styles.statusCritical;
              cardGlow = styles.cardCritical;
              badgeText = 'DEPLETED';
            } else if (isLow) {
              statusClass = styles.statusWarning;
              cardGlow = styles.cardWarning;
              badgeText = 'LOW STOCK';
            }

            return (
              <div key={item.inventory_id} className={`${styles.card} ${cardGlow}`}>
                <div className={styles.cardHeader}>
                  <div>
                    <div className={styles.skuTag}>SKU: {item.sku}</div>
                    <div className={styles.name}>{item.product_name}</div>
                  </div>
                  <div className={`${styles.badge} ${statusClass}`}>
                    {badgeText}
                  </div>
                </div>
                
                <div className={styles.metrics}>
                  <div className={styles.metricRow}>
                    <span className={styles.metricLabel}>Current Shelf Qty</span>
                    <span className={styles.metricValueBold}>{item.current_qty} units</span>
                  </div>
                  <div className={styles.metricRow}>
                    <span className={styles.metricLabel}>Expected Target Qty</span>
                    <span className={styles.metricValue}>{item.expected_qty} units</span>
                  </div>
                  <div className={styles.metricRow}>
                    <span className={styles.metricLabel}>Store Shelf Location</span>
                    <span className={styles.zonePill}>{item.zone_name || 'Shelf Zone'}</span>
                  </div>
                </div>
                
                <div className={styles.progressSection}>
                  <div className={styles.progressMeta}>
                    <span>Fill Rate</span>
                    <span className={styles.percentText}>{percent}%</span>
                  </div>
                  <div className={styles.progressContainer}>
                    <div 
                      className={`${styles.progressBar} ${statusClass}`} 
                      style={{ width: `${Math.min(percent, 100)}%` }} 
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
