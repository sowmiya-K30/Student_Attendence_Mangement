import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

export default function StatCard({
  label,
  value,
  icon: Icon,
  accent = 'blue',
  trend,
  trendDirection = 'positive',
  caption,
}) {
  return (
    <article
      className="stat-card"
      style={{
        '--card-accent':
          accent === 'emerald'
            ? '#10b981'
            : accent === 'rose'
              ? '#f43f5e'
              : accent === 'cyan'
                ? '#38bdf8'
                : '#3b82f6',
      }}
    >
      <div className="stat-card-top">
        <span className="stat-label">{label}</span>
        <div className={`stat-icon-wrap ${accent}`}>
          {Icon ? <Icon size={20} /> : null}
        </div>
      </div>

      <div className="stat-value">{value}</div>

      <div className="stat-footer">
        {trend ? (
          <span className={`trend-pill ${trendDirection}`}>
            {trendDirection === 'positive' && <TrendingUp size={13} />}
            {trendDirection === 'negative' && <TrendingDown size={13} />}
            {trend}
          </span>
        ) : (
          <span />
        )}
        {caption ? <span className="stat-caption">{caption}</span> : null}
      </div>
    </article>
  );
}
