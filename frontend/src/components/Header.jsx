import React from 'react';
import { Menu, Search, CalendarDays } from 'lucide-react';

const VIEW_META = {
  dashboard: {
    title: 'Attendance Dashboard',
    subtitle: 'Real-time overview of campus attendance & daily participation',
  },
  students: {
    title: 'Student Directory',
    subtitle: 'Enrolled students, departments, and individual attendance standing',
  },
  attendance: {
    title: 'Daily Attendance Register',
    subtitle: 'Review and update sample check-in statuses for today',
  },
  analytics: {
    title: 'Attendance Analytics',
    subtitle: 'Weekly participation trends and departmental benchmarks',
  },
  reports: {
    title: 'Attendance Reports',
    subtitle: 'Generate and download formatted attendance summaries',
  },
};

export default function Header({
  activeView,
  searchQuery,
  onSearchChange,
  onOpenMenu,
}) {
  const meta = VIEW_META[activeView] || VIEW_META.dashboard;

  return (
    <header className="top-header">
      <div className="header-left">
        <button
          type="button"
          className="menu-toggle-btn"
          onClick={onOpenMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>
        <div>
          <h1 className="page-title">{meta.title}</h1>
          <p className="page-subtitle">{meta.subtitle}</p>
        </div>
      </div>

      <div className="header-right">
        <label className="search-box" aria-label="Search students">
          <Search size={16} color="#64748b" />
          <input
            type="text"
            placeholder="Search student or ID..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </label>

        <div className="date-pill">
          <CalendarDays size={15} color="#60a5fa" />
          <span>Mon, Dec 14, 2026</span>
        </div>

        <div className="admin-badge" title="Academic Coordinator">
          <div className="admin-avatar">AC</div>
          <span className="admin-name">Admin</span>
        </div>
      </div>
    </header>
  );
}
