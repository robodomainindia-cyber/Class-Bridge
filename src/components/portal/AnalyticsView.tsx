import {
  Award,
  BookMarked,
  Bus,
  CheckSquare,
  CreditCard,
  TrendingUp,
} from 'lucide-react';
import {
  SUBJECTS,
  getGradeLetter,
  getStudentAverage,
  type SchoolState,
  type UserRole,
} from '../../data/schoolStore';

interface AnalyticsViewProps {
  role: UserRole;
  state: SchoolState;
}

const SUBJECT_BAR_COLORS: Record<string, { bar: string; text: string; bg: string }> = {
  Mathematics: { bar: 'bg-indigo-600', text: 'text-indigo-700', bg: 'bg-indigo-50' },
  Physics: { bar: 'bg-sky-600', text: 'text-sky-700', bg: 'bg-sky-50' },
  Chemistry: { bar: 'bg-teal-600', text: 'text-teal-700', bg: 'bg-teal-50' },
  English: { bar: 'bg-violet-600', text: 'text-violet-700', bg: 'bg-violet-50' },
  'Computer Science': { bar: 'bg-emerald-600', text: 'text-emerald-700', bg: 'bg-emerald-50' },
  History: { bar: 'bg-amber-500', text: 'text-amber-700', bg: 'bg-amber-50' },
};

export function AnalyticsView({ role, state }: AnalyticsViewProps) {
  const totalStudents = state.students.length;
  const present = state.students.filter((s) => s.todayStatus === 'Present').length;
  const late = state.students.filter((s) => s.todayStatus === 'Late').length;
  const absent = state.students.filter((s) => s.todayStatus === 'Absent').length;
  const excused = state.students.filter((s) => s.todayStatus === 'Excused').length;

  const attendancePct = totalStudents
    ? Math.round((present / totalStudents) * 1000) / 10
    : 0;

  const subjectAverages = SUBJECTS.map((subject) => {
    if (!totalStudents) return { subject, avg: 0 };
    const total = state.students.reduce((sum, s) => sum + (s.marks[subject] ?? 0), 0);
    return {
      subject,
      avg: Math.round((total / totalStudents) * 10) / 10,
    };
  });

  const overallAvg = totalStudents
    ? Math.round(
        (state.students.reduce((sum, s) => sum + getStudentAverage(s), 0) /
          totalStudents) *
          10
      ) / 10
    : 0;

  const topStudents = [...state.students]
    .sort((a, b) => getStudentAverage(b) - getStudentAverage(a))
    .slice(0, 5);

  const paidFees = state.fees
    .filter((f) => f.status === 'Paid')
    .reduce((sum, f) => sum + f.amount, 0);
  const pendingFees = state.fees
    .filter((f) => f.status === 'Pending')
    .reduce((sum, f) => sum + f.amount, 0);
  const overdueFees = state.fees
    .filter((f) => f.status === 'Overdue')
    .reduce((sum, f) => sum + f.amount, 0);
  const totalFees = paidFees + pendingFees + overdueFees;
  const collectionPct = totalFees > 0 ? Math.round((paidFees / totalFees) * 1000) / 10 : 0;

  const availableBooks = state.library.filter((b) => b.status === 'Available').length;
  const issuedBooks = state.library.filter((b) => b.status === 'Issued').length;
  const totalBooks = state.library.length;

  const onTimeRoutes = state.transport.filter((r) => r.status === 'On Time').length;
  const delayedRoutes = state.transport.filter((r) => r.status === 'Delayed').length;
  const completedRoutes = state.transport.filter((r) => r.status === 'Completed').length;
  const totalRoutes = state.transport.length;

  const ringCircumference = 2 * Math.PI * 42;
  const ringOffset = ringCircumference * (1 - attendancePct / 100);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-indigo-700 via-violet-600 to-sky-600 p-6 text-white shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-100">
              <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
              Live School Analytics
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Campus Performance & Insights
            </h1>
            <p className="mt-1 text-sm text-indigo-100">
              Real-time breakdowns calculated from your live attendance, grades, fees, library, and transport records.
            </p>
          </div>
          <div className="rounded-xl bg-white/15 px-4 py-3 text-left backdrop-blur-xs sm:text-right shrink-0">
            <p className="text-[11px] font-medium text-indigo-100">Overall Average</p>
            <p className="font-mono-tabular text-2xl font-bold">
              {totalStudents > 0 ? `${overallAvg}%` : '—'}
            </p>
            <p className="text-xs text-indigo-100">
              {totalStudents > 0 ? `Grade ${getGradeLetter(overallAvg)}` : 'No grades yet'}
            </p>
          </div>
        </div>
      </div>

      {/* Top Row: Attendance Ring + Subject Averages */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <CheckSquare className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Attendance Distribution
              </h2>
              <p className="text-xs text-slate-500">
                {totalStudents} student{totalStudents === 1 ? '' : 's'} enrolled
              </p>
            </div>
          </div>

          {totalStudents === 0 ? (
            <p className="py-12 text-center text-sm text-slate-500">
              Add students in Manage Users to see live attendance analytics.
            </p>
          ) : (
            <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row">
              <div className="relative h-28 w-28 shrink-0">
                <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden="true">
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="12"
                    className="text-slate-100"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    className="text-emerald-500 transition-all duration-500"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-mono-tabular text-lg font-bold text-slate-900">
                    {attendancePct}%
                  </span>
                  <span className="text-[10px] font-medium text-slate-500">Present</span>
                </div>
              </div>

              <div className="w-full flex-1 space-y-2.5 text-sm">
                <BreakdownRow label="Present" count={present} total={totalStudents} color="bg-emerald-500" />
                <BreakdownRow label="Late" count={late} total={totalStudents} color="bg-amber-400" />
                <BreakdownRow label="Absent" count={absent} total={totalStudents} color="bg-rose-500" />
                <BreakdownRow label="Excused" count={excused} total={totalStudents} color="bg-slate-400" />
              </div>
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
              <Award className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Subject-Wise Averages
              </h2>
              <p className="text-xs text-slate-500">Class mean score across core subjects</p>
            </div>
          </div>

          {totalStudents === 0 ? (
            <p className="py-12 text-center text-sm text-slate-500">
              No exam marks recorded yet.
            </p>
          ) : (
            <div className="mt-5 space-y-3.5">
              {subjectAverages.map(({ subject, avg }) => {
                const style = SUBJECT_BAR_COLORS[subject] ?? {
                  bar: 'bg-sky-600',
                  text: 'text-sky-700',
                  bg: 'bg-sky-50',
                };
                return (
                  <div key={subject}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-800">{subject}</span>
                      <span className={`font-mono-tabular font-semibold ${style.text}`}>
                        {avg.toFixed(1)}% · {getGradeLetter(avg)}
                      </span>
                    </div>
                    <div className={`h-2.5 w-full overflow-hidden rounded-full ${style.bg}`}>
                      <div
                        className={`h-full rounded-full ${style.bar} transition-all duration-500`}
                        style={{ width: `${Math.min(100, Math.max(0, avg))}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Middle Row: Top Performers + Fee Collection */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-6">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Academic Leaders
          </h2>
          <p className="text-xs text-slate-500">Highest overall term averages</p>

          {topStudents.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              No student records available yet.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {topStudents.map((stu, idx) => {
                const avg = getStudentAverage(stu);
                return (
                  <div key={stu.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono-tabular text-xs font-bold ${
                          idx === 0
                            ? 'bg-amber-100 text-amber-800'
                            : idx === 1
                            ? 'bg-indigo-100 text-indigo-800'
                            : idx === 2
                            ? 'bg-sky-100 text-sky-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">{stu.name}</p>
                        <p className="text-xs text-slate-500">
                          Grade {stu.section} · Roll {stu.rollNo}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono-tabular text-sm font-bold text-indigo-700">
                        {avg.toFixed(1)}%
                      </p>
                      <p className="text-[11px] font-medium text-slate-500">
                        Grade {getGradeLetter(avg)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-6">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
              <CreditCard className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Fee Collection Progress
              </h2>
              <p className="text-xs text-slate-500">
                {state.fees.length} invoice{state.fees.length === 1 ? '' : 's'} tracked
              </p>
            </div>
          </div>

          {totalFees === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              Create fee invoices in Fees & Dues to monitor collection progress.
            </p>
          ) : (
            <div className="mt-5 space-y-5">
              <div>
                <div className="mb-1.5 flex items-baseline justify-between">
                  <span className="text-xs font-medium text-slate-600">Collected Rate</span>
                  <span className="font-mono-tabular text-xl font-bold text-emerald-700">
                    {collectionPct}%
                  </span>
                </div>
                <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="bg-emerald-500 transition-all duration-500"
                    style={{ width: `${(paidFees / totalFees) * 100}%` }}
                  />
                  <div
                    className="bg-amber-400 transition-all duration-500"
                    style={{ width: `${(pendingFees / totalFees) * 100}%` }}
                  />
                  <div
                    className="bg-rose-500 transition-all duration-500"
                    style={{ width: `${(overdueFees / totalFees) * 100}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-lg bg-emerald-50 p-3">
                  <p className="text-[11px] font-medium text-emerald-800">Paid</p>
                  <p className="mt-1 font-mono-tabular text-sm font-bold text-emerald-900">
                    ₹{paidFees.toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="rounded-lg bg-amber-50 p-3">
                  <p className="text-[11px] font-medium text-amber-800">Pending</p>
                  <p className="mt-1 font-mono-tabular text-sm font-bold text-amber-900">
                    ₹{pendingFees.toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="rounded-lg bg-rose-50 p-3">
                  <p className="text-[11px] font-medium text-rose-800">Overdue</p>
                  <p className="mt-1 font-mono-tabular text-sm font-bold text-rose-900">
                    ₹{overdueFees.toLocaleString('en-IN')}
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Bottom Row: Library & Transport Utilization */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 text-violet-700">
              <BookMarked className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Library Utilization
              </h2>
              <p className="text-xs text-slate-500">{totalBooks} cataloged books</p>
            </div>
          </div>
          {totalBooks === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No library books added yet.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              <BreakdownRow label="Available" count={availableBooks} total={totalBooks} color="bg-emerald-500" />
              <BreakdownRow label="Issued" count={issuedBooks} total={totalBooks} color="bg-violet-600" />
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
              <Bus className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Transport Fleet Status
              </h2>
              <p className="text-xs text-slate-500">{totalRoutes} active routes</p>
            </div>
          </div>
          {totalRoutes === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No bus routes configured yet.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              <BreakdownRow label="On Time" count={onTimeRoutes} total={totalRoutes} color="bg-emerald-500" />
              <BreakdownRow label="Delayed" count={delayedRoutes} total={totalRoutes} color="bg-amber-400" />
              <BreakdownRow label="Completed" count={completedRoutes} total={totalRoutes} color="bg-sky-600" />
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function BreakdownRow({
  label,
  count,
  total,
  color,
}: {
  label: string;
  count: number;
  total: number;
  color: string;
}) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="font-medium text-slate-700">{label}</span>
        <span className="font-mono-tabular text-slate-600">
          {count} ({pct}%)
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full ${color} transition-all duration-500`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
