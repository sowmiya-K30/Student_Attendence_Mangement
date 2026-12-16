import React from 'react';

export default function DepartmentBreakdown({ departments }) {
  return (
    <section className="panel-card">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">Department Breakdown</h2>
          <p className="panel-subtitle">Today&apos;s presence rate by faculty</p>
        </div>
      </div>

      <div className="dept-list">
        {departments.map((dept) => (
          <div key={dept.name} className="dept-item">
            <div className="dept-row-top">
              <span className="dept-name">{dept.name}</span>
              <div>
                <span className="dept-meta">
                  {dept.present}/{dept.enrolled}
                </span>
                <span className="dept-rate">{dept.rate}%</span>
              </div>
            </div>
            <div className="progress-track">
              <div
                className="progress-fill"
                style={{ width: `${dept.rate}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
