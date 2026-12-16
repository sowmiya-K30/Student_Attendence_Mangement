import React, { useState } from 'react';
import { UserPlus } from 'lucide-react';

const DEPARTMENTS = [
  'Computer Science',
  'Data Science & AI',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Business Analytics',
];

export default function StudentsView({ records, onAddStudent }) {
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [formData, setFormData] = useState({
    student_code: '',
    name: '',
    email: '',
    department: DEPARTMENTS[0],
    course: '',
  });

  const departments = [
    'All',
    ...Array.from(new Set(records.map((r) => r.department))),
  ];

  const filtered = records.filter(
    (r) => departmentFilter === 'All' || r.department === departmentFilter
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      await onAddStudent(formData);
      setFormData({
        student_code: '',
        name: '',
        email: '',
        department: DEPARTMENTS[0],
        course: '',
      });
      setShowForm(false);
      setFeedback({ type: 'success', text: 'Student added successfully.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="panel-card">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">Enrolled Students Roster</h2>
          <p className="panel-subtitle">
            Showing {filtered.length} student profiles with attendance standing
          </p>
        </div>

        <div className="table-controls">
          <select
            className="select-control"
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            aria-label="Filter students by department"
          >
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept === 'All' ? 'All Departments' : dept}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="btn-primary"
            onClick={() => setShowForm((prev) => !prev)}
          >
            <UserPlus size={16} />
            {showForm ? 'Close Form' : 'Add Student'}
          </button>
        </div>
      </div>

      {feedback ? (
        <div
          style={{
            padding: '10px 14px',
            borderRadius: '10px',
            fontSize: '0.84rem',
            background:
              feedback.type === 'error'
                ? 'rgba(244, 63, 94, 0.14)'
                : 'rgba(16, 185, 129, 0.14)',
            color: feedback.type === 'error' ? '#fda4af' : '#6ee7b7',
            border: `1px solid ${
              feedback.type === 'error'
                ? 'rgba(244, 63, 94, 0.35)'
                : 'rgba(16, 185, 129, 0.35)'
            }`,
          }}
        >
          {feedback.text}
        </div>
      ) : null}

      {showForm ? (
        <form
          onSubmit={handleSubmit}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '12px',
            padding: '16px',
            background: '#0b1326',
            border: '1px solid rgba(59, 130, 246, 0.2)',
            borderRadius: '12px',
          }}
        >
          <input
            required
            className="select-control"
            placeholder="Student Code (e.g. STU-2026-201)"
            value={formData.student_code}
            onChange={(e) =>
              setFormData({ ...formData, student_code: e.target.value })
            }
          />
          <input
            required
            className="select-control"
            placeholder="Full Name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          />
          <input
            required
            type="email"
            className="select-control"
            placeholder="Email address"
            value={formData.email}
            onChange={(e) =>
              setFormData({ ...formData, email: e.target.value })
            }
          />
          <select
            className="select-control"
            value={formData.department}
            onChange={(e) =>
              setFormData({ ...formData, department: e.target.value })
            }
          >
            {DEPARTMENTS.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
          <input
            className="select-control"
            placeholder="Course (e.g. CS-301)"
            value={formData.course}
            onChange={(e) =>
              setFormData({ ...formData, course: e.target.value })
            }
          />
          <button
            type="submit"
            className="btn-primary"
            disabled={submitting}
            style={{ justifyContent: 'center' }}
          >
            {submitting ? 'Saving...' : 'Save Student'}
          </button>
        </form>
      ) : null}

      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th>Student</th>
              <th>Student ID</th>
              <th>Department</th>
              <th>Primary Course</th>
              <th>Overall Rate</th>
              <th>Standing</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="empty-state">
                  No students match your current search or department filter.
                </td>
              </tr>
            ) : (
              filtered.map((student) => {
                const rate = student.attendanceRate ?? 100;
                const standing =
                  rate >= 90
                    ? { label: 'Good Standing', cls: 'present' }
                    : rate >= 85
                      ? { label: 'Monitor', cls: 'late' }
                      : { label: 'At Risk', cls: 'absent' };

                return (
                  <tr key={student.id}>
                    <td>
                      <div className="student-cell">
                        <div className="student-avatar">{student.initials}</div>
                        <div>
                          <span className="student-name">{student.name}</span>
                          <span className="student-email">{student.email}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="mono-id">{student.studentId}</span>
                    </td>
                    <td>{student.department}</td>
                    <td>{student.course || '—'}</td>
                    <td>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          minWidth: '130px',
                        }}
                      >
                        <div className="progress-track" style={{ flex: 1 }}>
                          <div
                            className="progress-fill"
                            style={{ width: `${rate}%` }}
                          />
                        </div>
                        <span style={{ fontWeight: 600, color: '#f1f5f9' }}>
                          {rate}%
                        </span>
                      </div>
                    </td>
                    <td>
                      <span className={`status-badge ${standing.cls}`}>
                        <span className="status-dot" />
                        {standing.label}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
