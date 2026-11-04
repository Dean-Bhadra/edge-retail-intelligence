import React from 'react';
import { PackageX, AlertTriangle } from 'lucide-react';
import styles from './InventoryRecommendations.module.css';

export function InventoryRecommendations({ items }: { items: any[] }) {
  if (items.length === 0) {
    return (
      <div className={styles.empty}>
        <div className={styles.emptyIcon}>✓</div>
        <span>All shelf inventory levels are within nominal thresholds.</span>
      </div>
    );
  }

  return (
    <div className={styles.list}>
      {items.slice(0, 5).map(item => {
        const percent = Math.round((item.current_qty / Math.max(1, item.expected_qty)) * 100);
        const isOut = item.current_qty === 0;

        return (
          <div key={item.inventory_id} className={`${styles.item} ${isOut ? styles.itemOut : styles.itemLow}`}>
            <div className={styles.leftCol}>
              <div className={styles.iconWrapper}>
                {isOut ? <PackageX size={16} /> : <AlertTriangle size={16} />}
              </div>
              <div className={styles.details}>
                <div className={styles.name}>{item.product_name}</div>
                <div className={styles.meta}>
                  <span className={styles.skuTag}>SKU: {item.sku}</span>
                  <span>•</span>
                  <span>{item.zone_name}</span>
                </div>
              </div>
            </div>
            
            <div className={styles.status}>
              <div className={styles.qtyContainer}>
                <div className={styles.qty}>
                  <strong>{item.current_qty}</strong>
                  <span className={styles.qtyTotal}>/{item.expected_qty} units</span>
                </div>
                <div className={styles.miniBarTrack}>
                  <div 
                    className={`${styles.miniBarFill} ${isOut ? styles.fillOut : styles.fillLow}`}
                    style={{ width: `${Math.min(100, Math.max(8, percent))}%` }}
                  />
                </div>
              </div>
              <div className={`${styles.badge} ${isOut ? styles.badgeOut : styles.badgeLow}`}>
                {isOut ? 'DEPLETED' : `${percent}%`}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
