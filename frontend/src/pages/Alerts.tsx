import React, { useEffect, useState } from 'react';
import { CheckCircle2, CheckSquare, ShieldAlert, AlertTriangle, AlertCircle, Clock } from 'lucide-react';
import { api } from '../services/api';
import styles from './Alerts.module.css';

export function Alerts() {
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'acknowledged' | 'resolved'>('all');

  useEffect(() => {
    fetchAlerts();
  }, []);

  const fetchAlerts = async () => {
    try {
      setLoading(true);
      const data = await api.getAlerts();
      setAlerts(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAcknowledge = async (id: number) => {
    await api.acknowledgeAlert(id);
    fetchAlerts();
  };

  const handleResolve = async (id: number) => {
    await api.resolveAlert(id);
    fetchAlerts();
  };

  const filteredAlerts = alerts.filter(a => {
    if (statusFilter === 'all') return true;
    return a.alert_status === statusFilter;
  });

  const activeCount = alerts.filter(a => a.alert_status === 'active').length;
  const ackCount = alerts.filter(a => a.alert_status === 'acknowledged').length;
  const resCount = alerts.filter(a => a.alert_status === 'resolved').length;

  const getTypeIcon = (type: string) => {
    if (type === 'theft_flag') return <ShieldAlert size={16} className={styles.typeIconCritical} />;
    if (type === 'queue_warning') return <AlertTriangle size={16} className={styles.typeIconWarning} />;
    return <AlertCircle size={16} className={styles.typeIconInfo} />;
  };

  return (
    <div className="page-container page-bg-cart">
      <header className={styles.header}>
        <div>
          <div className={styles.deckTag}>
            <span className={styles.deckTagDot} />
            SECURITY & OPERATIONAL DISPATCH
          </div>
          <h1>Alerts & Incident Resolution</h1>
          <p className={styles.subtitle}>
            Real-time shrinkage review flags, queue overflow notifications, and shelf stock advisories.
          </p>
        </div>

        {/* Filter Tabs */}
        <div className={styles.tabGroup}>
          <button 
            className={`${styles.tabBtn} ${statusFilter === 'all' ? styles.tabBtnActive : ''}`}
            onClick={() => setStatusFilter('all')}
          >
            All ({alerts.length})
          </button>
          <button 
            className={`${styles.tabBtn} ${statusFilter === 'active' ? styles.tabBtnActive : ''}`}
            onClick={() => setStatusFilter('active')}
          >
            <span className={styles.activeDot} />
            Active ({activeCount})
          </button>
          <button 
            className={`${styles.tabBtn} ${statusFilter === 'acknowledged' ? styles.tabBtnActive : ''}`}
            onClick={() => setStatusFilter('acknowledged')}
          >
            Ack'd ({ackCount})
          </button>
          <button 
            className={`${styles.tabBtn} ${statusFilter === 'resolved' ? styles.tabBtnActive : ''}`}
            onClick={() => setStatusFilter('resolved')}
          >
            Resolved ({resCount})
          </button>
        </div>
      </header>

      {loading ? (
        <div className={styles.empty}>Loading active operational alerts...</div>
      ) : filteredAlerts.length === 0 ? (
        <div className={styles.emptyCard}>
          <CheckCircle2 size={32} color="var(--status-healthy)" />
          <div style={{ fontWeight: 600, color: '#ffffff', marginTop: '0.5rem' }}>No alerts in this view</div>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>All store operational parameters are nominal.</div>
        </div>
      ) : (
        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Classification</th>
                <th>Store Zone</th>
                <th>Incident Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredAlerts.map((alert) => {
                const isActive = alert.alert_status === 'active';
                const isTheft = alert.event_type === 'theft_flag';

                return (
                  <tr key={alert.event_id} className={`${styles.row} ${isActive && isTheft ? styles.rowCritical : isActive ? styles.rowActive : ''}`}>
                    <td className={styles.timeCell}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <Clock size={13} color="var(--text-muted)" />
                        <span>{new Date(alert.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                      </div>
                      <span className={styles.dateSub}>
                        {new Date(alert.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                      </span>
                    </td>
                    <td>
                      <div className={styles.typeCell}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                          {getTypeIcon(alert.event_type)}
                          <strong className={styles.typeName}>{alert.event_type.replace('_', ' ').toUpperCase()}</strong>
                        </div>
                        <span className={styles.metaInfo}>
                          {alert.product_name ? `Product: ${alert.product_name}` : alert.metadata?.reason ? `Reason: ${alert.metadata.reason}` : 'System telemetry flag'}
                        </span>
                      </div>
                    </td>
                    <td>
                      <span className={styles.zonePill}>{alert.zone_name || 'Store Floor'}</span>
                    </td>
                    <td>
                      <span className={`${styles.statusBadge} ${styles[`status_${alert.alert_status}`]}`}>
                        {alert.alert_status === 'active' && <span className={styles.badgeDot} />}
                        {alert.alert_status.toUpperCase()}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div className={styles.actions}>
                        {alert.alert_status === 'active' && (
                          <>
                            <button onClick={() => handleAcknowledge(alert.event_id)} className={styles.btnSecondary}>
                              <CheckSquare size={14} /> Acknowledge
                            </button>
                            <button onClick={() => handleResolve(alert.event_id)} className={styles.btnPrimary}>
                              <CheckCircle2 size={14} /> Resolve
                            </button>
                          </>
                        )}
                        {alert.alert_status === 'acknowledged' && (
                          <button onClick={() => handleResolve(alert.event_id)} className={styles.btnPrimary}>
                            <CheckCircle2 size={14} /> Resolve
                          </button>
                        )}
                        {alert.alert_status === 'resolved' && (
                          <span className={styles.resolvedText}>Completed</span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
