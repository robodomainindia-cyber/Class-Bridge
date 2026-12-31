import { useState, type FormEvent } from 'react';
import { Download, Trash2, UserPlus } from 'lucide-react';
import type { DirectoryUser, UserRole } from '../../data/schoolStore';
import { downloadCsv } from '../../lib/csv';

interface ManageUsersViewProps {
  users: DirectoryUser[];
  onAddUser: (payload: {
    name: string;
    email: string;
    role: UserRole;
    section: string;
    subject: string;
    rollNo: number;
    parentEmail: string;
  }) => Promise<void>;
  onDeleteUser: (user: DirectoryUser) => Promise<void>;
}

export function ManageUsersView({
  users,
  onAddUser,
  onDeleteUser,
}: ManageUsersViewProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('student');
  const [section, setSection] = useState('9A');
  const [subject, setSubject] = useState('Mathematics');
  const [rollNo, setRollNo] = useState('1');
  const [parentEmail, setParentEmail] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!name.trim() || !cleanEmail.includes('@')) return;
    setSaving(true);
    setFeedback(null);
    try {
      await onAddUser({
        name: name.trim(),
        email: cleanEmail,
        role,
        section: section.trim() || '9A',
        subject: role === 'admin' ? subject.trim() : '',
        rollNo: role === 'student' ? Math.max(0, Number(rollNo) || 0) : 0,
        parentEmail: role === 'student' ? parentEmail.trim().toLowerCase() : '',
      });
      setName('');
      setEmail('');
      setParentEmail('');
      setFeedback(`Added ${name.trim()} (${cleanEmail}) as ${role}. They can now sign in with Gmail.`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Could not add user.');
    } finally {
      setSaving(false);
    }
  };

  const filtered = users.filter((u) => {
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.section.toLowerCase().includes(q);
    return matchesRole && matchesSearch;
  });

  const countByRole = (r: UserRole) => users.filter((u) => u.role === r).length;

  const handleExportCsv = () => {
    downloadCsv(
      'school-directory.csv',
      ['Name', 'Gmail', 'Role', 'Section', 'Subject', 'Roll No', 'Parent Gmail'],
      users.map((u) => [
        u.name,
        u.email,
        u.role,
        u.section,
        u.subject ?? '',
        u.rollNo || '',
        u.parentEmail ?? '',
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Manage Admins & Students
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Add Gmail addresses for <span className="font-semibold text-slate-800">Admins / Teachers</span> or <span className="font-semibold text-slate-800">Students / Parents</span>. Parents access updates inside the Student portal, and teachers use the Admin portal.
          </p>
        </div>

        {users.length > 0 && (
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer self-start"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export Directory CSV
          </button>
        )}
      </div>

      {/* Role Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-violet-200 bg-gradient-to-br from-violet-50 to-white p-4">
          <p className="text-xs font-medium text-violet-800">Admins / Teachers</p>
          <p className="mt-1 font-mono-tabular text-2xl font-bold text-violet-700">
            {countByRole('admin')}
          </p>
        </div>
        <div className="rounded-xl border border-sky-200 bg-gradient-to-br from-sky-50 to-white p-4">
          <p className="text-xs font-medium text-sky-800">Students / Parents</p>
          <p className="mt-1 font-mono-tabular text-2xl font-bold text-sky-700">
            {countByRole('student')}
          </p>
        </div>
      </div>

      {/* Add User Form */}
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
      >
        <div className="flex items-center gap-2 text-slate-900">
          <UserPlus className="h-4 w-4 text-sky-700" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold">
            Add School Member (Gmail Login)
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="dir-name" className="block text-xs font-medium text-slate-600">
              Full Name
            </label>
            <input
              id="dir-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Rohan Verma"
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-sky-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="dir-email" className="block text-xs font-medium text-slate-600">
              Gmail Address
            </label>
            <input
              id="dir-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@gmail.com"
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-sky-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="dir-role" className="block text-xs font-medium text-slate-600">
              Role
            </label>
            <select
              id="dir-role"
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-sky-600 focus:bg-white focus:outline-none"
            >
              <option value="student">Student (incl. Parent access)</option>
              <option value="admin">Admin (incl. Teacher access)</option>
            </select>
          </div>

          <div>
            <label htmlFor="dir-section" className="block text-xs font-medium text-slate-600">
              Class / Section
            </label>
            <input
              id="dir-section"
              type="text"
              value={section}
              onChange={(e) => setSection(e.target.value)}
              placeholder="9A"
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-sky-600 focus:bg-white focus:outline-none"
            />
          </div>

          {role === 'student' && (
            <>
              <div>
                <label htmlFor="dir-roll" className="block text-xs font-medium text-slate-600">
                  Roll Number
                </label>
                <input
                  id="dir-roll"
                  type="number"
                  min={1}
                  max={9999}
                  value={rollNo}
                  onChange={(e) => setRollNo(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-mono-tabular focus:border-sky-600 focus:bg-white focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="dir-parent-email" className="block text-xs font-medium text-slate-600">
                  Parent Gmail (optional)
                </label>
                <input
                  id="dir-parent-email"
                  type="email"
                  value={parentEmail}
                  onChange={(e) => setParentEmail(e.target.value)}
                  placeholder="parent@gmail.com"
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-sky-600 focus:bg-white focus:outline-none"
                />
              </div>
            </>
          )}

          {role === 'admin' && (
            <div className="sm:col-span-2">
              <label htmlFor="dir-subject" className="block text-xs font-medium text-slate-600">
                Department / Subject (optional)
              </label>
              <input
                id="dir-subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Physics or Administration"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-sky-600 focus:bg-white focus:outline-none"
              />
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-600">{feedback ?? 'Authorized emails can log in immediately using Google Sign-In.'}</p>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            {saving ? 'Adding...' : 'Add to Directory'}
          </button>
        </div>
      </form>

      {/* Directory Table */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 overflow-x-auto">
            {(['all', 'admin', 'student'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize cursor-pointer whitespace-nowrap ${
                  roleFilter === r ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or Gmail..."
            className="w-full sm:w-64 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm focus:border-sky-600 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="overflow-x-auto">
          {filtered.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              No school members added yet. Add a student or teacher Gmail above.
            </p>
          ) : (
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="px-5 py-2.5">Name</th>
                  <th className="px-3 py-2.5">Gmail Address</th>
                  <th className="px-3 py-2.5">Role</th>
                  <th className="px-3 py-2.5">Section / Subject</th>
                  <th className="px-5 py-2.5 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-semibold text-slate-900">{user.name}</td>
                    <td className="px-3 py-3 font-mono-tabular text-xs text-slate-600">
                      {user.email}
                    </td>
                    <td className="px-3 py-3 capitalize font-medium text-sky-800">
                      {user.role}
                    </td>
                    <td className="px-3 py-3 text-slate-600">
                      {user.role === 'admin'
                        ? user.subject || user.section
                        : `Grade ${user.section}${user.rollNo ? ` · Roll ${user.rollNo}` : ''}`}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => void onDeleteUser(user)}
                        aria-label={`Remove ${user.name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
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
