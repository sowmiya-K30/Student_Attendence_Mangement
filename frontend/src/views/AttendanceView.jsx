import React, { useState } from 'react';
import { UserCheck, Clock, UserX, Radio } from 'lucide-react';
import StatCard from '../components/StatCard';
import RecentAttendanceTable from '../components/RecentAttendanceTable';

export default function AttendanceView({
  records,
  onUpdateStatus,
  apiStatus,
}) {
  const [useKafkaStream, setUseKafkaStream] = useState(false);
  const [banner, setBanner] = useState(null);

  const presentSample = records.filter((r) => r.status === 'Present').length;
  const lateSample = records.filter((r) => r.status === 'Late').length;
  const absentSample = records.filter((r) => r.status === 'Absent').length;

  const handleStatusClick = async (recordId, nextStatus) => {
    setBanner(null);
    try {
      const msg = await onUpdateStatus(recordId, nextStatus, useKafkaStream);
      if (msg) {
        setBanner({ type: 'success', text: msg });
      }
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    }
  };

  return (
    <>
      <section className="cards-grid-3" aria-label="Session totals">
        <StatCard
          label="Present"
          value={presentSample}
          icon={UserCheck}
          accent="emerald"
          trend="On time"
          trendDirection="positive"
          caption="in current register"
        />
        <StatCard
          label="Late Arrivals"
          value={lateSample}
          icon={Clock}
          accent="cyan"
          trend="Grace window"
          trendDirection="neutral"
          caption="after 09:05 AM"
        />
        <StatCard
          label="Absent"
          value={absentSample}
          icon={UserX}
          accent="rose"
          trend="Needs review"
          trendDirection="negative"
          caption="no check-in logged"
        />
      </section>

      {apiStatus === 'live' ? (
        <div
          className="panel-card"
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            padding: '14px 20px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Radio size={18} color={useKafkaStream ? '#38bdf8' : '#64748b'} />
            <div>
              <strong style={{ fontSize: '0.88rem', color: '#f1f5f9' }}>
                Delivery Mode:{' '}
                {useKafkaStream
                  ? 'Apache Kafka Stream (/api/attendance/stream)'
                  : 'Direct MySQL Save (/api/attendance)'}
              </strong>
              <p className="panel-subtitle">
                Switch to Kafka Stream when your Kafka broker & consumer are
                running.
              </p>
            </div>
          </div>

          <div className="pill-group">
            <button
              type="button"
              className={`pill-btn ${!useKafkaStream ? 'active' : ''}`}
              onClick={() => setUseKafkaStream(false)}
            >
              Direct MySQL
            </button>
            <button
              type="button"
              className={`pill-btn ${useKafkaStream ? 'active' : ''}`}
              onClick={() => setUseKafkaStream(true)}
            >
              Kafka Stream
            </button>
          </div>
        </div>
      ) : null}

      {banner ? (
        <div
          style={{
            padding: '10px 14px',
            borderRadius: '10px',
            fontSize: '0.84rem',
            background:
              banner.type === 'error'
                ? 'rgba(244, 63, 94, 0.14)'
                : 'rgba(16, 185, 129, 0.14)',
            color: banner.type === 'error' ? '#fda4af' : '#6ee7b7',
            border: `1px solid ${
              banner.type === 'error'
                ? 'rgba(244, 63, 94, 0.35)'
                : 'rgba(16, 185, 129, 0.35)'
            }`,
          }}
        >
          {banner.text}
        </div>
      ) : null}

      <RecentAttendanceTable
        records={records}
        title="Interactive Attendance Register"
        subtitle="Click any quick action button to update attendance status"
        allowStatusUpdate
        onUpdateStatus={handleStatusClick}
      />
    </>
  );
}
