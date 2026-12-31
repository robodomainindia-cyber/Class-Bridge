import { useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { NoticeItem, UserRole } from '../../data/schoolStore';

interface NoticesViewProps {
  role: UserRole;
  currentUserName: string;
  notices: NoticeItem[];
  onAddNotice: (item: Omit<NoticeItem, 'id' | 'date' | 'createdByUid'>) => void;
  onDeleteNotice: (id: string) => void;
}

export function NoticesView({
  role,
  currentUserName,
  notices,
  onAddNotice,
  onDeleteNotice,
}: NoticesViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [audience, setAudience] = useState<NoticeItem['audience']>('All');

  const canPublish = role === 'admin';

  const visibleNotices = notices.filter(
    (n) => canPublish || n.audience === 'All' || n.audience === 'Students' || n.audience === 'Parents'
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    onAddNotice({
      title: title.trim(),
      body: body.trim(),
      audience,
      author: currentUserName || (role === 'admin' ? 'School Administration' : 'Faculty'),
    });
    setTitle('');
    setBody('');
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            School Circulars & Notices
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {canPublish
              ? 'Publish circulars targeting all users, students, parents, or teachers.'
              : 'Official updates and announcements from your school.'}
          </p>
        </div>

        {canPublish && (
          <button
            type="button"
            onClick={() => setShowForm((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 whitespace-nowrap cursor-pointer self-start"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {showForm ? 'Cancel' : 'Publish Notice'}
          </button>
        )}
      </div>

      {canPublish && showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Circular headline"
              required
              className="sm:col-span-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-sky-600 focus:bg-white focus:outline-none"
            />
            <select
              value={audience}
              onChange={(e) => setAudience(e.target.value as NoticeItem['audience'])}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-sky-600 focus:bg-white focus:outline-none"
            >
              <option value="All">Audience: All</option>
              <option value="Students">Audience: Students</option>
              <option value="Parents">Audience: Parents</option>
              <option value="Teachers">Audience: Teachers</option>
            </select>
          </div>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={3}
            required
            placeholder="Write announcement details..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-sky-600 focus:bg-white focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer"
            >
              Post Circular
            </button>
          </div>
        </form>
      )}

      <div className="space-y-4">
        {visibleNotices.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            No notices published for this portal yet.
          </div>
        ) : (
          visibleNotices.map((notice) => (
            <article
              key={notice.id}
              className="rounded-xl border border-slate-200 bg-white p-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-500">
                    {notice.audience} · {notice.date} · {notice.author}
                  </p>
                  <h2 className="mt-1 font-display text-lg font-semibold text-slate-900">
                    {notice.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {notice.body}
                  </p>
                </div>

                {canPublish && (
                  <button
                    type="button"
                    onClick={() => onDeleteNotice(notice.id)}
                    aria-label={`Delete ${notice.title}`}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
