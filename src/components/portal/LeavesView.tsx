import { useState, type FormEvent } from 'react';
import { Check, Plus, X } from 'lucide-react';
import type { LeaveRequest, UserRole } from '../../data/schoolStore';
import { StatusText } from './StatusText';

interface LeavesViewProps {
  role: UserRole;
  currentUserName: string;
  leaves: LeaveRequest[];
  activeStudentName: string;
  onAddLeave: (req: Omit<LeaveRequest, 'id' | 'status' | 'studentEmail' | 'parentEmail' | 'submittedByUid'>) => void;
  onUpdateLeaveStatus: (id: string, status: 'Approved' | 'Declined') => void;
}

export function LeavesView({
  role,
  currentUserName,
  leaves,
  activeStudentName,
  onAddLeave,
  onUpdateLeaveStatus,
}: LeavesViewProps) {
  const [dateRange, setDateRange] = useState('');
  const [reason, setReason] = useState('');
  const [showForm, setShowForm] = useState(false);

  const canReview = role === 'admin';
  const visibleLeaves = canReview
    ? leaves
    : leaves.filter((l) => l.studentName === activeStudentName);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) return;
    onAddLeave({
      studentName: activeStudentName,
      dateRange: dateRange.trim() || 'Requested dates',
      reason: reason.trim(),
      submittedBy: currentUserName ? `${currentUserName} (${role})` : activeStudentName,
    });
    setDateRange('');
    setReason('');
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Leave Requests
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {canReview
              ? 'Approve or decline absence applications submitted by parents and students.'
              : 'Submit absence requests online and track teacher approval.'}
          </p>
        </div>

        {!canReview && (
          <button
            type="button"
            onClick={() => setShowForm((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 whitespace-nowrap cursor-pointer self-start"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {showForm ? 'Cancel' : 'Apply for Leave'}
          </button>
        )}
      </div>

      {!canReview && showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
        >
          <div>
            <label htmlFor="leave-dates" className="block text-xs font-medium text-slate-600">
              Leave Date(s)
            </label>
            <input
              id="leave-dates"
              type="text"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              required
              className="mt-1.5 w-full sm:w-64 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-sky-600 focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="leave-reason" className="block text-xs font-medium text-slate-600">
              Reason
            </label>
            <textarea
              id="leave-reason"
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
              placeholder="Briefly explain the reason for absence..."
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-sky-600 focus:bg-white focus:outline-none"
            />
          </div>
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
              Submit Request
            </button>
          </div>
        </form>
      )}

      <div className="space-y-4">
        {visibleLeaves.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            No leave requests submitted yet.
          </div>
        ) : (
          visibleLeaves.map((req) => (
            <div
              key={req.id}
              className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="text-xs text-slate-500">
                  {req.dateRange} · Submitted by {req.submittedBy}
                </p>
                <h2 className="mt-1 font-display text-base font-semibold text-slate-900">
                  {req.studentName}
                </h2>
                <p className="mt-1 text-sm text-slate-600">{req.reason}</p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <StatusText status={req.status} />
                {canReview && req.status === 'Pending' && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onUpdateLeaveStatus(req.id, 'Approved')}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateLeaveStatus(req.id, 'Declined')}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-red-50 hover:text-red-700 hover:border-red-200 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      Decline
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
