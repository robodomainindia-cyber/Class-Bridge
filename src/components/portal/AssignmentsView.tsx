import { useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  SUBJECTS,
  type AssignmentItem,
  type UserRole,
} from '../../data/schoolStore';
import { StatusText } from './StatusText';

interface AssignmentsViewProps {
  role: UserRole;
  currentUserName: string;
  assignments: AssignmentItem[];
  onAddAssignment: (
    item: Omit<
      AssignmentItem,
      'id' | 'submittedByStudent' | 'submissionNote' | 'gradeAwarded' | 'createdByUid'
    >
  ) => void;
  onSubmitAssignment: (id: string, note: string) => void;
  onGradeAssignment: (id: string, grade: string) => void;
  onDeleteAssignment: (id: string) => void;
}

const SUBJECT_BADGE: Record<string, string> = {
  Mathematics: 'text-indigo-700',
  Physics: 'text-sky-700',
  Chemistry: 'text-teal-700',
  English: 'text-violet-700',
  'Computer Science': 'text-emerald-700',
  History: 'text-amber-700',
};

export function AssignmentsView({
  role,
  currentUserName,
  assignments,
  onAddAssignment,
  onSubmitAssignment,
  onGradeAssignment,
  onDeleteAssignment,
}: AssignmentsViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState<string>(SUBJECTS[0]);
  const [dueDate, setDueDate] = useState('');
  const [instructions, setInstructions] = useState('');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [gradeDrafts, setGradeDrafts] = useState<Record<string, string>>({});

  const isTeacher = role === 'admin';

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddAssignment({
      title: title.trim(),
      subject,
      dueDate: dueDate.trim() || 'Upcoming',
      instructions:
        instructions.trim() || 'Complete the task and submit before the due date.',
      postedBy: currentUserName || (role === 'admin' ? 'School Admin' : 'Teacher'),
    });
    setTitle('');
    setDueDate('');
    setInstructions('');
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Homework & Assignments
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {isTeacher
              ? 'Publish new classwork and grade incoming student submissions.'
              : 'Track due dates, submit completed work, and view teacher feedback.'}
          </p>
        </div>

        {isTeacher && (
          <button
            type="button"
            onClick={() => setShowForm((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 whitespace-nowrap cursor-pointer self-start"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {showForm ? 'Cancel' : 'Post Assignment'}
          </button>
        )}
      </div>

      {isTeacher && showForm && (
        <form
          onSubmit={handleCreate}
          className="rounded-xl border border-indigo-200 bg-white p-5 space-y-4"
        >
          <h2 className="font-display text-base font-semibold text-slate-900">
            New Assignment
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Assignment title"
              required
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-indigo-600 focus:bg-white focus:outline-none"
            />
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-indigo-600 focus:bg-white focus:outline-none"
            >
              {SUBJECTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              placeholder="Due date (e.g. Feb 12, 2027)"
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-indigo-600 focus:bg-white focus:outline-none"
            />
          </div>
          <textarea
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            rows={2}
            placeholder="Instructions for students..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-indigo-600 focus:bg-white focus:outline-none"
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
              Publish Assignment
            </button>
          </div>
        </form>
      )}

      <div className="space-y-4">
        {assignments.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            No assignments posted yet.
          </div>
        ) : (
          assignments.map((asg) => (
            <div
              key={asg.id}
              className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-xs text-slate-500">
                    <span className={`font-semibold ${SUBJECT_BADGE[asg.subject] ?? 'text-indigo-700'}`}>
                      {asg.subject}
                    </span>{' '}
                    · Due {asg.dueDate} · Posted by {asg.postedBy}
                  </p>
                  <h2 className="mt-1 font-display text-lg font-semibold text-slate-900">
                    {asg.title}
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">
                    {asg.instructions}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <StatusText status={asg.submittedByStudent ? 'Submitted' : 'Pending'} />
                  {isTeacher && (
                    <button
                      type="button"
                      onClick={() => onDeleteAssignment(asg.id)}
                      aria-label={`Delete ${asg.title}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4">
                {role === 'student' && !asg.submittedByStudent && (
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={noteDrafts[asg.id] ?? ''}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({ ...prev, [asg.id]: e.target.value }))
                      }
                      placeholder="Add a brief submission note (optional)..."
                      className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-indigo-600 focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onSubmitAssignment(
                          asg.id,
                          noteDrafts[asg.id]?.trim() || 'Submitted assignment work.'
                        )
                      }
                      className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 whitespace-nowrap cursor-pointer"
                    >
                      Mark Submitted
                    </button>
                  </div>
                )}

                {asg.submittedByStudent && (
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="text-sm text-slate-700">
                      <span className="font-medium text-slate-900">Submission note: </span>
                      {asg.submissionNote}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {isTeacher ? (
                        <>
                          <input
                            type="text"
                            value={gradeDrafts[asg.id] ?? asg.gradeAwarded}
                            onChange={(e) =>
                              setGradeDrafts((prev) => ({
                                ...prev,
                                [asg.id]: e.target.value,
                              }))
                            }
                            aria-label={`Grade for ${asg.title}`}
                            className="w-24 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-sm font-mono-tabular focus:border-indigo-600 focus:bg-white focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              onGradeAssignment(
                                asg.id,
                                gradeDrafts[asg.id]?.trim() || asg.gradeAwarded
                              )
                            }
                            className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                          >
                            Save Grade
                          </button>
                        </>
                      ) : (
                        <span className="font-mono-tabular text-sm font-semibold text-indigo-700">
                          Grade: {asg.gradeAwarded}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {isTeacher && !asg.submittedByStudent && (
                  <p className="text-xs text-slate-500">
                    Awaiting student submissions.
                  </p>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
