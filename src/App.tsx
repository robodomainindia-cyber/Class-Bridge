/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  Award,
  BarChart3,
  Bell,
  BookMarked,
  BookOpen,
  Bus,
  CalendarClock,
  CalendarDays,
  CalendarOff,
  CheckSquare,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import {
  ROLE_NAV_ITEMS,
  getStudentAverage,
  type AttendanceStatus,
  type AssignmentItem,
  type DirectoryUser,
  type FeeItem,
  type LeaveRequest,
  type LibraryBook,
  type NoticeItem,
  type PortalSection,
  type SchoolEvent,
  type SchoolState,
  type TimetableSlot,
  type TransportRoute,
  type UserRole,
} from './data/schoolStore';
import { auth, googleProvider } from './lib/firebase';
import {
  addDirectoryUserRecord,
  createAssignmentRecord,
  createFeeInvoiceRecord,
  createLeaveRecord,
  createLibraryBook,
  createNoticeRecord,
  createSchoolEvent,
  createSubmissionRecord,
  createTimetableSlot,
  createTransportRoute,
  deleteAssignmentRecord,
  deleteDirectoryUserRecord,
  deleteFeeInvoiceRecord,
  deleteLibraryBook,
  deleteNoticeRecord,
  deleteSchoolEvent,
  deleteTimetableSlot,
  deleteTransportRoute,
  gradeAssignmentSubmissions,
  loadPortalData,
  markFeePaidRecord,
  resolveUserAccess,
  sendMessageRecord,
  toggleLibraryBookIssue,
  updateLeaveStatusRecord,
  updateStudentAttendance,
  updateStudentMarks,
  updateTransportStatus,
} from './lib/schoolFirestore';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginScreen } from './components/LoginScreen';
import { GeminiSidebar } from './components/GeminiSidebar';
import { OverviewView } from './components/portal/OverviewView';
import { AnalyticsView } from './components/portal/AnalyticsView';
import { ManageUsersView } from './components/portal/ManageUsersView';
import { AttendanceView } from './components/portal/AttendanceView';
import { TimetableView } from './components/portal/TimetableView';
import { AssignmentsView } from './components/portal/AssignmentsView';
import { GradesView } from './components/portal/GradesView';
import { NoticesView } from './components/portal/NoticesView';
import { FeesView } from './components/portal/FeesView';
import { LeavesView } from './components/portal/LeavesView';
import { LibraryView } from './components/portal/LibraryView';
import { TransportView } from './components/portal/TransportView';
import { EventsView } from './components/portal/EventsView';
import { MessagesView } from './components/portal/MessagesView';

const SECTION_META: Record<
  PortalSection,
  { label: string; icon: typeof LayoutDashboard; iconColor: string }
> = {
  overview: { label: 'Overview', icon: LayoutDashboard, iconColor: 'text-sky-300' },
  analytics: { label: 'Analytics', icon: BarChart3, iconColor: 'text-violet-300' },
  users: { label: 'Manage Users', icon: Users, iconColor: 'text-indigo-300' },
  attendance: { label: 'Attendance', icon: CheckSquare, iconColor: 'text-emerald-300' },
  timetable: { label: 'Timetable', icon: CalendarClock, iconColor: 'text-cyan-300' },
  assignments: { label: 'Assignments', icon: BookOpen, iconColor: 'text-blue-300' },
  grades: { label: 'Exams & Grades', icon: Award, iconColor: 'text-amber-300' },
  notices: { label: 'Notices', icon: Bell, iconColor: 'text-rose-300' },
  fees: { label: 'Fees & Dues', icon: CreditCard, iconColor: 'text-teal-300' },
  leaves: { label: 'Leave Requests', icon: CalendarOff, iconColor: 'text-orange-300' },
  library: { label: 'Library', icon: BookMarked, iconColor: 'text-purple-300' },
  transport: { label: 'Bus Tracker', icon: Bus, iconColor: 'text-sky-300' },
  events: { label: 'Events', icon: CalendarDays, iconColor: 'text-lime-300' },
  messages: { label: 'Messages', icon: MessageSquare, iconColor: 'text-indigo-300' },
};

const EMPTY_STATE: SchoolState = {
  activeStudentId: '',
  directory: [],
  students: [],
  assignments: [],
  timetable: [],
  notices: [],
  fees: [],
  leaves: [],
  messages: [],
  library: [],
  transport: [],
  events: [],
};

function PortalApp() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [assignedRole, setAssignedRole] = useState<UserRole | null>(null);
  const [previewRole, setPreviewRole] = useState<UserRole | null>(null);
  const [isAdminUser, setIsAdminUser] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);

  const [section, setSection] = useState<PortalSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [geminiOpen, setGeminiOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1280 : true
  );
  const [state, setState] = useState<SchoolState>(EMPTY_STATE);
  const [dataLoading, setDataLoading] = useState(false);

  const activeRole: UserRole = (isAdminUser && previewRole ? previewRole : assignedRole) || 'student';

  const refreshData = useCallback(async (user: User, role: UserRole) => {
    if (!user.email) return;
    setDataLoading(true);
    try {
      const loaded = await loadPortalData(role, user.email, user.uid);
      setState({
        ...loaded,
        activeStudentId: loaded.students[0]?.id ?? '',
      });
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setLoginError(null);
      if (!user || !user.email) {
        setAssignedRole(null);
        setPreviewRole(null);
        setIsAdminUser(false);
        setPendingEmail(null);
        setState(EMPTY_STATE);
        setAuthReady(true);
        return;
      }

      try {
        const access = await resolveUserAccess(user.uid, user.email);
        if (!access.role) {
          setAssignedRole(null);
          setIsAdminUser(false);
          setPendingEmail(user.email);
        } else {
          setPendingEmail(null);
          setAssignedRole(access.role);
          setIsAdminUser(access.isAdminUser);
          setDisplayName(access.displayName || user.displayName || user.email.split('@')[0]);
          await refreshData(user, access.role);
        }
      } catch (err) {
        setLoginError(err instanceof Error ? err.message : 'Unable to verify school account.');
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, [refreshData]);

  const handleGoogleLogin = async (intent: 'member' | 'admin') => {
    setLoginLoading(true);
    setLoginError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const user = cred.user;
      if (!user.email) {
        throw new Error('Google account did not return an email address.');
      }
      const access = await resolveUserAccess(user.uid, user.email);
      if (intent === 'admin' && !access.isAdminUser) {
        await signOut(auth);
        setLoginError(
          `The account ${user.email} is not registered as a school administrator.`
        );
        return;
      }
      if (!access.role) {
        setPendingEmail(user.email);
        return;
      }
      setPendingEmail(null);
      setAssignedRole(access.role);
      setIsAdminUser(access.isAdminUser);
      setPreviewRole(null);
      setDisplayName(access.displayName || user.displayName || user.email.split('@')[0]);
      setSection('overview');
      await refreshData(user, access.role);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sign in failed.';
      if (!message.includes('popup-closed-by-user')) {
        setLoginError(message);
      }
    } finally {
      setLoginLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setAssignedRole(null);
    setPreviewRole(null);
    setIsAdminUser(false);
    setPendingEmail(null);
    setState(EMPTY_STATE);
    setSection('overview');
  };

  const schoolContext = useMemo(() => {
    const present = state.students.filter((s) => s.todayStatus === 'Present').length;
    const absent = state.students.filter((s) => s.todayStatus === 'Absent').length;
    const avg = state.students.length
      ? (
          state.students.reduce((sum, s) => sum + getStudentAverage(s), 0) /
          state.students.length
        ).toFixed(1)
      : 'N/A';
    const pendingFees = state.fees
      .filter((f) => f.status !== 'Paid')
      .reduce((sum, f) => sum + f.amount, 0);
    return [
      `Students in view: ${state.students.length} (Present: ${present}, Absent: ${absent})`,
      `Class Average: ${avg}%`,
      `Timetable Periods: ${state.timetable.length}`,
      `Assignments: ${state.assignments.length}`,
      `Notices: ${state.notices.length}`,
      `Pending Fees: ₹${pendingFees}`,
      `Library Books: ${state.library.length}`,
      `Bus Routes: ${state.transport.length}`,
      `Upcoming Events: ${state.events.length}`,
    ].join(' | ');
  }, [state]);

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-indigo-950 via-slate-950 to-sky-950 text-slate-300">
        <div className="text-center">
          <p className="font-display text-2xl font-bold text-white">ClassBridge</p>
          <p className="mt-2 text-xs text-indigo-200">Loading school portal...</p>
        </div>
      </div>
    );
  }

  if (!firebaseUser || !assignedRole) {
    return (
      <LoginScreen
        onGoogleLogin={handleGoogleLogin}
        isLoading={loginLoading}
        errorMessage={loginError}
        pendingEmail={pendingEmail}
        onSignOut={handleSignOut}
      />
    );
  }

  const allowedNav = ROLE_NAV_ITEMS[activeRole];
  const activeStudent =
    state.students.find((s) => s.id === state.activeStudentId) ?? state.students[0];
  const pendingLeavesCount = state.leaves.filter((l) => l.status === 'Pending').length;

  const reload = async () => {
    await refreshData(firebaseUser, assignedRole);
  };

  // Actions
  const handleAddUser = async (payload: {
    name: string;
    email: string;
    role: UserRole;
    section: string;
    subject: string;
    rollNo: number;
    parentEmail: string;
  }) => {
    await addDirectoryUserRecord(firebaseUser.uid, payload);
    await reload();
  };

  const handleDeleteUser = async (u: DirectoryUser) => {
    await deleteDirectoryUserRecord(u);
    await reload();
  };

  const handleUpdateAttendance = async (studentId: string, status: AttendanceStatus) => {
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id === studentId ? { ...s, todayStatus: status } : s
      ),
    }));
    await updateStudentAttendance(studentId, status);
  };

  const handleMarkAllPresent = async () => {
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) => ({ ...s, todayStatus: 'Present' })),
    }));
    await Promise.all(
      state.students.map((s) => updateStudentAttendance(s.id, 'Present'))
    );
  };

  const handleUpdateMark = async (studentId: string, subject: string, value: number) => {
    const target = state.students.find((s) => s.id === studentId);
    if (!target) return;
    const nextMarks = { ...target.marks, [subject]: value };
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id === studentId ? { ...s, marks: nextMarks } : s
      ),
    }));
    await updateStudentMarks(studentId, nextMarks);
  };

  const handleAddTimetableSlot = async (slot: Omit<TimetableSlot, 'id'>) => {
    await createTimetableSlot(slot);
    await reload();
  };

  const handleDeleteTimetableSlot = async (id: string) => {
    await deleteTimetableSlot(id);
    await reload();
  };

  const handleAddAssignment = async (
    item: Omit<
      AssignmentItem,
      'id' | 'submittedByStudent' | 'submissionNote' | 'gradeAwarded' | 'createdByUid'
    >
  ) => {
    await createAssignmentRecord(firebaseUser.uid, item);
    await reload();
  };

  const handleSubmitAssignment = async (assignmentId: string, note: string) => {
    await createSubmissionRecord(
      assignmentId,
      firebaseUser.uid,
      firebaseUser.email || '',
      displayName,
      note
    );
    await reload();
  };

  const handleDeleteAssignment = async (id: string) => {
    await deleteAssignmentRecord(id);
    await reload();
  };

  const handleGradeAssignment = async (id: string, grade: string) => {
    await gradeAssignmentSubmissions(id, grade);
    await reload();
  };

  const handleAddNotice = async (item: Omit<NoticeItem, 'id' | 'date' | 'createdByUid'>) => {
    await createNoticeRecord(firebaseUser.uid, item);
    await reload();
  };

  const handleDeleteNotice = async (id: string) => {
    await deleteNoticeRecord(id);
    await reload();
  };

  const handleAddFeeInvoice = async (
    invoice: Omit<FeeItem, 'id' | 'status' | 'paidOn' | 'receiptNo'>
  ) => {
    await createFeeInvoiceRecord(invoice);
    await reload();
  };

  const handleDeleteFeeInvoice = async (feeId: string) => {
    await deleteFeeInvoiceRecord(feeId);
    await reload();
  };

  const handleMarkFeePaid = async (feeId: string) => {
    await markFeePaidRecord(feeId);
    await reload();
  };

  const handleAddLeave = async (
    req: Omit<
      LeaveRequest,
      'id' | 'status' | 'studentEmail' | 'parentEmail' | 'submittedByUid'
    >
  ) => {
    await createLeaveRecord(
      firebaseUser.uid,
      activeStudent?.ownerEmail || firebaseUser.email || '',
      activeStudent?.parentEmail || firebaseUser.email || '',
      req
    );
    await reload();
  };

  const handleUpdateLeaveStatus = async (id: string, status: 'Approved' | 'Declined') => {
    await updateLeaveStatusRecord(id, status);
    await reload();
  };

  const handleSendMessage = async (senderRole: 'admin' | 'student', text: string) => {
    await sendMessageRecord(firebaseUser.uid, senderRole, displayName, text);
    await reload();
  };

  const handleAddBook = async (book: Omit<LibraryBook, 'id' | 'status'>) => {
    await createLibraryBook(book);
    await reload();
  };

  const handleToggleIssue = async (book: LibraryBook, studentName: string) => {
    await toggleLibraryBookIssue(book, studentName);
    await reload();
  };

  const handleDeleteBook = async (id: string) => {
    await deleteLibraryBook(id);
    await reload();
  };

  const handleAddRoute = async (route: Omit<TransportRoute, 'id'>) => {
    await createTransportRoute(route);
    await reload();
  };

  const handleUpdateRouteStatus = async (
    route: TransportRoute,
    nextStatus: TransportRoute['status']
  ) => {
    await updateTransportStatus(route.id, nextStatus);
    await reload();
  };

  const handleDeleteRoute = async (id: string) => {
    await deleteTransportRoute(id);
    await reload();
  };

  const handleAddEvent = async (ev: Omit<SchoolEvent, 'id' | 'createdByUid'>) => {
    await createSchoolEvent(firebaseUser.uid, ev);
    await reload();
  };

  const handleDeleteEvent = async (id: string) => {
    await deleteSchoolEvent(id);
    await reload();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-gradient-to-b from-indigo-950 via-slate-950 to-slate-950 text-slate-200">
      {/* Brand Wordmark */}
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
        <span className="font-display text-xl font-bold tracking-tight bg-gradient-to-r from-white via-sky-200 to-indigo-200 bg-clip-text text-transparent">
          ClassBridge
        </span>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation menu"
          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-white/10 lg:hidden cursor-pointer"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Admin View Switcher */}
      {isAdminUser && (
        <div className="border-b border-white/10 p-3.5">
          <p className="mb-1.5 text-[11px] font-medium text-indigo-200/80">Switch View</p>
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-white/5 p-1">
            {(['admin', 'student'] as UserRole[]).map((r) => {
              const active = activeRole === r;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    setPreviewRole(r === 'admin' ? null : r);
                    if (!ROLE_NAV_ITEMS[r].includes(section)) {
                      setSection('overview');
                    }
                  }}
                  className={`rounded-md px-2 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-indigo-500 to-sky-500 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {r}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Navigation Links */}
      <nav aria-label="Portal modules" className="flex-1 overflow-y-auto p-3 space-y-0.5">
        {allowedNav.map((key) => {
          const { label, icon: Icon, iconColor } = SECTION_META[key];
          const active = section === key;
          const badge =
            key === 'leaves' && activeRole === 'admin' && pendingLeavesCount > 0;
          return (
            <button
              key={key}
              type="button"
              onClick={() => {
                setSection(key);
                setMobileMenuOpen(false);
              }}
              className={`flex w-full items-center justify-between gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-gradient-to-r from-indigo-600/80 to-sky-600/60 text-white shadow-xs'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon
                  className={`h-4 w-4 shrink-0 ${active ? 'text-white' : iconColor}`}
                  aria-hidden="true"
                />
                {label}
              </span>
              {badge && (
                <span className="font-mono-tabular text-xs font-semibold text-amber-300">
                  {pendingLeavesCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Signed-in User Footer */}
      <div className="border-t border-white/10 p-4 space-y-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white">{displayName}</p>
          <p className="truncate font-mono-tabular text-[11px] text-indigo-200/80">
            {firebaseUser.email}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleSignOut()}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/15 cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Left Navigation Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[82vw] shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Center Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-indigo-100 bg-white/95 px-4 backdrop-blur-sm sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-2 text-sm text-slate-500 min-w-0 truncate">
              <span className="hidden sm:inline capitalize whitespace-nowrap">
                {activeRole} Portal
              </span>
              <span className="hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-indigo-950 truncate">
                {SECTION_META[section].label}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setGeminiOpen((open) => !open)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              geminiOpen
                ? 'bg-gradient-to-r from-indigo-600 to-sky-600 text-white hover:from-indigo-700 hover:to-sky-700'
                : 'border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            {geminiOpen ? 'Hide Gemini' : 'Gemini Sidebar'}
          </button>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
          {dataLoading && state.students.length === 0 && state.notices.length === 0 ? (
            <div className="space-y-4">
              <div className="h-36 animate-pulse rounded-2xl bg-slate-200" />
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="h-24 animate-pulse rounded-xl bg-slate-200" />
                ))}
              </div>
            </div>
          ) : (
            <>
              {section === 'overview' && (
                <OverviewView
                  role={activeRole}
                  userName={displayName}
                  state={state}
                  onSelectSection={setSection}
                  onOpenAssistant={() => setGeminiOpen(true)}
                />
              )}
              {section === 'analytics' && activeRole === 'admin' && (
                <AnalyticsView role={activeRole} state={state} />
              )}
              {section === 'users' && isAdminUser && (
                <ManageUsersView
                  users={state.directory}
                  onAddUser={handleAddUser}
                  onDeleteUser={handleDeleteUser}
                />
              )}
              {section === 'attendance' && (
                <AttendanceView
                  role={activeRole}
                  students={state.students}
                  activeStudentId={state.activeStudentId}
                  onUpdateStatus={(id, st) => void handleUpdateAttendance(id, st)}
                  onMarkAllPresent={() => void handleMarkAllPresent()}
                />
              )}
              {section === 'timetable' && (
                <TimetableView
                  role={activeRole}
                  slots={state.timetable}
                  onAddSlot={handleAddTimetableSlot}
                  onDeleteSlot={handleDeleteTimetableSlot}
                />
              )}
              {section === 'assignments' && (
                <AssignmentsView
                  role={activeRole}
                  currentUserName={displayName}
                  assignments={state.assignments}
                  onAddAssignment={(item) => void handleAddAssignment(item)}
                  onSubmitAssignment={(id, note) => void handleSubmitAssignment(id, note)}
                  onGradeAssignment={(id, grade) => void handleGradeAssignment(id, grade)}
                  onDeleteAssignment={(id) => void handleDeleteAssignment(id)}
                />
              )}
              {section === 'grades' && (
                <GradesView
                  role={activeRole}
                  students={state.students}
                  activeStudentId={state.activeStudentId}
                  onUpdateMark={(id, sub, val) => void handleUpdateMark(id, sub, val)}
                />
              )}
              {section === 'notices' && (
                <NoticesView
                  role={activeRole}
                  currentUserName={displayName}
                  notices={state.notices}
                  onAddNotice={(item) => void handleAddNotice(item)}
                  onDeleteNotice={(id) => void handleDeleteNotice(id)}
                />
              )}
              {section === 'fees' && (
                <FeesView
                  role={activeRole}
                  fees={state.fees}
                  students={state.students}
                  activeStudentName={activeStudent?.name || displayName}
                  onAddInvoice={handleAddFeeInvoice}
                  onDeleteInvoice={handleDeleteFeeInvoice}
                  onMarkFeePaid={(id) => void handleMarkFeePaid(id)}
                />
              )}
              {section === 'leaves' && (
                <LeavesView
                  role={activeRole}
                  currentUserName={displayName}
                  leaves={state.leaves}
                  activeStudentName={activeStudent?.name || displayName}
                  onAddLeave={(req) => void handleAddLeave(req)}
                  onUpdateLeaveStatus={(id, st) => void handleUpdateLeaveStatus(id, st)}
                />
              )}
              {section === 'library' && (
                <LibraryView
                  role={activeRole}
                  books={state.library}
                  onAddBook={handleAddBook}
                  onToggleIssue={handleToggleIssue}
                  onDeleteBook={handleDeleteBook}
                />
              )}
              {section === 'transport' && (
                <TransportView
                  role={activeRole}
                  routes={state.transport}
                  onAddRoute={handleAddRoute}
                  onUpdateStatus={handleUpdateRouteStatus}
                  onDeleteRoute={handleDeleteRoute}
                />
              )}
              {section === 'events' && (
                <EventsView
                  role={activeRole}
                  events={state.events}
                  onAddEvent={handleAddEvent}
                  onDeleteEvent={handleDeleteEvent}
                />
              )}
              {section === 'messages' && (
                <MessagesView
                  role={activeRole}
                  currentUserName={displayName}
                  messages={state.messages}
                  onSendMessage={(sr, text) => void handleSendMessage(sr, text)}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Right Persistent Gemini AI Sidebar */}
      <GeminiSidebar
        isOpen={geminiOpen}
        onClose={() => setGeminiOpen(false)}
        userRole={activeRole}
        activeSection={section}
        schoolContext={schoolContext}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PortalApp />
    </ErrorBoundary>
  );
}
