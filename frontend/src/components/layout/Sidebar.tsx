import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  BarChart2, 
  Package, 
  Bell, 
  Map, 
  Settings, 
  MonitorPlay, 
  Cpu, 
  ShieldCheck, 
  Radio,
  ShoppingCart
} from 'lucide-react';
import styles from './Sidebar.module.css';

export function Sidebar() {
  const navItems = [
    { to: '/', label: 'Overview', icon: LayoutDashboard },
    { to: '/live', label: 'Live Vision', icon: MonitorPlay, badge: 'LIVE' },
    { to: '/pos', label: 'Mock POS', icon: ShoppingCart, badge: 'DEMO' },
    { to: '/analytics', label: 'Analytics', icon: BarChart2 },
    { to: '/inventory', label: 'Inventory', icon: Package },
    { to: '/alerts', label: 'Alerts & Events', icon: Bell },
    { to: '/zones', label: 'Store Zones', icon: Map },
    { to: '/settings', label: 'Configuration', icon: Settings },
  ];

  return (
    <aside className={styles.sidebar}>
      <div className={styles.brand}>
        <div className={styles.logoIconContainer}>
          <img 
            src="/images/retailsense_icon_transparent.png" 
            alt="RetailSense Logo" 
            className={styles.brandIconImg} 
          />
        </div>
        <div className={styles.brandMeta}>
          <div className={styles.logoText}>
            Retail<span className={styles.logoHighlight}>Sense</span>
          </div>
          <span className={styles.versionBadge}>EDGE AI • SEE MORE</span>
        </div>
      </div>

      <div className={styles.sectionLabel}>CORE PLATFORM</div>

      <nav className={styles.nav}>
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => 
                isActive ? `${styles.navItem} ${styles.active}` : styles.navItem
              }
            >
              <div className={styles.navItemContent}>
                <Icon className={styles.navIcon} size={18} />
                <span className={styles.navLabel}>{item.label}</span>
              </div>
              {item.badge && (
                <span className={`${styles.navBadge} ${item.badge === 'DEMO' ? styles.navBadgeDemo : ''}`}>
                  {item.badge !== 'DEMO' && <Radio size={10} className={styles.badgePulse} />}
                  {item.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>
      
      <div className={styles.footer}>
        <div className={styles.hardwareCard}>
          <div className={styles.hardwareHeader}>
            <span className={styles.hardwareStatusDot} />
            <span className={styles.hardwareTitle}>EDGE CORE RUNTIME</span>
          </div>
          <div className={styles.hardwareMetric}>
            <span>Inference Target</span>
            <strong className={styles.hardwareValue}>YOLOv8n @ 30 FPS</strong>
          </div>
          <div className={styles.privacyRow}>
            <ShieldCheck size={14} className={styles.privacyIcon} />
            <span>Zero PII • Offline First</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
