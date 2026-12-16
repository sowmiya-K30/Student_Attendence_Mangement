import React, { useState } from 'react';
import { Download, FileSpreadsheet, FolderSync } from 'lucide-react';
import { SUMMARY_REPORTS } from '../data/mockData';

function exportRecordsToCsv(records, filename) {
  const headers = [
    'Student ID',
    'Name',
    'Email',
    'Department',
    'Course',
    'Date',
    'Check-in Time',
    'Status',
    'Attendance Rate (%)',
  ];

  const rows = records.map((r) => [
    r.studentId,
    r.name,
    r.email,
    r.department,
    r.course,
    r.date,
    r.checkInTime,
    r.status,
    r.attendanceRate ?? '',
  ]);

  const csvContent = [headers, ...rows]
    .map((row) =>
      row.map((val) => `"${String(val).replace(/"/g, '""')}"`).join(',')
    )
    .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function ReportsView({
  records,
  apiStatus,
  onExportBackendSpreadsheets,
}) {
  const [syncMessage, setSyncMessage] = useState(null);
  const [syncing, setSyncing] = useState(false);

  const handleDownload = (report) => {
    const filtered =
      report.id === 'rep-risk'
        ? records.filter((r) => (r.attendanceRate ?? 100) < 85)
        : records;
    exportRecordsToCsv(filtered, `${report.id}-export.csv`);
  };

  const handleSyncProjectFolder = async () => {
    setSyncing(true);
    setSyncMessage(null);
    try {
      const result = await onExportBackendSpreadsheets();
      setSyncMessage({
        type: 'success',
        text: `Spreadsheets updated inside ${result.export.spreadsheet_dir}`,
      });
    } catch (err) {
      setSyncMessage({ type: 'error', text: err.message });
    } finally {
      setSyncing(false);
    }
  };

  return (
    <>
      <section
        className="panel-card"
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h2 className="panel-title">Project Spreadsheets Sync</h2>
          <p className="panel-subtitle">
            {apiStatus === 'live'
              ? 'Save live MySQL records directly into Student_Attendance_System/spreadsheets/'
              : 'Start the Flask backend to sync live MySQL data into the project spreadsheets/ folder.'}
          </p>
        </div>

        <button
          type="button"
          className="btn-primary"
          disabled={apiStatus !== 'live' || syncing}
          onClick={handleSyncProjectFolder}
          style={apiStatus !== 'live' ? { opacity: 0.55, cursor: 'not-allowed' } : undefined}
        >
          <FolderSync size={16} />
          {syncing ? 'Syncing...' : 'Sync spreadsheets/ Folder'}
        </button>
      </section>

      {syncMessage ? (
        <div
          style={{
            padding: '10px 14px',
            borderRadius: '10px',
            fontSize: '0.84rem',
            background:
              syncMessage.type === 'error'
                ? 'rgba(244, 63, 94, 0.14)'
                : 'rgba(16, 185, 129, 0.14)',
            color: syncMessage.type === 'error' ? '#fda4af' : '#6ee7b7',
            border: `1px solid ${
              syncMessage.type === 'error'
                ? 'rgba(244, 63, 94, 0.35)'
                : 'rgba(16, 185, 129, 0.35)'
            }`,
          }}
        >
          {syncMessage.text}
        </div>
      ) : null}

      <section className="cards-grid-3">
        {SUMMARY_REPORTS.map((report) => (
          <article key={report.id} className="report-card">
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '12px',
                }}
              >
                <div className="stat-icon-wrap blue">
                  <FileSpreadsheet size={20} />
                </div>
                <span className="trend-pill neutral">{report.category}</span>
              </div>

              <h2 className="panel-title" style={{ marginBottom: '6px' }}>
                {report.title}
              </h2>
              <p className="panel-subtitle">{report.description}</p>
            </div>

            <div>
              <div className="report-meta" style={{ marginBottom: '14px' }}>
                <span>Period: {report.period}</span>
                <span>{records.length} current rows</span>
              </div>

              <button
                type="button"
                className="btn-primary"
                style={{ width: '100%', justifyContent: 'center' }}
                onClick={() => handleDownload(report)}
              >
                <Download size={16} />
                Download CSV
              </button>
            </div>
          </article>
        ))}
      </section>
    </>
  );
}
