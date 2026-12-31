import { useState, type FormEvent } from 'react';
import { CalendarDays, MapPin, Plus, Trash2 } from 'lucide-react';
import type { SchoolEvent, UserRole } from '../../data/schoolStore';

interface EventsViewProps {
  role: UserRole;
  events: SchoolEvent[];
  onAddEvent: (ev: Omit<SchoolEvent, 'id' | 'createdByUid'>) => Promise<void>;
  onDeleteEvent: (id: string) => Promise<void>;
}

const CATEGORIES: SchoolEvent['category'][] = [
  'Academic',
  'Sports',
  'Competition',
  'Holiday',
  'Meeting',
];

export function EventsView({
  role,
  events,
  onAddEvent,
  onDeleteEvent,
}: EventsViewProps) {
  const canManage = role === 'admin';
  const [showForm, setShowForm] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<'All' | SchoolEvent['category']>('All');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('Jan 18, 2027');
  const [time, setTime] = useState('09:30 AM');
  const [category, setCategory] = useState<SchoolEvent['category']>('Competition');
  const [location, setLocation] = useState('Main Auditorium');
  const [description, setDescription] = useState('');

  const visible = events.filter(
    (ev) => categoryFilter === 'All' || ev.category === categoryFilter
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await onAddEvent({
      title: title.trim(),
      date: date.trim(),
      time: time.trim(),
      category,
      location: location.trim() || 'Campus',
      description: description.trim(),
    });
    setTitle('');
    setDescription('');
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            School Events Calendar
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Upcoming competitions, exams, parent meetings, sports meets, and holidays.
          </p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={() => setShowForm((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 whitespace-nowrap cursor-pointer self-start"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {showForm ? 'Cancel' : 'Add Event'}
          </button>
        )}
      </div>

      {canManage && showForm && (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Event title"
              className="sm:col-span-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-sky-600 focus:bg-white focus:outline-none"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as SchoolEvent['category'])}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-sky-600 focus:bg-white focus:outline-none"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Location"
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-sky-600 focus:bg-white focus:outline-none"
            />
            <input
              type="text"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              placeholder="Date"
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-sky-600 focus:bg-white focus:outline-none"
            />
            <input
              type="text"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              placeholder="Time"
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-sky-600 focus:bg-white focus:outline-none"
            />
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short description..."
              className="sm:col-span-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-sky-600 focus:bg-white focus:outline-none"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer"
            >
              Publish Event
            </button>
          </div>
        </form>
      )}

      <div className="inline-flex items-center gap-1 rounded-lg bg-slate-200/70 p-1 overflow-x-auto max-w-full">
        {(['All', ...CATEGORIES] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
              categoryFilter === cat ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {visible.length === 0 ? (
          <div className="md:col-span-2 rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            No upcoming events in this category.
          </div>
        ) : (
          visible.map((ev) => (
            <article
              key={ev.id}
              className="rounded-xl border border-slate-200 bg-white p-5 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-indigo-700">
                    {ev.category} · {ev.date} · {ev.time}
                  </p>
                  <h2 className="mt-1 font-display text-lg font-semibold text-slate-900">
                    {ev.title}
                  </h2>
                </div>
                {canManage && (
                  <button
                    type="button"
                    onClick={() => void onDeleteEvent(ev.id)}
                    aria-label={`Delete ${ev.title}`}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
              {ev.description && (
                <p className="text-sm leading-relaxed text-slate-600">
                  {ev.description}
                </p>
              )}
              <div className="flex items-center gap-4 pt-1 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                  {ev.date}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  {ev.location}
                </span>
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
