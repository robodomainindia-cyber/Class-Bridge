export type UserRole = 'admin' | 'student';

export type PortalSection =
  | 'overview'
  | 'analytics'
  | 'users'
  | 'attendance'
  | 'timetable'
  | 'assignments'
  | 'grades'
  | 'notices'
  | 'fees'
  | 'leaves'
  | 'library'
  | 'transport'
  | 'events'
  | 'messages';

export type AttendanceStatus = 'Present' | 'Absent' | 'Late' | 'Excused';

export type Weekday = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';

export const WEEKDAYS: Weekday[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const SUBJECTS = [
  'Mathematics',
  'Physics',
  'Chemistry',
  'English',
  'Computer Science',
  'History',
] as const;

export interface DirectoryUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  section: string;
  subject?: string;
  rollNo?: number;
  parentEmail?: string;
  createdByUid: string;
}

export interface StudentRecord {
  id: string;
  rollNo: number;
  name: string;
  section: string;
  parentName: string;
  ownerEmail: string;
  parentEmail: string;
  attendanceHistoryPct: number;
  todayStatus: AttendanceStatus;
  marks: Record<string, number>;
}

export interface AssignmentItem {
  id: string;
  title: string;
  subject: string;
  dueDate: string;
  instructions: string;
  postedBy: string;
  createdByUid: string;
  submittedByStudent: boolean;
  submissionNote: string;
  gradeAwarded: string;
}

export interface TimetableSlot {
  id: string;
  day: Weekday;
  period: number;
  time: string;
  section: string;
  subject: string;
  teacher: string;
  room: string;
}

export interface NoticeItem {
  id: string;
  title: string;
  body: string;
  audience: 'All' | 'Students' | 'Parents' | 'Teachers';
  author: string;
  date: string;
  createdByUid: string;
}

export interface FeeItem {
  id: string;
  studentName: string;
  studentEmail: string;
  parentEmail: string;
  title: string;
  dueDate: string;
  amount: number;
  status: 'Paid' | 'Pending' | 'Overdue';
  paidOn?: string;
  receiptNo?: string;
}

export interface LeaveRequest {
  id: string;
  studentName: string;
  studentEmail: string;
  parentEmail: string;
  dateRange: string;
  reason: string;
  submittedBy: string;
  submittedByUid: string;
  status: 'Pending' | 'Approved' | 'Declined';
}

export interface MessageItem {
  id: string;
  senderRole: 'admin' | 'student';
  senderName: string;
  senderUid: string;
  text: string;
  time: string;
}

export interface LibraryBook {
  id: string;
  title: string;
  author: string;
  category: string;
  isbn: string;
  status: 'Available' | 'Issued';
  issuedToName?: string;
  dueDate?: string;
}

export interface TransportRoute {
  id: string;
  routeCode: string;
  routeName: string;
  driverName: string;
  vehicleNo: string;
  currentStop: string;
  nextStop: string;
  etaMinutes: number;
  status: 'On Time' | 'Delayed' | 'Completed';
}

export interface SchoolEvent {
  id: string;
  title: string;
  date: string;
  time: string;
  category: 'Academic' | 'Sports' | 'Competition' | 'Holiday' | 'Meeting';
  location: string;
  description: string;
  createdByUid: string;
}

export interface SchoolState {
  activeStudentId: string;
  directory: DirectoryUser[];
  students: StudentRecord[];
  assignments: AssignmentItem[];
  timetable: TimetableSlot[];
  notices: NoticeItem[];
  fees: FeeItem[];
  leaves: LeaveRequest[];
  messages: MessageItem[];
  library: LibraryBook[];
  transport: TransportRoute[];
  events: SchoolEvent[];
}

export function getGradeLetter(score: number): string {
  if (score >= 90) return 'A+';
  if (score >= 82) return 'A';
  if (score >= 74) return 'B+';
  if (score >= 66) return 'B';
  if (score >= 55) return 'C';
  return 'D';
}

export function getStudentAverage(student: StudentRecord): number {
  const vals = Object.values(student.marks);
  if (vals.length === 0) return 0;
  return Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10;
}

export function getTodayWeekday(): Weekday {
  const map: Weekday[] = ['Mon', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return map[new Date().getDay()] ?? 'Mon';
}

export function getFormattedToday(): string {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export const ROLE_NAV_ITEMS: Record<UserRole, PortalSection[]> = {
  admin: [
    'overview',
    'analytics',
    'users',
    'attendance',
    'timetable',
    'assignments',
    'grades',
    'notices',
    'fees',
    'leaves',
    'library',
    'transport',
    'events',
    'messages',
  ],
  student: [
    'overview',
    'attendance',
    'timetable',
    'assignments',
    'grades',
    'fees',
    'notices',
    'leaves',
    'library',
    'transport',
    'events',
    'messages',
  ],
};
