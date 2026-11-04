import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import type { Zone } from '../types/api';
import { Settings2, Plus, Eye, ArrowRightLeft, ShoppingCart, Activity } from 'lucide-react';

export function Zones() {
  const [zones, setZones] = useState<Zone[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchZones = async () => {
      setLoading(true);
      try {
        const data = await api.getZones();
        setZones(data);
      } catch (err) {
        console.error('Error fetching zones:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchZones();
  }, []);

  const getZoneIcon = (type: string) => {
    switch (type) {
      case 'entry':
      case 'exit':
        return <ArrowRightLeft size={16} color="#2563eb" />;
      case 'checkout':
        return <ShoppingCart size={16} color="#d97706" />;
      case 'dwell':
        return <Activity size={16} color="#059669" />;
      default:
        return <Eye size={16} color="#0284c7" />;
    }
  };

  const getZoneBadge = (type: string) => {
    switch (type) {
      case 'entry':
      case 'exit':
        return 'badge-emerald';
      case 'checkout':
        return 'badge-warning';
      default:
        return 'badge-neutral';
    }
  };

  if (loading) {
    return (
      <div className="page-container">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '300px', color: 'var(--text-muted)' }}>
          Loading camera regions and ROI zones...
        </div>
      </div>
    );
  }

  return (
    <div className="page-container page-bg-shelves">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.1em', color: '#2563eb', marginBottom: '0.35rem' }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#2563eb', boxShadow: '0 0 6px rgba(37, 99, 235, 0.4)' }} />
            SPATIAL REGION OF INTEREST (ROI)
          </div>
          <h1>Store Zones & Tripwires</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
            Configured floor boundaries, camera perspective polygons, and occupancy thresholds.
          </p>
        </div>
        <button className="btn btn-primary">
          <Plus size={15} /> Define New ROI Zone
        </button>
      </div>

      {/* Zone Cards Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
        {zones.map((zone) => (
          <div key={zone.zone_id} className="card" style={{ padding: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div style={{ width: 34, height: 34, borderRadius: 8, background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--border-light)' }}>
                  {getZoneIcon(zone.zone_type)}
                </div>
                <div>
                  <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.95rem' }}>{zone.zone_name}</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>ZONE #{zone.zone_id}</div>
                </div>
              </div>
              <span className={`badge ${getZoneBadge(zone.zone_type)}`}>
                {zone.zone_type}
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', margin: '0.75rem 0', fontSize: '0.8rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Status</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: zone.is_active ? 'var(--status-healthy)' : 'var(--text-muted)' }}>
                  <span className={`status-dot ${zone.is_active ? 'status-active' : 'status-inactive'}`} />
                  {zone.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Threshold Limit</span>
                <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-primary)', fontWeight: 600 }}>
                  {zone.threshold_value ? `${zone.threshold_value} units` : 'None'}
                </span>
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                {zone.roi_coordinates ? `${Array.isArray(zone.roi_coordinates) ? zone.roi_coordinates.length : 'ROI'} vertices` : 'Line trigger'}
              </span>
              <button className="btn btn-secondary" style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem' }}>
                <Settings2 size={13} /> Edit ROI
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Full Detailed Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--border-light)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(255, 255, 255, 0.7)' }}>
          <h2 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)' }}>All Registered Zone Definitions</h2>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{zones.length} configured</span>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Zone Name</th>
                <th>Classification</th>
                <th>Sensor Status</th>
                <th>Geometric ROI Coordinate Bounds</th>
                <th>Operational Limit</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {zones.map((zone) => (
                <tr key={zone.zone_id}>
                  <td style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>#{zone.zone_id}</td>
                  <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{zone.zone_name}</td>
                  <td style={{ textTransform: 'capitalize' }}>
                    <span className={`badge ${getZoneBadge(zone.zone_type)}`}>
                      {zone.zone_type}
                    </span>
                  </td>
                  <td>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem' }}>
                      <span className={`status-dot ${zone.is_active ? 'status-active' : 'status-inactive'}`} />
                      {zone.is_active ? 'Active' : 'Disabled'}
                    </span>
                  </td>
                  <td style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '0.75rem', maxWidth: '280px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {zone.roi_coordinates ? JSON.stringify(zone.roi_coordinates) : 'Tripwire plane'}
                  </td>
                  <td style={{ fontFamily: 'var(--font-mono)' }}>{zone.threshold_value ?? '—'}</td>
                  <td style={{ textAlign: 'right' }}>
                    <button className="btn btn-secondary" style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem' }}>
                      <Settings2 size={14} /> Configure
                    </button>
                  </td>
                </tr>
              ))}
              {zones.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                    No zones configured in database.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
