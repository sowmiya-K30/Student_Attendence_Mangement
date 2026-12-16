import React, { useState } from 'react';

const STATUS_FILTERS = ['All', 'Present', 'Late', 'Absent'];

export default function RecentAttendanceTable({
  records,
  title = 'Recent Attendance',
  subtitle = 'Latest student check-in logs across active courses',
  allowStatusUpdate = false,
  onUpdateStatus,
}) {
  const [statusFilter, setStatusFilter] = useState('All');
  const [departmentFilter, setDepartmentFilter] = useState('All');

  const departments = [
    'All',
    ...Array.from(new Set(records.map((r) => r.department))),
  ];

  const filteredRecords = records.filter((record) => {
    const matchesStatus =
      statusFilter === 'All' || record.status === statusFilter;
    const matchesDept =
      departmentFilter === 'All' || record.department === departmentFilter;
    return matchesStatus && matchesDept;
  });

  return (
    <section className="panel-card">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">{title}</h2>
          <p className="panel-subtitle">{subtitle}</p>
        </div>

        <div className="table-controls">
          <select
            className="select-control"
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            aria-label="Filter by department"
          >
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept === 'All' ? 'All Departments' : dept}
              </option>
            ))}
          </select>

          <div className="pill-group" role="group" aria-label="Filter by status">
            {STATUS_FILTERS.map((status) => (
              <button
                key={status}
                type="button"
                className={`pill-btn ${statusFilter === status ? 'active' : ''}`}
                onClick={() => setStatusFilter(status)}
              >
                {status}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th>Student</th>
              <th>Student ID</th>
              <th>Department</th>
              <th>Course</th>
              <th>Check-in</th>
              <th>Status</th>
              {allowStatusUpdate ? <th>Quick Action</th> : null}
            </tr>
          </thead>
          <tbody>
            {filteredRecords.length === 0 ? (
              <tr>
                <td
                  colSpan={allowStatusUpdate ? 7 : 6}
                  className="empty-state"
                >
                  No attendance records match your current search or filters.
                </td>
              </tr>
            ) : (
              filteredRecords.map((record) => (
                <tr key={record.id}>
                  <td>
                    <div className="student-cell">
                      <div className="student-avatar">{record.initials}</div>
                      <div>
                        <span className="student-name">{record.name}</span>
                        <span className="student-email">{record.email}</span>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className="mono-id">{record.studentId}</span>
                  </td>
                  <td>{record.department}</td>
                  <td>{record.course}</td>
                  <td>{record.checkInTime}</td>
                  <td>
                    <span
                      className={`status-badge ${record.status.toLowerCase()}`}
                    >
                      <span className="status-dot" />
                      {record.status}
                    </span>
                  </td>
                  {allowStatusUpdate && onUpdateStatus ? (
                    <td>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        {['Present', 'Late', 'Absent'].map((nextStatus) => (
                          <button
                            key={nextStatus}
                            type="button"
                            className="btn-ghost"
                            style={
                              record.status === nextStatus
                                ? {
                                    borderColor: '#3b82f6',
                                    color: '#ffffff',
                                    background: 'rgba(59, 130, 246, 0.2)',
                                  }
                                : undefined
                            }
                            onClick={() => onUpdateStatus(record.id, nextStatus)}
                          >
                            {nextStatus}
                          </button>
                        ))}
                      </div>
                    </td>
                  ) : null}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
