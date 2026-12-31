import { useMemo, useState, type FormEvent } from 'react';
import { CreditCard, Download, Plus, Trash2 } from 'lucide-react';
import type { FeeItem, StudentRecord, UserRole } from '../../data/schoolStore';
import { downloadCsv } from '../../lib/csv';
import { StatusText } from './StatusText';

interface FeesViewProps {
  role: UserRole;
  fees: FeeItem[];
  students: StudentRecord[];
  activeStudentName: string;
  onAddInvoice: (invoice: Omit<FeeItem, 'id' | 'status' | 'paidOn' | 'receiptNo'>) => Promise<void>;
  onDeleteInvoice: (feeId: string) => Promise<void>;
  onMarkFeePaid: (feeId: string) => void;
}

export function FeesView({
  role,
  fees,
  students,
  activeStudentName,
  onAddInvoice,
  onDeleteInvoice,
  onMarkFeePaid,
}: FeesViewProps) {
  const isAdmin = role === 'admin';
  const [showForm, setShowForm] = useState(false);
  const [studentName, setStudentName] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [parentEmail, setParentEmail] = useState('');
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [amount, setAmount] = useState('');
  const [saving, setSaving] = useState(false);

  const visibleFees = useMemo(
    () => (isAdmin ? fees : fees.filter((f) => f.studentName === activeStudentName)),
    [fees, isAdmin, activeStudentName]
  );

  const collected = visibleFees
    .filter((f) => f.status === 'Paid')
    .reduce((sum, f) => sum + f.amount, 0);
  const pending = visibleFees
    .filter((f) => f.status === 'Pending')
    .reduce((sum, f) => sum + f.amount, 0);
  const overdue = visibleFees
    .filter((f) => f.status === 'Overdue')
    .reduce((sum, f) => sum + f.amount, 0);

  const handleSelectStudent = (id: string) => {
    const match = students.find((s) => s.id === id);
    if (!match) return;
    setStudentName(match.name);
    setStudentEmail(match.ownerEmail);
    setParentEmail(match.parentEmail);
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    const numericAmount = Math.max(0, Number(amount) || 0);
    if (!studentName.trim() || !title.trim() || numericAmount <= 0) return;
    setSaving(true);
    try {
      await onAddInvoice({
        studentName: studentName.trim(),
        studentEmail: studentEmail.trim().toLowerCase(),
        parentEmail: parentEmail.trim().toLowerCase(),
        title: title.trim(),
        dueDate: dueDate.trim() || 'Upcoming',
        amount: numericAmount,
      });
      setTitle('');
      setAmount('');
      setDueDate('');
      setStudentName('');
      setStudentEmail('');
      setParentEmail('');
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = () => {
    downloadCsv(
      'school-fee-ledger.csv',
      ['Student', 'Fee Head', 'Due Date', 'Amount (INR)', 'Status', 'Receipt No', 'Paid On'],
      visibleFees.map((f) => [
        f.studentName,
        f.title,
        f.dueDate,
        f.amount,
        f.status,
        f.receiptNo ?? '',
        f.paidOn ?? '',
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            {isAdmin ? 'School Fee Ledger' : `Fee Ledger — ${activeStudentName}`}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {isAdmin
              ? 'Create student invoices, record payments, generate receipts, and export fee reports.'
              : 'Review fee installments, record completed payments, and keep track of receipts.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          {visibleFees.length > 0 && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Export CSV
            </button>
          )}
          {isAdmin && (
            <button
              type="button"
              onClick={() => setShowForm((s) => !s)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 whitespace-nowrap cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {showForm ? 'Cancel' : 'Create Invoice'}
            </button>
          )}
        </div>
      </div>

      {/* Colorful Summary Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-5">
          <p className="text-xs font-medium text-emerald-800">Collected / Paid</p>
          <p className="mt-1 font-mono-tabular text-3xl font-bold text-emerald-700">
            ₹{collected.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-5">
          <p className="text-xs font-medium text-amber-800">Pending</p>
          <p className="mt-1 font-mono-tabular text-3xl font-bold text-amber-700">
            ₹{pending.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="rounded-xl border border-rose-200 bg-gradient-to-br from-rose-50 to-white p-5">
          <p className="text-xs font-medium text-rose-800">Overdue</p>
          <p className="mt-1 font-mono-tabular text-3xl font-bold text-rose-700">
            ₹{overdue.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {/* Admin Create Invoice Form */}
      {isAdmin && showForm && (
        <form
          onSubmit={(e) => void handleCreate(e)}
          className="rounded-xl border border-indigo-200 bg-white p-5 space-y-4"
        >
          <h2 className="font-display text-base font-semibold text-slate-900">
            New Fee Invoice
          </h2>
          {students.length > 0 && (
            <div>
              <label htmlFor="fee-preset" className="block text-xs font-medium text-slate-600">
                Quick-Fill From Enrolled Student
              </label>
              <select
                id="fee-preset"
                defaultValue=""
                onChange={(e) => handleSelectStudent(e.target.value)}
                className="mt-1 w-full sm:w-80 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-indigo-600 focus:bg-white focus:outline-none"
              >
                <option value="" disabled>
                  Select a student...
                </option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} (Grade {s.section} · Roll {s.rollNo})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="fee-student" className="block text-xs font-medium text-slate-600">
                Student Name
              </label>
              <input
                id="fee-student"
                type="text"
                required
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="Student full name"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-indigo-600 focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="fee-student-email" className="block text-xs font-medium text-slate-600">
                Student Gmail
              </label>
              <input
                id="fee-student-email"
                type="email"
                value={studentEmail}
                onChange={(e) => setStudentEmail(e.target.value)}
                placeholder="student@gmail.com"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-indigo-600 focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="fee-parent-email" className="block text-xs font-medium text-slate-600">
                Parent Gmail
              </label>
              <input
                id="fee-parent-email"
                type="email"
                value={parentEmail}
                onChange={(e) => setParentEmail(e.target.value)}
                placeholder="parent@gmail.com"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-indigo-600 focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="fee-title" className="block text-xs font-medium text-slate-600">
                Fee Head
              </label>
              <input
                id="fee-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Term 2 Tuition Fee"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-indigo-600 focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="fee-due" className="block text-xs font-medium text-slate-600">
                Due Date
              </label>
              <input
                id="fee-due"
                type="text"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                placeholder="Feb 15, 2027"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-indigo-600 focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="fee-amount" className="block text-xs font-medium text-slate-600">
                Amount (₹)
              </label>
              <input
                id="fee-amount"
                type="number"
                min={1}
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="12500"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-mono-tabular focus:border-indigo-600 focus:bg-white focus:outline-none"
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
              {saving ? 'Creating...' : 'Save Invoice'}
            </button>
          </div>
        </form>
      )}

      <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
        {visibleFees.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
              <CreditCard className="h-6 w-6" aria-hidden="true" />
            </span>
            <p className="mt-3 text-sm font-semibold text-slate-900">No fee invoices yet</p>
            <p className="mt-1 text-xs text-slate-500">
              {isAdmin
                ? 'Click "Create Invoice" above to issue a fee invoice for a student.'
                : 'No pending or paid fee invoices are assigned to this account.'}
            </p>
          </div>
        ) : (
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/60 text-xs font-medium text-slate-500">
                {isAdmin && <th className="px-5 py-3">Student</th>}
                <th className="px-5 py-3">Fee Head</th>
                <th className="px-3 py-3">Due Date</th>
                <th className="px-3 py-3 text-right">Amount</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-5 py-3 text-right">Action / Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleFees.map((fee) => (
                <tr key={fee.id} className="hover:bg-slate-50/70">
                  {isAdmin && (
                    <td className="px-5 py-3.5 font-medium text-slate-900">
                      {fee.studentName}
                    </td>
                  )}
                  <td className="px-5 py-3.5 font-semibold text-slate-900">{fee.title}</td>
                  <td className="px-3 py-3.5 font-mono-tabular text-slate-600">
                    {fee.dueDate}
                  </td>
                  <td className="px-3 py-3.5 text-right font-mono-tabular font-semibold text-slate-900">
                    ₹{fee.amount.toLocaleString('en-IN')}
                  </td>
                  <td className="px-3 py-3.5">
                    <StatusText status={fee.status} />
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center justify-end gap-2">
                      {fee.status === 'Paid' ? (
                        <span className="font-mono-tabular text-xs text-slate-500">
                          {fee.receiptNo} · {fee.paidOn}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onMarkFeePaid(fee.id)}
                          className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 whitespace-nowrap cursor-pointer"
                        >
                          {isAdmin ? 'Mark Received' : 'Record Payment'}
                        </button>
                      )}
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => void onDeleteInvoice(fee.id)}
                          aria-label={`Delete invoice ${fee.title}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
