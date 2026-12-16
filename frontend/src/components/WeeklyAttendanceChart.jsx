import React, { useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;

  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-title">{label}</div>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="chart-tooltip-row">
          <span style={{ color: entry.color }}>{entry.name}</span>
          <strong>
            {entry.dataKey === 'rate' ? `${entry.value}%` : entry.value}
          </strong>
        </div>
      ))}
    </div>
  );
}

export default function WeeklyAttendanceChart({ data }) {
  const [chartMode, setChartMode] = useState('counts');

  return (
    <section className="panel-card">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">Weekly Attendance Overview</h2>
          <p className="panel-subtitle">
            Daily student presence vs. absences across Mon–Sat
          </p>
        </div>

        <div className="pill-group" role="tablist" aria-label="Chart mode">
          <button
            type="button"
            className={`pill-btn ${chartMode === 'counts' ? 'active' : ''}`}
            onClick={() => setChartMode('counts')}
          >
            Headcount
          </button>
          <button
            type="button"
            className={`pill-btn ${chartMode === 'rate' ? 'active' : ''}`}
            onClick={() => setChartMode('rate')}
          >
            Rate (%)
          </button>
        </div>
      </div>

      <div className="chart-container">
        <ResponsiveContainer width="100%" height="100%">
          {chartMode === 'counts' ? (
            <BarChart
              data={data}
              margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="rgba(59, 130, 246, 0.12)"
                vertical={false}
              />
              <XAxis
                dataKey="day"
                stroke="#64748b"
                tick={{ fill: '#94a3b8', fontSize: 12 }}
                axisLine={{ stroke: 'rgba(59, 130, 246, 0.2)' }}
              />
              <YAxis
                stroke="#64748b"
                tick={{ fill: '#94a3b8', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                content={<CustomTooltip />}
                cursor={{ fill: 'rgba(59, 130, 246, 0.08)' }}
              />
              <Legend
                wrapperStyle={{ fontSize: '12px', color: '#94a3b8' }}
                iconType="circle"
              />
              <Bar
                dataKey="present"
                name="Present"
                fill="#3b82f6"
                radius={[6, 6, 0, 0]}
                maxBarSize={36}
              />
              <Bar
                dataKey="absent"
                name="Absent"
                fill="#f43f5e"
                radius={[6, 6, 0, 0]}
                maxBarSize={36}
              />
            </BarChart>
          ) : (
            <AreaChart
              data={data}
              margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
            >
              <defs>
                <linearGradient id="rateGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.42} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="rgba(59, 130, 246, 0.12)"
                vertical={false}
              />
              <XAxis
                dataKey="day"
                stroke="#64748b"
                tick={{ fill: '#94a3b8', fontSize: 12 }}
                axisLine={{ stroke: 'rgba(59, 130, 246, 0.2)' }}
              />
              <YAxis
                domain={[80, 100]}
                unit="%"
                stroke="#64748b"
                tick={{ fill: '#94a3b8', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="rate"
                name="Attendance Rate"
                stroke="#38bdf8"
                strokeWidth={2.5}
                fill="url(#rateGradient)"
                activeDot={{ r: 5, fill: '#38bdf8', stroke: '#0b1326', strokeWidth: 2 }}
              />
            </AreaChart>
          )}
        </ResponsiveContainer>
      </div>
    </section>
  );
}
