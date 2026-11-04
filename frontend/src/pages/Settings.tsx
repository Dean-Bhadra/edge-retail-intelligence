import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import type { SystemConfig } from '../types/api';
import { Save, RotateCcw, Cpu, ShoppingCart, Activity, ShieldAlert, CheckCircle2 } from 'lucide-react';

export function Settings() {
  const [config, setConfig] = useState<SystemConfig | null>(null);
  const [formData, setFormData] = useState<Partial<SystemConfig>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchConfig = async () => {
    try {
      setLoading(true);
      const data = await api.getConfig();
      setConfig(data);
      setFormData(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  const handleChange = (key: keyof SystemConfig, value: string) => {
    setFormData(prev => ({
      ...prev,
      [key]: parseFloat(value) || 0
    }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError(null);
      const data = await api.updateConfig(formData);
      setConfig(data);
      setFormData(data);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    if (config) {
      setFormData(config);
    }
  };

  if (loading) {
    return (
      <div className="page-container">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '300px', color: 'var(--text-muted)' }}>
          Loading system parameters and edge configuration...
        </div>
      </div>
    );
  }

  return (
    <div className="page-container page-bg-cart">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.1em', color: '#2563eb', marginBottom: '0.35rem' }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#2563eb', boxShadow: '0 0 6px rgba(37, 99, 235, 0.4)' }} />
            RUNTIME PARAMETERS & THRESHOLDS
          </div>
          <h1>System Configuration</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
            Tune edge computer vision inference thresholds, queuing parameters, and theft detection review windows.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {saveSuccess && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--status-healthy)', fontSize: '0.8rem', fontWeight: 600 }}>
              <CheckCircle2 size={16} /> Configuration saved!
            </div>
          )}
          <button 
            className="btn btn-secondary" 
            onClick={handleReset}
            disabled={saving}
          >
            <RotateCcw size={15} /> Reset
          </button>
          <button 
            className="btn btn-primary" 
            onClick={handleSave}
            disabled={saving}
          >
            <Save size={15} /> {saving ? 'Saving...' : 'Save Parameters'}
          </button>
        </div>
      </div>

      {error && (
        <div style={{ padding: '0.85rem 1rem', background: 'var(--status-critical-bg)', border: '1px solid var(--status-critical-border)', color: 'var(--status-critical)', borderRadius: '8px', marginBottom: '1.5rem', fontSize: '0.85rem' }}>
          Error saving configuration: {error}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '1.5rem', maxWidth: '1200px' }}>
        
        {/* VISION */}
        <section className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem', paddingBottom: '0.75rem', borderBottom: '1px solid var(--border-light)' }}>
            <Cpu size={18} color="#2563eb" />
            <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)' }}>Computer Vision Edge Pipeline</h2>
          </div>
          
          <div className="form-group">
            <label style={{ color: 'var(--text-primary)', fontSize: '0.85rem', fontWeight: 600 }}>Confidence Threshold (0.00 – 1.00)</label>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '0.4rem' }}>
              Minimum YOLOv8 probability required to register a person detection bounding box.
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <input 
                type="number" 
                step="0.01" 
                min="0.05" 
                max="1.0"
                value={formData.confidence_threshold ?? ''} 
                onChange={(e) => handleChange('confidence_threshold', e.target.value)}
                className="input"
                style={{ width: '120px', fontFamily: 'var(--font-mono)', fontWeight: 600 }}
              />
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Default: 0.30</span>
            </div>
          </div>
        </section>

        {/* QUEUE */}
        <section className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem', paddingBottom: '0.75rem', borderBottom: '1px solid var(--border-light)' }}>
            <ShoppingCart size={18} color="#d97706" />
            <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)' }}>Queue & Checkout Analytics</h2>
          </div>
          
          <div className="form-group" style={{ marginBottom: '1.25rem' }}>
            <label style={{ color: 'var(--text-primary)', fontSize: '0.85rem', fontWeight: 600 }}>Arrival Rate Window (seconds)</label>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '0.4rem' }}>
              Rolling time window for calculating shopper queue arrival rates (λ).
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <input 
                type="number" 
                value={formData.queue_arrival_window ?? ''} 
                onChange={(e) => handleChange('queue_arrival_window', e.target.value)}
                className="input"
                style={{ width: '120px', fontFamily: 'var(--font-mono)', fontWeight: 600 }}
              />
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Default: 60s</span>
            </div>
          </div>

          <div className="form-group">
            <label style={{ color: 'var(--text-primary)', fontSize: '0.85rem', fontWeight: 600 }}>Service Rate Window (seconds)</label>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '0.4rem' }}>
              Rolling time window for calculating register service velocity (μ).
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <input 
                type="number" 
                value={formData.queue_service_window ?? ''} 
                onChange={(e) => handleChange('queue_service_window', e.target.value)}
                className="input"
                style={{ width: '120px', fontFamily: 'var(--font-mono)', fontWeight: 600 }}
              />
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Default: 60s</span>
            </div>
          </div>
        </section>

        {/* SYSTEM */}
        <section className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem', paddingBottom: '0.75rem', borderBottom: '1px solid var(--border-light)' }}>
            <Activity size={18} color="#0284c7" />
            <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)' }}>System Telemetry & Snapshots</h2>
          </div>
          
          <div className="form-group">
            <label style={{ color: 'var(--text-primary)', fontSize: '0.85rem', fontWeight: 600 }}>Occupancy Snapshot Interval (seconds)</label>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '0.4rem' }}>
              Frequency at which store occupancy snapshots are persisted to SQLite for historical reporting.
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <input 
                type="number" 
                value={formData.occupancy_log_interval_seconds ?? ''} 
                onChange={(e) => handleChange('occupancy_log_interval_seconds', e.target.value)}
                className="input"
                style={{ width: '120px', fontFamily: 'var(--font-mono)', fontWeight: 600 }}
              />
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Default: 10s</span>
            </div>
          </div>
        </section>

        {/* ALERTS */}
        <section className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem', paddingBottom: '0.75rem', borderBottom: '1px solid var(--border-light)' }}>
            <ShieldAlert size={18} color="#dc2626" />
            <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)' }}>Loss Prevention & Shrinkage Heuristics</h2>
          </div>
          
          <div className="form-group">
            <label style={{ color: 'var(--text-primary)', fontSize: '0.85rem', fontWeight: 600 }}>Theft Review Lookback Window (seconds)</label>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '0.4rem' }}>
              Time horizon backward to search for matching POS transactions after an unexpected shelf quantity decrease.
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <input 
                type="number" 
                value={formData.theft_review_window_seconds ?? ''} 
                onChange={(e) => handleChange('theft_review_window_seconds', e.target.value)}
                className="input"
                style={{ width: '120px', fontFamily: 'var(--font-mono)', fontWeight: 600 }}
              />
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Default: 60s</span>
            </div>
          </div>
        </section>

      </div>
    </div>
  );
}
