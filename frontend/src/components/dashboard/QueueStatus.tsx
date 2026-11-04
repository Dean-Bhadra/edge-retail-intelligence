import React from 'react';
import { AlertCircle, Clock, CheckCircle2, UserCheck } from 'lucide-react';
import styles from './QueueStatus.module.css';

export function QueueStatus({ count, threshold }: { count: number, threshold: number }) {
  const isWarning = count > threshold;
  const isCritical = count > threshold * 1.5;
  
  let statusClass = styles.statusNormal;
  let text = 'Normal Flow';
  let Icon = CheckCircle2;
  
  if (isCritical) {
    statusClass = styles.statusCritical;
    text = 'Severe Congestion';
    Icon = AlertCircle;
  } else if (isWarning) {
    statusClass = styles.statusWarning;
    text = 'Congestion Warning';
    Icon = AlertCircle;
  }

  // Visual meter percentage up to 150% of threshold
  const meterPercent = Math.min(100, Math.round((count / (threshold * 1.5)) * 100));
  const estimatedWaitMin = Math.round(count * 1.5);

  return (
    <div className={styles.container}>
      <div className={`${styles.statusBox} ${isCritical ? styles.boxCritical : isWarning ? styles.boxWarning : styles.boxNormal}`}>
        <div className={styles.value}>{count}</div>
        <div className={styles.label}>IN QUEUE ZONE</div>
      </div>
      
      <div className={styles.info}>
        <div className={styles.topRow}>
          <div className={`${styles.badge} ${statusClass}`}>
            <Icon size={12} />
            <span>{text}</span>
          </div>

          <div className={styles.waitBadge}>
            <Clock size={12} />
            <span>Est. Wait ~{estimatedWaitMin}m</span>
          </div>
        </div>

        {/* Progress Bar Meter */}
        <div className={styles.meterContainer}>
          <div className={styles.meterLabels}>
            <span>Queue Capacity</span>
            <span>{count} / {threshold} Max</span>
          </div>
          <div className={styles.meterTrack}>
            <div 
              className={`${styles.meterFill} ${isCritical ? styles.fillCritical : isWarning ? styles.fillWarning : styles.fillNormal}`}
              style={{ width: `${meterPercent}%` }}
            />
          </div>
        </div>
        
        <div className={styles.details}>
          <div className={styles.detailRow}>
            <span>Threshold</span>
            <strong>{threshold} people</strong>
          </div>
          <div className={styles.detailRow}>
            <span>Service Rate</span>
            <strong>~1.5 min/p</strong>
          </div>
          <div className={styles.detailRow}>
            <span>M/M/1 Model</span>
            <strong className={styles.modelTag}>ACTIVE</strong>
          </div>
        </div>
        
        {isWarning && (
          <div className={styles.recommendation}>
            <UserCheck size={16} className={styles.recIcon} />
            <div>
              <strong>Action Recommended:</strong> Open register #2 immediately to prevent bottleneck.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
