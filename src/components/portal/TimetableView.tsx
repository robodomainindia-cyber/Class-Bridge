import { useMemo, useState, type FormEvent } from 'react';
import { CalendarClock, Plus, Trash2 } from 'lucide-react';
import {
  SUBJECTS,
  WEEKDAYS,
  getTodayWeekday,
  type TimetableSlot,
  type UserRole,
  type Weekday,
} from '../../data/schoolStore';

interface TimetableViewProps {
  role: UserRole;
  slots: TimetableSlot[];
  onAddSlot: (slot: Omit<TimetableSlot, 'id'>) => Promise<void>;
  onDeleteSlot: (id: string) => Promise<void>;
}

const SUBJECT_ACCENT: Record<string, string> = {
  Mathematics: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  Physics: 'bg-sky-50 text-sky-800 border-sky-200',
  Chemistry: 'bg-teal-50 text-teal-800 border-teal-200',
  English: 'bg-violet-50 text-violet-800 border-violet-200',
  'Computer Science': 'bg-emerald-50 text-emerald-800 border-emerald-200',
  History: 'bg-amber-50 text-amber-800 border-amber-200',
};

export function TimetableView({
  role,
  slots,
  onAddSlot,
  onDeleteSlot,
}: TimetableViewProps) {
  const canEdit = role === 'admin';
  const [selectedDay, setSelectedDay] = useState<Weekday>(() => getTodayWeekday());
  const [viewMode, setViewMode] = useState<'day' | 'week'>('day');
  const [showForm, setShowForm] = useState(false);

  const sections = useMemo(() => {
    const unique = Array.from(new Set(slots.map((s) => s.section).filter(Boolean))).sort();
    return unique.length > 0 ? unique : ['9A'];
  }, [slots]);
  const [selectedSection, setSelectedSection] = useState<string>('All');

  // Form fields
  const [day, setDay] = useState<Weekday>(() => getTodayWeekday());
  const [period, setPeriod] = useState('1');
  const [time, setTime] = useState('08:15 – 09:00');
  const [section, setSection] = useState('9A');
  const [subject, setSubject] = useState<string>(SUBJECTS[0]);
  const [teacher, setTeacher] = useState('');
  const [room, setRoom] = useState('');
  const [saving, setSaving] = useState(false);

  const filteredSlots = useMemo(() => {
    const base =
      selectedSection === 'All'
        ? slots
        : slots.filter((s) => s.section === selectedSection);
    return [...base].sort((a, b) => a.period - b.period);
  }, [slots, selectedSection]);

  const daySlots = useMemo(
    () => filteredSlots.filter((s) => s.day === selectedDay),
    [filteredSlots, selectedDay]
  );

  const periodNumbers = useMemo(() => {
    const nums = Array.from(new Set(filteredSlots.map((s) => s.period))).sort((a, b) => a - b);
    return nums;
  }, [filteredSlots]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !time.trim() || !teacher.trim()) return;
    setSaving(true);
    try {
      await onAddSlot({
        day,
        period: Math.min(12, Math.max(1, Number(period) || 1)),
        time: time.trim(),
        section: section.trim() || '9A',
        subject: subject.trim(),
        teacher: teacher.trim(),
        room: room.trim() || 'TBD',
      });
      setTeacher('');
      setRoom('');
      setSelectedDay(day);
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Class Timetable
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {canEdit
              ? 'Create and manage daily periods, teachers, rooms, and class sections in real time.'
              : 'Live weekly schedule published by your school.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          <div className="inline-flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
            <button
              type="button"
              onClick={() => setViewMode('day')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap ${
                viewMode === 'day' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Day View
            </button>
            <button
              type="button"
              onClick={() => setViewMode('week')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap ${
                viewMode === 'week' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Full Week
            </button>
          </div>

          {canEdit && (
            <button
              type="button"
              onClick={() => setShowForm((s) => !s)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 whitespace-nowrap cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {showForm ? 'Cancel' : 'Add Period'}
            </button>
          )}
        </div>
      </div>

      {canEdit && showForm && (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="rounded-xl border border-indigo-200 bg-white p-5 space-y-4"
        >
          <h2 className="font-display text-base font-semibold text-slate-900">
            Schedule New Period
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="tt-day" className="block text-xs font-medium text-slate-600">
                Weekday
              </label>
              <select
                id="tt-day"
                value={day}
                onChange={(e) => setDay(e.target.value as Weekday)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-indigo-600 focus:bg-white focus:outline-none"
              >
                {WEEKDAYS.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="tt-period" className="block text-xs font-medium text-slate-600">
                Period #
              </label>
              <input
                id="tt-period"
                type="number"
                min={1}
                max={12}
                required
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-mono-tabular focus:border-indigo-600 focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="tt-time" className="block text-xs font-medium text-slate-600">
                Time Slot
              </label>
              <input
                id="tt-time"
                type="text"
                required
                value={time}
                onChange={(e) => setTime(e.target.value)}
                placeholder="08:15 – 09:00"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-mono-tabular focus:border-indigo-600 focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="tt-section" className="block text-xs font-medium text-slate-600">
                Class / Section
              </label>
              <input
                id="tt-section"
                type="text"
                required
                value={section}
                onChange={(e) => setSection(e.target.value)}
                placeholder="9A"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-indigo-600 focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="tt-subject" className="block text-xs font-medium text-slate-600">
                Subject
              </label>
              <input
                id="tt-subject"
                list="tt-subject-list"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Mathematics"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-indigo-600 focus:bg-white focus:outline-none"
              />
              <datalist id="tt-subject-list">
                {SUBJECTS.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="tt-teacher" className="block text-xs font-medium text-slate-600">
                Teacher Name
              </label>
              <input
                id="tt-teacher"
                type="text"
                required
                value={teacher}
                onChange={(e) => setTeacher(e.target.value)}
                placeholder="Full name"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-indigo-600 focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="tt-room" className="block text-xs font-medium text-slate-600">
                Room / Lab
              </label>
              <input
                id="tt-room"
                type="text"
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                placeholder="Room 204"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-indigo-600 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Period'}
            </button>
          </div>
        </form>
      )}

      {/* Section filter strip (shown when multiple sections exist) */}
      {sections.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto">
          <span className="text-xs font-medium text-slate-500 whitespace-nowrap">Section:</span>
          {['All', ...sections].map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => setSelectedSection(sec)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                selectedSection === sec
                  ? 'bg-indigo-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {sec === 'All' ? 'All Sections' : `Grade ${sec}`}
            </button>
          ))}
        </div>
      )}

      {viewMode === 'day' ? (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex items-center gap-1 border-b border-slate-200 p-3 overflow-x-auto">
            {WEEKDAYS.map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setSelectedDay(w)}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  selectedDay === w
                    ? 'bg-gradient-to-r from-indigo-600 to-sky-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {w}
              </button>
            ))}
          </div>

          {daySlots.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <CalendarClock className="h-6 w-6" aria-hidden="true" />
              </span>
              <p className="mt-3 text-sm font-semibold text-slate-900">
                No periods scheduled for {selectedDay}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {canEdit
                  ? 'Click "Add Period" above to build your live school timetable.'
                  : 'Check back once your school publishes this day’s classes.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-medium text-slate-500">
                    <th className="px-5 py-3">Period</th>
                    <th className="px-3 py-3">Time</th>
                    <th className="px-3 py-3">Section</th>
                    <th className="px-3 py-3">Subject</th>
                    <th className="px-3 py-3">Teacher</th>
                    <th className="px-3 py-3">Room</th>
                    {canEdit && <th className="px-5 py-3 text-right">Remove</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {daySlots.map((slot) => {
                    const subjectCls =
                      SUBJECT_ACCENT[slot.subject] ??
                      'bg-slate-50 text-slate-800 border-slate-200';
                    return (
                      <tr key={slot.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3.5 font-mono-tabular text-xs font-semibold text-indigo-700">
                          Period {slot.period}
                        </td>
                        <td className="px-3 py-3.5 font-mono-tabular text-slate-600 whitespace-nowrap">
                          {slot.time}
                        </td>
                        <td className="px-3 py-3.5 text-slate-700 font-medium">
                          {slot.section}
                        </td>
                        <td className="px-3 py-3.5">
                          <span
                            className={`inline-block rounded-md border px-2.5 py-0.5 text-xs font-semibold ${subjectCls}`}
                          >
                            {slot.subject}
                          </span>
                        </td>
                        <td className="px-3 py-3.5 text-slate-700">{slot.teacher}</td>
                        <td className="px-3 py-3.5 text-slate-600">{slot.room}</td>
                        {canEdit && (
                          <td className="px-5 py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => void onDeleteSlot(slot.id)}
                              aria-label={`Remove Period ${slot.period} ${slot.subject}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
          {periodNumbers.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-slate-500">
              No weekly periods scheduled yet.
            </div>
          ) : (
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="px-4 py-3">Period</th>
                  {WEEKDAYS.map((w) => (
                    <th key={w} className="px-4 py-3">
                      {w}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {periodNumbers.map((pNum) => {
                  const sampleTime = filteredSlots.find((s) => s.period === pNum)?.time ?? '';
                  return (
                    <tr key={pNum}>
                      <td className="px-4 py-3 font-mono-tabular text-xs font-semibold text-indigo-700 whitespace-nowrap">
                        P{pNum}
                        {sampleTime && (
                          <span className="block font-normal text-slate-500">{sampleTime}</span>
                        )}
                      </td>
                      {WEEKDAYS.map((w) => {
                        const cellSlots = filteredSlots.filter(
                          (s) => s.day === w && s.period === pNum
                        );
                        return (
                          <td key={w} className="px-4 py-3 align-top">
                            {cellSlots.length === 0 ? (
                              <span className="text-xs text-slate-300">—</span>
                            ) : (
                              <div className="space-y-1.5">
                                {cellSlots.map((slot) => (
                                  <div
                                    key={slot.id}
                                    className={`rounded-md border px-2 py-1.5 ${
                                      SUBJECT_ACCENT[slot.subject] ??
                                      'bg-slate-50 text-slate-800 border-slate-200'
                                    }`}
                                  >
                                    <p className="text-xs font-semibold leading-tight">
                                      {slot.subject}
                                    </p>
                                    <p className="text-[11px] opacity-80">
                                      {slot.section} · {slot.room}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
