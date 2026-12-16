import React from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import WeeklyAttendanceChart from '../components/WeeklyAttendanceChart';
import DepartmentBreakdown from '../components/DepartmentBreakdown';
import { MONTHLY_TREND_DATA } from '../data/mockData';

function TrendTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;

  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-title">{label}</div>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="chart-tooltip-row">
          <span style={{ color: entry.color }}>{entry.name}</span>
          <strong>{entry.value}%</strong>
        </div>
      ))}
    </div>
  );
}

export default function AnalyticsView({ weeklyData, departmentStats }) {
  return (
    <>
      <section className="charts-grid">
        <WeeklyAttendanceChart data={weeklyData} />
        <DepartmentBreakdown departments={departmentStats} />
      </section>

      <section className="panel-card">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">5-Week Attendance Rate vs. Target</h2>
            <p className="panel-subtitle">
              Comparing weekly campus attendance against the 90% benchmark
            </p>
          </div>
        </div>

        <div className="chart-container">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={MONTHLY_TREND_DATA}
              margin={{ top: 10, right: 16, left: -12, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="rgba(59, 130, 246, 0.12)"
                vertical={false}
              />
              <XAxis
                dataKey="week"
                stroke="#64748b"
                tick={{ fill: '#94a3b8', fontSize: 12 }}
              />
              <YAxis
                domain={[84, 96]}
                unit="%"
                stroke="#64748b"
                tick={{ fill: '#94a3b8', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<TrendTooltip />} />
              <Legend wrapperStyle={{ fontSize: '12px', color: '#94a3b8' }} />
              <Line
                type="monotone"
                dataKey="rate"
                name="Observed Rate"
                stroke="#38bdf8"
                strokeWidth={3}
                dot={{ r: 4, fill: '#38bdf8' }}
              />
              <Line
                type="monotone"
                dataKey="target"
                name="Target (90%)"
                stroke="#3b82f6"
                strokeDasharray="5 5"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>
    </>
  );
}
