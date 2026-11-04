import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export function FootfallChart({ data }: { data: any[] }) {
  return (
    <div style={{ width: '100%', height: 260 }}>
      <ResponsiveContainer>
        <AreaChart
          data={data}
          margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
        >
          <defs>
            <linearGradient id="footfallGlow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2563eb" stopOpacity={0.35} />
              <stop offset="70%" stopColor="#2563eb" stopOpacity={0.05} />
              <stop offset="100%" stopColor="#2563eb" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(226, 232, 240, 0.8)" />
          <XAxis 
            dataKey="time" 
            axisLine={false} 
            tickLine={false} 
            tick={{ fontSize: 11, fill: '#64748b', fontFamily: 'JetBrains Mono' }} 
            dy={8}
          />
          <YAxis 
            axisLine={false} 
            tickLine={false} 
            tick={{ fontSize: 11, fill: '#64748b', fontFamily: 'JetBrains Mono' }}
          />
          <Tooltip 
            contentStyle={{ 
              backgroundColor: '#ffffff', 
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              boxShadow: '0 4px 16px -2px rgba(15, 23, 42, 0.1)',
              padding: '8px 12px',
              color: '#0f172a'
            }} 
            itemStyle={{ color: '#2563eb', fontWeight: 700, fontFamily: 'JetBrains Mono' }}
            labelStyle={{ color: '#64748b', fontSize: '0.75rem', marginBottom: '4px', textTransform: 'uppercase' }}
            formatter={(value: any) => [`${value} shoppers`, 'Volume']}
          />
          <Area 
            type="monotone" 
            dataKey="count" 
            stroke="#2563eb" 
            strokeWidth={2.5}
            fillOpacity={1} 
            fill="url(#footfallGlow)" 
            dot={{ r: 3, fill: '#2563eb', strokeWidth: 1, stroke: '#ffffff' }}
            activeDot={{ r: 6, fill: '#1d4ed8', stroke: '#ffffff', strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
