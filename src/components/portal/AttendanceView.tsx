import { useMemo, useState } from 'react';
import { CheckCheck, Download } from 'lucide-react';
import {
  getFormattedToday,
  type AttendanceStatus,
  type StudentRecord,
  type UserRole,
} from '../../data/schoolStore';
import { downloadCsv } from '../../lib/csv';
import { StatusText } from './StatusText';

interface AttendanceViewProps {
  role: UserRole;
  students: StudentRecord[];
  activeStudentId: string;
  onUpdateStatus: (studentId: string, status: AttendanceStatus) => void;
  onMarkAllPresent: () => void;
}

const STATUS_OPTIONS: AttendanceStatus[] = ['Present', 'Absent', 'Late', 'Excused'];

export function AttendanceView({
  role,
  students,
  activeStudentId,
  onUpdateStatus,
  onMarkAllPresent,
}: AttendanceViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | AttendanceStatus>('All');

  const canEdit = role === 'admin';
  const activeStudent = students.find((s) => s.id === activeStudentId) ?? students[0];
  const todayLabel = getFormattedToday();

  const counts = useMemo(() => {
    const map = { Present: 0, Absent: 0, Late: 0, Excused: 0 };
    students.forEach((s) => {
      map[s.todayStatus] += 1;
    });
    return map;
  }, [students]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      const matchesStatus = statusFilter === 'All' || s.todayStatus === statusFilter;
      const matchesSearch =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.parentName.toLowerCase().includes(q) ||
        String(s.rollNo).includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [students, search, statusFilter]);

  const handleExportCsv = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    downloadCsv(
      `attendance-register-${stamp}.csv`,
      ['Roll No', 'Student', 'Section', 'Guardian', 'Term %', 'Today Status'],
      students.map((s) => [
        s.rollNo,
        s.name,
        s.section,
        s.parentName,
        `${s.attendanceHistoryPct}%`,
        s.todayStatus,
      ])
    );
  };

  if (!canEdit) {
    if (!activeStudent) {
      return (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <h1 className="font-display text-xl font-bold text-slate-900">Attendance Record</h1>
          <p className="mt-2 text-sm text-slate-500">
            No student profile is linked to this account yet. Please ask your school admin to enroll your Gmail address.
          </p>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Attendance Record — {activeStudent.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Grade {activeStudent.section} · Roll {String(activeStudent.rollNo).padStart(2, '0')} · Updates live when the teacher marks the register.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-5">
            <p className="text-xs font-medium text-emerald-800">Today’s Status</p>
            <div className="mt-2">
              <StatusText status={activeStudent.todayStatus} />
            </div>
            <p className="mt-2 text-xs text-slate-600">{todayLabel}</p>
          </div>
          <div className="rounded-xl border border-sky-200 bg-gradient-to-br from-sky-50 to-white p-5">
            <p className="text-xs font-medium text-sky-800">Term Attendance</p>
            <p className="mt-1 font-mono-tabular text-2xl font-bold text-sky-900">
              {activeStudent.attendanceHistoryPct.toFixed(1)}%
            </p>
            <p className="mt-1 text-xs text-slate-600">Minimum required: 75.0%</p>
          </div>
          <div className="rounded-xl border border-indigo-200 bg-gradient-to-br from-indigo-50 to-white p-5">
            <p className="text-xs font-medium text-indigo-800">Guardian Contact</p>
            <p className="mt-1 text-base font-semibold text-slate-900">
              {activeStudent.parentName}
            </p>
            <p className="mt-1 text-xs text-slate-600">Alerts synced in Messages</p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-700">Term Progress</span>
            <span className="font-mono-tabular text-sm font-bold text-emerald-700">
              {activeStudent.attendanceHistoryPct.toFixed(1)}%
            </span>
          </div>
          <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
              style={{
                width: `${Math.min(100, Math.max(0, activeStudent.attendanceHistoryPct))}%`,
              }}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Daily Attendance Register
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {todayLabel} · Changes sync immediately to Student and Parent portals.
          </p>
        </div>

        {students.length > 0 && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onMarkAllPresent}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
            >
              <CheckCheck className="h-4 w-4" aria-hidden="true" />
              Mark All Present
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 whitespace-nowrap cursor-pointer"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Export CSV
            </button>
          </div>
        )}
      </div>

      {/* Colorful Live Tally Row */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-4">
          <p className="text-xs font-medium text-emerald-800">Present</p>
          <p className="mt-1 font-mono-tabular text-2xl font-bold text-emerald-700">
            {counts.Present}
          </p>
        </div>
        <div className="rounded-xl border border-rose-200 bg-gradient-to-br from-rose-50 to-white p-4">
          <p className="text-xs font-medium text-rose-800">Absent</p>
          <p className="mt-1 font-mono-tabular text-2xl font-bold text-rose-700">
            {counts.Absent}
          </p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-4">
          <p className="text-xs font-medium text-amber-800">Late</p>
          <p className="mt-1 font-mono-tabular text-2xl font-bold text-amber-700">
            {counts.Late}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-4">
          <p className="text-xs font-medium text-slate-600">Excused</p>
          <p className="mt-1 font-mono-tabular text-2xl font-bold text-slate-800">
            {counts.Excused}
          </p>
        </div>
      </div>

      {/* Table + Filters */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 overflow-x-auto max-w-full">
            {(['All', ...STATUS_OPTIONS] as const).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setStatusFilter(opt)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  statusFilter === opt
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student or roll no..."
            aria-label="Search attendance register"
            className="w-full sm:w-64 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm focus:border-indigo-600 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="overflow-x-auto">
          {filtered.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              {students.length === 0
                ? 'No students enrolled yet. Add students in Manage Users.'
                : 'No students match this filter.'}
            </p>
          ) : (
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="px-5 py-2.5">Roll</th>
                  <th className="px-3 py-2.5">Student</th>
                  <th className="px-3 py-2.5">Guardian</th>
                  <th className="px-3 py-2.5 text-right">Term %</th>
                  <th className="px-5 py-2.5 text-right">Mark Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((stu) => (
                  <tr key={stu.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-mono-tabular text-xs text-slate-500">
                      {String(stu.rollNo).padStart(2, '0')}
                    </td>
                    <td className="px-3 py-3 font-semibold text-slate-900">{stu.name}</td>
                    <td className="px-3 py-3 text-slate-600">{stu.parentName}</td>
                    <td className="px-3 py-3 text-right font-mono-tabular text-slate-700">
                      {stu.attendanceHistoryPct.toFixed(1)}%
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-0.5">
                        {STATUS_OPTIONS.map((status) => {
                          const active = stu.todayStatus === status;
                          let activeStyle = 'bg-white text-slate-900 shadow-xs';
                          if (active && status === 'Present') activeStyle = 'bg-emerald-600 text-white';
                          if (active && status === 'Absent') activeStyle = 'bg-rose-600 text-white';
                          if (active && status === 'Late') activeStyle = 'bg-amber-500 text-white';
                          if (active && status === 'Excused') activeStyle = 'bg-slate-700 text-white';
                          return (
                            <button
                              key={status}
                              type="button"
                              onClick={() => onUpdateStatus(stu.id, status)}
                              aria-pressed={active}
                              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                                active ? activeStyle : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              {status}
                            </button>
                          );
                        })}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
