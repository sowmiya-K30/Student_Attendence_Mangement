import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import DashboardView from './views/DashboardView';
import StudentsView from './views/StudentsView';
import AttendanceView from './views/AttendanceView';
import AnalyticsView from './views/AnalyticsView';
import ReportsView from './views/ReportsView';
import {
  INITIAL_ATTENDANCE_RECORDS,
  CAMPUS_TOTAL_STUDENTS,
  BASE_PRESENT_COUNT,
  BASE_ABSENT_COUNT,
  WEEKLY_ATTENDANCE_DATA,
  DEPARTMENT_ATTENDANCE,
} from './data/mockData';
import {
  fetchDashboard,
  fetchStudents,
  fetchAttendance,
  createStudent,
  markAttendance,
  exportSpreadsheets,
} from './api/client';

function getInitials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('') || 'ST';
}

function formatDayLabel(isoDate) {
  if (!isoDate) return '';
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-US', { weekday: 'short' });
}

export default function App() {
  const [activeView, setActiveView] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [apiStatus, setApiStatus] = useState('offline');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [records, setRecords] = useState(INITIAL_ATTENDANCE_RECORDS);
  const [studentsRoster, setStudentsRoster] = useState(INITIAL_ATTENDANCE_RECORDS);
  const [weeklyData, setWeeklyData] = useState(WEEKLY_ATTENDANCE_DATA);
  const [departmentStats, setDepartmentStats] = useState(DEPARTMENT_ATTENDANCE);
  const [liveMetrics, setLiveMetrics] = useState(null);

  const loadFromBackend = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const [dashRes, studentsRes, attendanceRes] = await Promise.all([
        fetchDashboard(),
        fetchStudents(),
        fetchAttendance(),
      ]);

      const rawAttendance = attendanceRes.attendance || [];
      const rawStudents = studentsRes.students || [];

      // Compute per-student overall attendance percentage from loaded attendance logs
      const statsByStudentId = {};
      for (const row of rawAttendance) {
        if (!statsByStudentId[row.student_id]) {
          statsByStudentId[row.student_id] = { total: 0, attended: 0, latest: row };
        }
        statsByStudentId[row.student_id].total += 1;
        if (row.status === 'Present' || row.status === 'Late') {
          statsByStudentId[row.student_id].attended += 1;
        }
      }

      const mappedRoster = rawStudents.map((stu) => {
        const st = statsByStudentId[stu.id];
        const rate =
          st && st.total > 0 ? Math.round((st.attended / st.total) * 100) : 100;
        const latest = st?.latest;
        return {
          id: stu.id,
          studentDbId: stu.id,
          studentId: stu.student_code,
          name: stu.name,
          email: stu.email,
          initials: getInitials(stu.name),
          department: stu.department,
          course: stu.course || '—',
          date: latest?.attendance_date || dashRes.date,
          checkInTime: latest?.check_in_time || '—',
          status: latest?.status || 'Present',
          attendanceRate: rate,
        };
      });

      const mappedAttendance = rawAttendance.map((row) => {
        const st = statsByStudentId[row.student_id];
        const rate =
          st && st.total > 0 ? Math.round((st.attended / st.total) * 100) : 100;
        return {
          id: row.id,
          studentDbId: row.student_id,
          studentId: row.student_code,
          name: row.name,
          email: row.email,
          initials: getInitials(row.name),
          department: row.department,
          course: row.course || '—',
          date: row.attendance_date,
          checkInTime: row.check_in_time || '—',
          status: row.status,
          attendanceRate: rate,
        };
      });

      // Build department breakdown from live roster
      const deptMap = {};
      for (const stu of mappedRoster) {
        if (!deptMap[stu.department]) {
          deptMap[stu.department] = { name: stu.department, enrolled: 0, present: 0 };
        }
        deptMap[stu.department].enrolled += 1;
        if (stu.status !== 'Absent') {
          deptMap[stu.department].present += 1;
        }
      }
      const computedDepartments = Object.values(deptMap).map((d) => ({
        ...d,
        rate: d.enrolled > 0 ? Number(((d.present / d.enrolled) * 100).toFixed(1)) : 0,
      }));

      const mappedWeekly = (dashRes.weekly_attendance || []).map((w) => {
        const totalForDay = Number(w.present || 0) + Number(w.absent || 0);
        return {
          day: formatDayLabel(w.attendance_date),
          present: Number(w.present || 0),
          absent: Number(w.absent || 0),
          rate:
            totalForDay > 0
              ? Number(((Number(w.present || 0) / totalForDay) * 100).toFixed(1))
              : 0,
        };
      });

      setLiveMetrics({
        totalStudents: dashRes.total_students ?? mappedRoster.length,
        presentCount: dashRes.present ?? 0,
        absentCount: dashRes.absent ?? 0,
        attendancePercentage: Number(dashRes.attendance_percentage ?? 0).toFixed(1),
      });
      setStudentsRoster(mappedRoster);
      setRecords(mappedAttendance.length > 0 ? mappedAttendance : mappedRoster);
      if (mappedWeekly.length > 0) setWeeklyData(mappedWeekly);
      if (computedDepartments.length > 0) setDepartmentStats(computedDepartments);
      setApiStatus('live');
    } catch {
      // Keep clean sample preview data when backend is offline
      setApiStatus('offline');
      setLiveMetrics(null);
      setRecords(INITIAL_ATTENDANCE_RECORDS);
      setStudentsRoster(INITIAL_ATTENDANCE_RECORDS);
      setWeeklyData(WEEKLY_ATTENDANCE_DATA);
      setDepartmentStats(DEPARTMENT_ATTENDANCE);
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadFromBackend();
  }, [loadFromBackend]);

  const filterList = useCallback(
    (list) => {
      const query = searchQuery.trim().toLowerCase();
      if (!query) return list;
      return list.filter(
        (r) =>
          r.name.toLowerCase().includes(query) ||
          r.studentId.toLowerCase().includes(query) ||
          r.department.toLowerCase().includes(query) ||
          (r.course || '').toLowerCase().includes(query)
      );
    },
    [searchQuery]
  );

  const filteredRecords = useMemo(() => filterList(records), [filterList, records]);
  const filteredRoster = useMemo(
    () => filterList(studentsRoster),
    [filterList, studentsRoster]
  );

  const metrics = useMemo(() => {
    if (liveMetrics) return liveMetrics;

    const initialPresentLike = INITIAL_ATTENDANCE_RECORDS.filter(
      (r) => r.status !== 'Absent'
    ).length;
    const currentPresentLike = records.filter((r) => r.status !== 'Absent').length;
    const delta = currentPresentLike - initialPresentLike;

    const presentCount = BASE_PRESENT_COUNT + delta;
    const absentCount = BASE_ABSENT_COUNT - delta;
    const attendancePercentage = (
      (presentCount / CAMPUS_TOTAL_STUDENTS) *
      100
    ).toFixed(1);

    return {
      totalStudents: CAMPUS_TOTAL_STUDENTS,
      presentCount,
      absentCount,
      attendancePercentage,
    };
  }, [liveMetrics, records]);

  const handleAddStudent = async (payload) => {
    if (apiStatus === 'live') {
      await createStudent(payload);
      await loadFromBackend();
      return;
    }

    const newEntry = {
      id: Date.now(),
      studentId: payload.student_code,
      name: payload.name,
      email: payload.email,
      initials: getInitials(payload.name),
      department: payload.department,
      course: payload.course || '—',
      date: new Date().toISOString().slice(0, 10),
      checkInTime: '09:00 AM',
      status: 'Present',
      attendanceRate: 100,
    };
    setStudentsRoster((prev) => [newEntry, ...prev]);
    setRecords((prev) => [newEntry, ...prev]);
  };

  const handleUpdateStatus = async (recordId, nextStatus, useKafkaStream = false) => {
    if (apiStatus === 'live') {
      const target = records.find((r) => r.id === recordId);
      if (!target) return null;

      const res = await markAttendance(
        {
          student_id: target.studentDbId || target.id,
          status: nextStatus,
          attendance_date: target.date,
          remarks: useKafkaStream ? 'Streamed from UI' : 'Updated from UI',
        },
        useKafkaStream
      );

      if (!useKafkaStream) {
        await loadFromBackend();
      }
      return res.message || `Updated ${target.name} to ${nextStatus}`;
    }

    setRecords((prev) =>
      prev.map((item) => {
        if (item.id !== recordId) return item;
        return {
          ...item,
          status: nextStatus,
          checkInTime:
            nextStatus === 'Absent'
              ? '—'
              : item.checkInTime === '—'
                ? '09:04 AM'
                : item.checkInTime,
        };
      })
    );
    return `Updated preview record to ${nextStatus}`;
  };

  return (
    <div className="app-shell">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        apiStatus={apiStatus}
        onRefresh={loadFromBackend}
        isRefreshing={isRefreshing}
      />

      <div className="main-wrapper">
        <Header
          activeView={activeView}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenMenu={() => setSidebarOpen(true)}
        />

        <main className="page-content">
          {activeView === 'dashboard' && (
            <DashboardView
              metrics={metrics}
              records={filteredRecords}
              weeklyData={weeklyData}
              departmentStats={departmentStats}
            />
          )}
          {activeView === 'students' && (
            <StudentsView
              records={filteredRoster}
              onAddStudent={handleAddStudent}
            />
          )}
          {activeView === 'attendance' && (
            <AttendanceView
              records={filteredRecords}
              onUpdateStatus={handleUpdateStatus}
              apiStatus={apiStatus}
            />
          )}
          {activeView === 'analytics' && (
            <AnalyticsView
              weeklyData={weeklyData}
              departmentStats={departmentStats}
            />
          )}
          {activeView === 'reports' && (
            <ReportsView
              records={filteredRecords}
              apiStatus={apiStatus}
              onExportBackendSpreadsheets={exportSpreadsheets}
            />
          )}
        </main>
      </div>
    </div>
  );
}
