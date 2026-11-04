import React from 'react';
import { AlertCircle, Info, ShieldAlert, Clock } from 'lucide-react';
import styles from './AlertFeed.module.css';

export function AlertFeed({ alerts }: { alerts: any[] }) {
  if (alerts.length === 0) {
    return (
      <div className={styles.empty}>
        <div className={styles.emptyIcon}>✓</div>
        <span>No active operational alerts. All zones nominal.</span>
      </div>
    );
  }

  const getSeverity = (type: string) => {
    if (type === 'theft_flag') return { icon: ShieldAlert, class: styles.itemCritical, badge: 'SHRINKAGE REVIEW' };
    if (type === 'queue_warning') return { icon: AlertCircle, class: styles.itemWarning, badge: 'QUEUE OVERFLOW' };
    return { icon: Info, class: styles.itemInfo, badge: 'STOCK ADVISORY' };
  };

  const formatMessage = (alert: any) => {
    if (alert.event_type === 'theft_flag') return 'Unexplained Shelf Removal Flagged';
    if (alert.event_type === 'stock_alert') return `Low Stock Threshold: ${alert.product_name}`;
    if (alert.event_type === 'queue_warning') return 'Checkout Line Congestion Warning';
    return alert.event_type || 'System Event';
  };

  return (
    <div className={styles.feed}>
      {alerts.slice(0, 5).map(alert => {
        const { icon: Icon, class: itemClass, badge } = getSeverity(alert.event_type);
        return (
          <div key={alert.event_id} className={`${styles.alertItem} ${itemClass}`}>
            <div className={styles.alertIconWrapper}>
              <Icon size={16} />
            </div>
            <div className={styles.alertContent}>
              <div className={styles.topRow}>
                <span className={styles.alertBadge}>{badge}</span>
                <div className={styles.timeTag}>
                  <Clock size={11} />
                  <span>{new Date(alert.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
              </div>
              <div className={styles.alertMessage}>{formatMessage(alert)}</div>
              <div className={styles.alertMeta}>
                <span className={styles.zoneTag}>{alert.zone_name || 'Store Floor'}</span>
                {alert.value ? <span>Qty: {alert.value}</span> : null}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
