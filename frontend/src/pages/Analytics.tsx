import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import type { FootfallDataPoint, OccupancyDataPoint, SalesAnalytics, ZoneAnalytics } from '../types/api';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area, Legend } from 'recharts';
import { Users, DollarSign, Layers } from 'lucide-react';

export function Analytics() {
  const [footfall, setFootfall] = useState<FootfallDataPoint[]>([]);
  const [occupancy, setOccupancy] = useState<OccupancyDataPoint[]>([]);
  const [sales, setSales] = useState<SalesAnalytics | null>(null);
  const [zones, setZones] = useState<ZoneAnalytics[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      setLoading(true);
      try {
        const [footfallRes, occupancyRes, salesRes, zonesRes] = await Promise.all([
          api.getFootfallAnalytics(),
          api.getOccupancyAnalytics(),
          api.getSalesAnalytics(),
          api.getZoneAnalytics()
        ]);
        
        setFootfall(footfallRes.data);
        setOccupancy(occupancyRes.data);
        setSales(salesRes);
        setZones(zonesRes.data);
      } catch (err) {
        console.error('Error fetching analytics:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="page-container">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '300px', color: 'var(--text-muted)' }}>
          Loading store historical intelligence...
        </div>
      </div>
    );
  }

  // Quick summary aggregates
  const totalEntries = footfall.reduce((acc, curr) => acc + (curr.entries || 0), 0);
  const totalExits = footfall.reduce((acc, curr) => acc + (curr.exits || 0), 0);
  const totalRevenue = sales?.totals?.total_revenue || 0;
  const activeZoneCount = zones.length;

  const tooltipStyle = {
    backgroundColor: '#ffffff',
    borderColor: '#e2e8f0',
    borderRadius: '8px',
    boxShadow: '0 4px 16px -2px rgba(15, 23, 42, 0.1)',
    color: '#0f172a',
    fontFamily: 'JetBrains Mono'
  };

  return (
    <div className="page-container page-bg-checkout">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '2rem' }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.1em', color: '#2563eb', marginBottom: '0.35rem' }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#2563eb', boxShadow: '0 0 6px rgba(37, 99, 235, 0.4)' }} />
            STORE DATA PIPELINE
          </div>
          <h1>Historical Analytics & Performance</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
            Longitudinal footfall trends, dwell times, space utilization, and conversion metrics.
          </p>
        </div>
      </div>

      {/* Analytics KPI Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
        <div className="card" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.725rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total Influx</span>
            <Users size={18} color="#2563eb" />
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>
            {totalEntries}
          </div>
          <div style={{ fontSize: '0.725rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
            Cumulative shopper visits
          </div>
        </div>

        <div className="card" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.725rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Outflow</span>
            <Users size={18} color="#d97706" />
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>
            {totalExits}
          </div>
          <div style={{ fontSize: '0.725rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
            Validated tripwire departures
          </div>
        </div>

        <div className="card" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.725rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Monitored Zones</span>
            <Layers size={18} color="#0284c7" />
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>
            {activeZoneCount}
          </div>
          <div style={{ fontSize: '0.725rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
            Entry, exit, queue & shelf ROIs
          </div>
        </div>

        <div className="card" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.725rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Gross Revenue</span>
            <DollarSign size={18} color="#059669" />
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>
            ${totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div style={{ fontSize: '0.725rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
            Associated POS transaction volume
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(480px, 1fr))', gap: '1.5rem' }}>
        
        {/* Footfall Chart */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', paddingBottom: '0.75rem', borderBottom: '1px solid var(--border-light)' }}>
            <div>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)' }}>Shopper Footfall Dynamics</h2>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Continuous flow comparison: Entries vs Exits</span>
            </div>
          </div>
          <div style={{ height: '300px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={footfall} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorEntries" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.35}/>
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorExits" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#d97706" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#d97706" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(226, 232, 240, 0.8)" vertical={false} />
                <XAxis 
                  dataKey="bucket" 
                  tickFormatter={(tick) => new Date(tick).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} 
                  stroke="#64748b" 
                  fontSize={11} 
                  fontFamily="JetBrains Mono"
                />
                <YAxis stroke="#64748b" fontSize={11} fontFamily="JetBrains Mono" />
                <Tooltip 
                  contentStyle={tooltipStyle}
                  labelFormatter={(label: any) => new Date(label).toLocaleString()}
                />
                <Legend wrapperStyle={{ paddingTop: '10px', fontSize: '0.8rem' }} />
                <Area type="monotone" dataKey="entries" name="Entries" stroke="#2563eb" strokeWidth={2} fillOpacity={1} fill="url(#colorEntries)" />
                <Area type="monotone" dataKey="exits" name="Exits" stroke="#d97706" strokeWidth={2} fillOpacity={1} fill="url(#colorExits)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Occupancy Chart */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', paddingBottom: '0.75rem', borderBottom: '1px solid var(--border-light)' }}>
            <div>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)' }}>Occupancy Distribution</h2>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Peak vs rolling average shopper density</span>
            </div>
          </div>
          <div style={{ height: '300px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={occupancy} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(226, 232, 240, 0.8)" vertical={false} />
                <XAxis 
                  dataKey="bucket" 
                  tickFormatter={(tick) => new Date(tick).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} 
                  stroke="#64748b" 
                  fontSize={11} 
                  fontFamily="JetBrains Mono"
                />
                <YAxis stroke="#64748b" fontSize={11} fontFamily="JetBrains Mono" />
                <Tooltip 
                  contentStyle={tooltipStyle}
                  labelFormatter={(label: any) => new Date(label).toLocaleString()}
                />
                <Legend wrapperStyle={{ paddingTop: '10px', fontSize: '0.8rem' }} />
                <Line type="monotone" dataKey="max_occupancy" name="Peak Occupancy" stroke="#7c3aed" strokeWidth={2.5} dot={false} />
                <Line type="monotone" dataKey="avg_occupancy" name="Average Occupancy" stroke="#0284c7" strokeDasharray="4 4" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Sales Chart */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', paddingBottom: '0.75rem', borderBottom: '1px solid var(--border-light)' }}>
            <div>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)' }}>Revenue Trend Velocity</h2>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Correlated POS revenue capture by date</span>
            </div>
          </div>
          <div style={{ height: '300px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sales?.timeseries || []} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="barRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#059669" stopOpacity={0.9} />
                    <stop offset="100%" stopColor="#10b981" stopOpacity={0.5} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(226, 232, 240, 0.8)" vertical={false} />
                <XAxis dataKey="bucket" tickFormatter={(tick) => new Date(tick).toLocaleDateString([], { month: 'short', day: 'numeric' })} stroke="#64748b" fontSize={11} fontFamily="JetBrains Mono" />
                <YAxis stroke="#64748b" fontSize={11} fontFamily="JetBrains Mono" tickFormatter={(tick) => `$${tick}`} />
                <Tooltip 
                  contentStyle={tooltipStyle}
                  labelFormatter={(label: any) => new Date(label).toLocaleDateString()}
                  formatter={(value: any) => [`$${Number(value).toFixed(2)}`, 'Revenue']}
                />
                <Bar dataKey="revenue" fill="url(#barRevenue)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Zone Analytics */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', paddingBottom: '0.75rem', borderBottom: '1px solid var(--border-light)' }}>
            <div>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)' }}>Zone Dwell & Engagement</h2>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Spatial dwell time across distinct store zones</span>
            </div>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Zone Name</th>
                  <th>Category</th>
                  <th>Events</th>
                  <th>Avg Dwell / Wait</th>
                </tr>
              </thead>
              <tbody>
                {zones.map((z, idx) => {
                  const dwellOrWait = z.avg_dwell_time ? `${z.avg_dwell_time.toFixed(1)}s` : z.avg_wait_time ? `${z.avg_wait_time.toFixed(1)}s` : '—';
                  return (
                    <tr key={idx}>
                      <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{z.zone_name}</td>
                      <td>
                        <span className={`badge ${z.zone_type === 'checkout' ? 'badge-warning' : z.zone_type === 'entry' ? 'badge-emerald' : 'badge-neutral'}`}>
                          {z.zone_type}
                        </span>
                      </td>
                      <td style={{ fontFamily: 'var(--font-mono)' }}>{z.event_count}</td>
                      <td style={{ fontFamily: 'var(--font-mono)', color: '#2563eb', fontWeight: 600 }}>
                        {dwellOrWait}
                      </td>
                    </tr>
                  );
                })}
                {zones.length === 0 && (
                  <tr>
                    <td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
                      No zone tracking records found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
