import { Download } from 'lucide-react';
import {
  SUBJECTS,
  getGradeLetter,
  getStudentAverage,
  type StudentRecord,
  type UserRole,
} from '../../data/schoolStore';
import { downloadCsv } from '../../lib/csv';

interface GradesViewProps {
  role: UserRole;
  students: StudentRecord[];
  activeStudentId: string;
  onUpdateMark: (studentId: string, subject: string, value: number) => void;
}

const SUBJECT_BAR: Record<string, string> = {
  Mathematics: 'bg-indigo-600',
  Physics: 'bg-sky-600',
  Chemistry: 'bg-teal-600',
  English: 'bg-violet-600',
  'Computer Science': 'bg-emerald-600',
  History: 'bg-amber-500',
};

export function GradesView({
  role,
  students,
  activeStudentId,
  onUpdateMark,
}: GradesViewProps) {
  const canEdit = role === 'admin';
  const activeStudent = students.find((s) => s.id === activeStudentId) ?? students[0];

  const handleExportCsv = () => {
    downloadCsv(
      'term-marksheet.csv',
      ['Roll No', 'Student', 'Section', ...SUBJECTS, 'Average (%)', 'Grade'],
      students.map((s) => {
        const avg = getStudentAverage(s);
        return [
          s.rollNo,
          s.name,
          s.section,
          ...SUBJECTS.map((sub) => s.marks[sub] ?? 0),
          avg.toFixed(1),
          getGradeLetter(avg),
        ];
      })
    );
  };

  if (!canEdit) {
    if (!activeStudent) {
      return (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <h1 className="font-display text-xl font-bold text-slate-900">Report Card</h1>
          <p className="mt-2 text-sm text-slate-500">
            No marksheet is linked to this account yet.
          </p>
        </div>
      );
    }

    const avg = getStudentAverage(activeStudent);
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Term Report Card — {activeStudent.name}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Grade {activeStudent.section} · Roll {String(activeStudent.rollNo).padStart(2, '0')}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-xs text-slate-500">Overall Average</p>
            <p className="font-mono-tabular text-3xl font-bold text-indigo-700">
              {avg.toFixed(1)}% ({getGradeLetter(avg)})
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="px-5 py-3">Subject</th>
                <th className="px-3 py-3 w-1/3">Progress</th>
                <th className="px-3 py-3 text-right">Marks</th>
                <th className="px-5 py-3 text-right">Grade</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {SUBJECTS.map((subject) => {
                const score = activeStudent.marks[subject] ?? 0;
                return (
                  <tr key={subject}>
                    <td className="px-5 py-3.5 font-medium text-slate-900">{subject}</td>
                    <td className="px-3 py-3.5">
                      <div className="h-2.5 w-full max-w-[200px] overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${SUBJECT_BAR[subject] ?? 'bg-sky-600'} transition-all duration-200`}
                          style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
                        />
                      </div>
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono-tabular font-semibold text-slate-900">
                      {score} / 100
                    </td>
                    <td className="px-5 py-3.5 text-right font-semibold text-indigo-700">
                      {getGradeLetter(score)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Exams & Marksheet
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Edit any mark (0–100) inline to recalculate averages and update Student & Parent report cards immediately.
          </p>
        </div>

        {students.length > 0 && (
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 whitespace-nowrap cursor-pointer self-start"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export Marksheet CSV
          </button>
        )}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
        {students.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">
            No students enrolled yet. Add students in Manage Users to record exam marks.
          </p>
        ) : (
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="px-4 py-3">Roll</th>
                <th className="px-3 py-3">Student</th>
                {SUBJECTS.map((sub) => (
                  <th key={sub} className="px-2 py-3 text-right whitespace-nowrap">
                    {sub === 'Computer Science' ? 'CS' : sub === 'Mathematics' ? 'Maths' : sub}
                  </th>
                ))}
                <th className="px-3 py-3 text-right">Avg %</th>
                <th className="px-4 py-3 text-right">Grade</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.map((stu) => {
                const avg = getStudentAverage(stu);
                return (
                  <tr key={stu.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 font-mono-tabular text-xs text-slate-500">
                      {String(stu.rollNo).padStart(2, '0')}
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-slate-900 whitespace-nowrap">
                      {stu.name}
                    </td>
                    {SUBJECTS.map((sub) => (
                      <td key={sub} className="px-2 py-2.5 text-right">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={stu.marks[sub] ?? 0}
                          aria-label={`${stu.name} ${sub} mark`}
                          onChange={(e) => {
                            const raw = Number(e.target.value);
                            const clamped = Number.isNaN(raw)
                              ? 0
                              : Math.min(100, Math.max(0, Math.round(raw)));
                            onUpdateMark(stu.id, sub, clamped);
                          }}
                          className="w-14 rounded-md border border-slate-200 bg-slate-50 px-1.5 py-1 text-right font-mono-tabular text-xs text-slate-900 focus:border-indigo-600 focus:bg-white focus:outline-none"
                        />
                      </td>
                    ))}
                    <td className="px-3 py-2.5 text-right font-mono-tabular font-semibold text-slate-900">
                      {avg.toFixed(1)}%
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold text-indigo-700">
                      {getGradeLetter(avg)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
