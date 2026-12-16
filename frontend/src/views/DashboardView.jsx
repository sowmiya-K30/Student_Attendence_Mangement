import React from 'react';
import { Users, UserCheck, UserX, Percent } from 'lucide-react';
import StatCard from '../components/StatCard';
import WeeklyAttendanceChart from '../components/WeeklyAttendanceChart';
import DepartmentBreakdown from '../components/DepartmentBreakdown';
import RecentAttendanceTable from '../components/RecentAttendanceTable';

export default function DashboardView({
  metrics,
  records,
  weeklyData,
  departmentStats,
}) {
  return (
    <>
      <section className="kpi-grid" aria-label="Attendance summary metrics">
        <StatCard
          label="Total Students"
          value={metrics.totalStudents.toLocaleString()}
          icon={Users}
          accent="blue"
          trend="Enrolled"
          trendDirection="positive"
          caption="active roster"
        />
        <StatCard
          label="Present"
          value={metrics.presentCount.toLocaleString()}
          icon={UserCheck}
          accent="emerald"
          trend="Checked in"
          trendDirection="positive"
          caption="today's session"
        />
        <StatCard
          label="Absent"
          value={metrics.absentCount.toLocaleString()}
          icon={UserX}
          accent="rose"
          trend="Missed"
          trendDirection="negative"
          caption="recorded absent"
        />
        <StatCard
          label="Attendance Percentage"
          value={`${metrics.attendancePercentage}%`}
          icon={Percent}
          accent="cyan"
          trend={Number(metrics.attendancePercentage) >= 90 ? 'On Target' : 'Below 90%'}
          trendDirection={
            Number(metrics.attendancePercentage) >= 90 ? 'positive' : 'neutral'
          }
          caption="target: 90.0%"
        />
      </section>

      <section className="charts-grid">
        <WeeklyAttendanceChart data={weeklyData} />
        <DepartmentBreakdown departments={departmentStats} />
      </section>

      <RecentAttendanceTable records={records} />
    </>
  );
}
