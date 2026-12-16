import React from 'react';
import {
  LayoutDashboard,
  Users,
  ClipboardCheck,
  BarChart3,
  FileSpreadsheet,
  GraduationCap,
  X,
  RefreshCw,
} from 'lucide-react';
import { NAV_ITEMS } from '../data/mockData';

const ICON_MAP = {
  dashboard: LayoutDashboard,
  students: Users,
  attendance: ClipboardCheck,
  analytics: BarChart3,
  reports: FileSpreadsheet,
};

export default function Sidebar({
  activeView,
  onSelectView,
  isOpen,
  onClose,
  apiStatus = 'offline',
  onRefresh,
  isRefreshing = false,
}) {
  const isLive = apiStatus === 'live';

  return (
    <>
      <div
        className={`sidebar-backdrop ${isOpen ? 'open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
        <div>
          <div className="sidebar-brand">
            <div className="brand-lockup">
              <div className="brand-logo">
                <GraduationCap size={22} />
              </div>
              <div>
                <div className="brand-title">EduPulse</div>
                <div className="brand-subtitle">Attendance Monitor</div>
              </div>
            </div>

            <button
              type="button"
              className="sidebar-close-btn"
              onClick={onClose}
              aria-label="Close navigation menu"
            >
              <X size={20} />
            </button>
          </div>

          <nav className="sidebar-nav" aria-label="Main navigation">
            <span className="nav-section-label">Navigation</span>
            {NAV_ITEMS.map((item) => {
              const Icon = ICON_MAP[item.id] || LayoutDashboard;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => {
                    onSelectView(item.id);
                    onClose();
                  }}
                >
                  <Icon size={18} className="nav-icon" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="status-card">
            <div
              className="status-card-header"
              style={{ justifyContent: 'space-between' }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <span
                  className="pulse-dot"
                  style={{
                    background: isLive ? '#10b981' : '#38bdf8',
                    boxShadow: isLive
                      ? '0 0 0 4px rgba(16, 185, 129, 0.2)'
                      : '0 0 0 4px rgba(56, 189, 248, 0.18)',
                  }}
                />
                <span>{isLive ? 'Flask + MySQL Live' : 'Sample Fallback'}</span>
              </span>

              {onRefresh ? (
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={onRefresh}
                  title="Refresh from Flask API"
                  style={{ padding: '4px 7px' }}
                >
                  <RefreshCw size={13} />
                </button>
              ) : null}
            </div>
            <p className="status-card-text">
              {isLive
                ? 'Connected to Flask REST API on port 5000.'
                : 'Backend offline — showing local sample data. Start Flask app.py to sync live.'}
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
