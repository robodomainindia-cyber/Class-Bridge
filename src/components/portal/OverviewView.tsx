import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Bus,
  CalendarClock,
  CalendarDays,
  CheckSquare,
  CreditCard,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import {
  getFormattedToday,
  getGradeLetter,
  getStudentAverage,
  getTodayWeekday,
  type PortalSection,
  type SchoolState,
  type UserRole,
} from '../../data/schoolStore';
import { StatusText } from './StatusText';

interface OverviewViewProps {
  role: UserRole;
  userName: string;
  state: SchoolState;
  onSelectSection: (section: PortalSection) => void;
  onOpenAssistant: () => void;
}

export function OverviewView({
  role,
  userName,
  state,
  onSelectSection,
  onOpenAssistant,
}: OverviewViewProps) {
  const activeStudent = state.students[0];
  const presentCount = state.students.filter((s) => s.todayStatus === 'Present').length;
  const absentCount = state.students.filter((s) => s.todayStatus === 'Absent').length;
  const lateCount = state.students.filter((s) => s.todayStatus === 'Late').length;
  const attendancePct = state.students.length
    ? Math.round((presentCount / state.students.length) * 1000) / 10
    : 0;

  const classAvg = state.students.length
    ? Math.round(
        (state.students.reduce((sum, s) => sum + getStudentAverage(s), 0) /
          state.students.length) *
          10
      ) / 10
    : 0;

  const pendingLeaves = state.leaves.filter((l) => l.status === 'Pending').length;
  const collectedFees = state.fees
    .filter((f) => f.status === 'Paid')
    .reduce((sum, f) => sum + f.amount, 0);
  const pendingFees = state.fees
    .filter((f) => f.status !== 'Paid')
    .reduce((sum, f) => sum + f.amount, 0);

  const todayDay = getTodayWeekday();
  const todayLabel = getFormattedToday();
  const todaySchedule = state.timetable
    .filter((slot) => slot.day === todayDay)
    .sort((a, b) => a.period - b.period)
    .slice(0, 5);

  const canSeeAnalytics = role === 'admin';

  return (
    <div className="space-y-6">
      {/* Vibrant Multi-Stop Hero Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-sky-700 via-indigo-700 to-teal-600 p-6 text-white shadow-sm">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-14 -top-14 h-56 w-56 rounded-full bg-white/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 left-20 h-44 w-44 rounded-full bg-cyan-300/20 blur-3xl"
        />
        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-medium text-sky-100 capitalize">
              {role} Workspace · {todayLabel}
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Welcome back, {userName}
            </h1>
            <p className="mt-1.5 max-w-xl text-sm text-indigo-50/90">
              {role === 'admin'
                ? 'Admin & teacher workspace: manage students by Gmail, take attendance, grade exams, build timetables, issue invoices, and track school analytics.'
                : 'Student & parent workspace: check attendance, timetable, homework, exam grades, fee receipts, bus routes, library books, and teacher messages.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {role === 'admin' && (
              <button
                type="button"
                onClick={() => onSelectSection('users')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-indigo-900 hover:bg-indigo-50 whitespace-nowrap cursor-pointer"
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                Add Users
              </button>
            )}
            <button
              type="button"
              onClick={onOpenAssistant}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/30 bg-white/15 px-4 py-2 text-xs font-semibold text-white backdrop-blur-xs hover:bg-white/25 whitespace-nowrap cursor-pointer"
            >
              <Sparkles className="h-4 w-4 text-amber-200" aria-hidden="true" />
              Open Gemini
            </button>
          </div>
        </div>
      </div>

      {/* Colorful KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard
          label="Daily Attendance"
          value={state.students.length > 0 ? `${attendancePct}%` : '—'}
          sub={`${presentCount} present · ${absentCount} absent`}
          valueColor="text-emerald-700"
          iconBg="bg-emerald-50 text-emerald-700"
          borderColor="border-emerald-100"
          icon={<CheckSquare className="h-4 w-4" aria-hidden="true" />}
        />
        <KpiCard
          label="Academic Average"
          value={state.students.length > 0 ? `${classAvg}%` : '—'}
          sub={state.students.length > 0 ? `Grade ${getGradeLetter(classAvg)}` : 'No marks yet'}
          valueColor="text-sky-700"
          iconBg="bg-sky-50 text-sky-700"
          borderColor="border-sky-100"
          icon={<Award className="h-4 w-4" aria-hidden="true" />}
        />
        <KpiCard
          label="Fees Pending"
          value={`₹${pendingFees.toLocaleString('en-IN')}`}
          sub={`₹${collectedFees.toLocaleString('en-IN')} collected`}
          valueColor="text-indigo-700"
          iconBg="bg-indigo-50 text-indigo-700"
          borderColor="border-indigo-100"
          icon={<CreditCard className="h-4 w-4" aria-hidden="true" />}
        />
        <KpiCard
          label="Library & Events"
          value={`${state.library.length} / ${state.events.length}`}
          sub="Books cataloged · Events"
          valueColor="text-violet-700"
          iconBg="bg-violet-50 text-violet-700"
          borderColor="border-violet-100"
          icon={<CalendarDays className="h-4 w-4" aria-hidden="true" />}
        />
      </div>

      {/* Attendance Visual Distribution Bar */}
      {state.students.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Today’s Attendance Breakdown
              </h2>
              <p className="text-xs text-slate-500">
                {presentCount} Present · {lateCount} Late · {absentCount} Absent ·{' '}
                {state.students.length - presentCount - lateCount - absentCount} Excused
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectSection('attendance')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline cursor-pointer"
            >
              Open register
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="mt-4 flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="bg-emerald-500 transition-all duration-300"
              style={{ width: `${(presentCount / state.students.length) * 100}%` }}
            />
            <div
              className="bg-amber-400 transition-all duration-300"
              style={{ width: `${(lateCount / state.students.length) * 100}%` }}
            />
            <div
              className="bg-rose-500 transition-all duration-300"
              style={{ width: `${(absentCount / state.students.length) * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Main 2-Column Content */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-6">
          {/* Colorful Quick Campus Modules */}
          <div className={`grid grid-cols-2 gap-4 ${canSeeAnalytics ? 'sm:grid-cols-4' : 'sm:grid-cols-3'}`}>
            {canSeeAnalytics && (
              <ModuleTile
                icon={<BarChart3 className="h-5 w-5" aria-hidden="true" />}
                label="Analytics"
                meta="Live charts"
                tint="bg-violet-50 text-violet-700 group-hover:bg-violet-600 group-hover:text-white"
                hoverBorder="hover:border-violet-300"
                onClick={() => onSelectSection('analytics')}
              />
            )}
            <ModuleTile
              icon={<BookOpen className="h-5 w-5" aria-hidden="true" />}
              label="Library"
              meta={`${state.library.length} books`}
              tint="bg-sky-50 text-sky-700 group-hover:bg-sky-600 group-hover:text-white"
              hoverBorder="hover:border-sky-300"
              onClick={() => onSelectSection('library')}
            />
            <ModuleTile
              icon={<Bus className="h-5 w-5" aria-hidden="true" />}
              label="Bus Tracker"
              meta={`${state.transport.length} routes`}
              tint="bg-teal-50 text-teal-700 group-hover:bg-teal-600 group-hover:text-white"
              hoverBorder="hover:border-teal-300"
              onClick={() => onSelectSection('transport')}
            />
            <ModuleTile
              icon={<CalendarDays className="h-5 w-5" aria-hidden="true" />}
              label="Events"
              meta={`${state.events.length} upcoming`}
              tint="bg-amber-50 text-amber-700 group-hover:bg-amber-500 group-hover:text-white"
              hoverBorder="hover:border-amber-300"
              onClick={() => onSelectSection('events')}
            />
          </div>

          {/* Live Timetable Preview */}
          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Today’s Periods ({todayDay})
              </h2>
              <button
                type="button"
                onClick={() => onSelectSection('timetable')}
                className="text-xs font-semibold text-indigo-700 hover:underline cursor-pointer"
              >
                {canSeeAnalytics ? 'Manage timetable' : 'Full week'}
              </button>
            </div>
            {todaySchedule.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-5 py-10 text-center">
                <CalendarClock className="h-6 w-6 text-slate-300" aria-hidden="true" />
                <p className="mt-2 text-xs text-slate-500">
                  No periods scheduled for {todayDay} yet.
                </p>
                {canSeeAnalytics && (
                  <button
                    type="button"
                    onClick={() => onSelectSection('timetable')}
                    className="mt-3 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                  >
                    Add First Period
                  </button>
                )}
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {todaySchedule.map((slot) => (
                  <div
                    key={slot.id}
                    className="flex items-center justify-between gap-4 px-5 py-3 text-sm"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <span className="font-mono-tabular text-xs font-medium text-indigo-600 whitespace-nowrap">
                        {slot.time}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-900">{slot.subject}</p>
                        <p className="text-xs text-slate-500">
                          {slot.teacher} · Grade {slot.section} · {slot.room}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono-tabular text-xs text-slate-400">
                      P{slot.period}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          {/* Active Student Snapshot */}
          {activeStudent && (
            <div className="rounded-xl border border-indigo-100 bg-gradient-to-br from-indigo-50/70 to-white p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-indigo-700">Student Snapshot</p>
                <StatusText status={activeStudent.todayStatus} />
              </div>
              <p className="mt-1.5 font-display text-lg font-semibold text-slate-900">
                {activeStudent.name}
              </p>
              <p className="text-xs text-slate-600">
                Grade {activeStudent.section} · Roll {activeStudent.rollNo} · Term avg{' '}
                {getStudentAverage(activeStudent).toFixed(1)}%
              </p>
            </div>
          )}

          {/* Notices Feed */}
          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Recent Circulars
              </h2>
              <button
                type="button"
                onClick={() => onSelectSection('notices')}
                className="text-xs font-semibold text-indigo-700 hover:underline cursor-pointer"
              >
                View all
              </button>
            </div>
            {state.notices.length === 0 ? (
              <p className="px-5 py-8 text-center text-xs text-slate-500">
                No notices published yet.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {state.notices.slice(0, 3).map((n) => (
                  <li key={n.id} className="px-5 py-4">
                    <p className="text-xs text-indigo-700 font-medium">
                      {n.audience} · {n.date}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-slate-900">{n.title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{n.body}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function KpiCard({
  label,
  value,
  sub,
  valueColor,
  iconBg,
  borderColor,
  icon,
}: {
  label: string;
  value: string;
  sub: string;
  valueColor: string;
  iconBg: string;
  borderColor: string;
  icon: React.ReactNode;
}) {
  return (
    <div className={`rounded-xl border ${borderColor} bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]`}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <span className={`inline-flex h-7 w-7 items-center justify-center rounded-lg ${iconBg}`}>
          {icon}
        </span>
      </div>
      <p className={`mt-2 font-mono-tabular text-2xl font-bold truncate ${valueColor}`}>
        {value}
      </p>
      <p className="mt-1 text-xs text-slate-500">{sub}</p>
    </div>
  );
}

function ModuleTile({
  icon,
  label,
  meta,
  tint,
  hoverBorder,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  meta: string;
  tint: string;
  hoverBorder: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex flex-col items-start rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors ${hoverBorder} cursor-pointer`}
    >
      <span
        className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${tint}`}
      >
        {icon}
      </span>
      <p className="mt-3 text-sm font-semibold text-slate-900">{label}</p>
      <p className="mt-0.5 text-xs text-slate-500 font-mono-tabular">{meta}</p>
    </button>
  );
}
