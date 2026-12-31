import {
  AlertCircle,
  CheckCircle2,
  Clock,
  XCircle,
} from 'lucide-react';

interface StatusTextProps {
  status: string;
}

export function StatusText({ status }: StatusTextProps) {
  const s = status.toLowerCase();
  if (
    s === 'present' ||
    s === 'paid' ||
    s === 'approved' ||
    s === 'submitted' ||
    s === 'available' ||
    s === 'on time' ||
    s === 'completed' ||
    s === 'graded'
  ) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        {status}
      </span>
    );
  }
  if (s === 'absent' || s === 'overdue' || s === 'declined' || s === 'delayed') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 whitespace-nowrap">
        <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        {status}
      </span>
    );
  }
  if (s === 'late' || s === 'pending' || s === 'excused' || s === 'issued') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        {status}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 whitespace-nowrap">
      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {status}
    </span>
  );
}
