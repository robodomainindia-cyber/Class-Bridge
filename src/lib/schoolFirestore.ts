import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  or,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  BOOTSTRAP_ADMIN_EMAILS,
  OperationType,
  db,
  encodeEmailKey,
  handleFirestoreError,
} from './firebase';
import type {
  AssignmentItem,
  AttendanceStatus,
  DirectoryUser,
  FeeItem,
  LeaveRequest,
  LibraryBook,
  MessageItem,
  NoticeItem,
  SchoolEvent,
  StudentRecord,
  TimetableSlot,
  TransportRoute,
  UserRole,
  Weekday,
} from '../data/schoolStore';

export async function resolveUserAccess(
  uid: string,
  rawEmail: string
): Promise<{ role: UserRole | null; displayName: string | null; isAdminUser: boolean }> {
  const email = rawEmail.trim().toLowerCase();

  if (BOOTSTRAP_ADMIN_EMAILS.includes(email)) {
    return { role: 'admin', displayName: 'School Admin', isAdminUser: true };
  }

  try {
    const adminSnap = await getDoc(doc(db, 'admins', uid));
    if (adminSnap.exists()) {
      return { role: 'admin', displayName: 'School Admin', isAdminUser: true };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `admins/${uid}`);
  }

  const key = encodeEmailKey(email);
  try {
    const dirSnap = await getDoc(doc(db, 'directory', key));
    if (dirSnap.exists()) {
      const data = dirSnap.data() as { role: string; name: string };
      const normalizedRole: UserRole =
        data.role === 'admin' || data.role === 'teacher' ? 'admin' : 'student';
      return {
        role: normalizedRole,
        displayName: data.name || email.split('@')[0],
        isAdminUser: normalizedRole === 'admin',
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `directory/${key}`);
  }

  return { role: null, displayName: null, isAdminUser: false };
}

export async function loadPortalData(
  role: UserRole,
  email: string,
  uid: string
): Promise<{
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
}> {
  const normEmail = email.trim().toLowerCase();
  const isStaff = role === 'admin';

  const safeFetch = async <T,>(
    path: string,
    q: ReturnType<typeof query>,
    mapper: (id: string, data: Record<string, unknown>) => T
  ): Promise<T[]> => {
    try {
      const snap = await getDocs(q);
      return snap.docs.map((d) => mapper(d.id, d.data() as Record<string, unknown>));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  };

  const directory =
    role === 'admin'
      ? await safeFetch<DirectoryUser>(
          'directory',
          query(collection(db, 'directory'), limit(100)),
          (id, d) => ({
            id,
            email: String(d.email || ''),
            name: String(d.name || ''),
            role: d.role === 'admin' || d.role === 'teacher' ? 'admin' : 'student',
            section: String(d.section || '9A'),
            subject: typeof d.subject === 'string' ? d.subject : '',
            rollNo: typeof d.rollNo === 'number' ? d.rollNo : 0,
            parentEmail: typeof d.parentEmail === 'string' ? d.parentEmail : '',
            createdByUid: String(d.createdByUid || ''),
          })
        )
      : [];

  const studentsQuery = isStaff
    ? query(collection(db, 'students'), limit(100))
    : query(
        collection(db, 'students'),
        or(
          where('ownerEmail', '==', normEmail),
          where('parentEmail', '==', normEmail)
        ),
        limit(20)
      );
  const students = await safeFetch<StudentRecord>('students', studentsQuery, (id, d) => ({
    id,
    rollNo: Number(d.rollNo || 0),
    name: String(d.name || ''),
    section: String(d.section || '9A'),
    parentName: String(d.parentName || ''),
    ownerEmail: String(d.ownerEmail || ''),
    parentEmail: String(d.parentEmail || ''),
    attendanceHistoryPct: Number(d.attendanceHistoryPct ?? 100),
    todayStatus: (d.todayStatus as AttendanceStatus) || 'Present',
    marks: (d.marks as Record<string, number>) || {},
  }));
  students.sort((a, b) => a.rollNo - b.rollNo);

  const assignmentsRaw = await safeFetch<AssignmentItem>(
    'assignments',
    query(collection(db, 'assignments'), limit(50)),
    (id, d) => ({
      id,
      title: String(d.title || ''),
      subject: String(d.subject || ''),
      dueDate: String(d.dueDate || ''),
      instructions: String(d.instructions || ''),
      postedBy: String(d.postedBy || ''),
      createdByUid: String(d.createdByUid || ''),
      submittedByStudent: false,
      submissionNote: '',
      gradeAwarded: 'Pending',
    })
  );

  const subQuery = isStaff
    ? query(collection(db, 'submissions'), limit(100))
    : query(
        collection(db, 'submissions'),
        where('studentEmail', '==', normEmail),
        limit(50)
      );
  const submissions = await safeFetch<{
    assignmentId: string;
    note: string;
    grade: string;
    studentEmail: string;
  }>('submissions', subQuery, (_id, d) => ({
    assignmentId: String(d.assignmentId || ''),
    note: String(d.note || ''),
    grade: String(d.grade || 'Pending'),
    studentEmail: String(d.studentEmail || ''),
  }));

  const assignments = assignmentsRaw.map((a) => {
    const match = submissions.find((s) => s.assignmentId === a.id);
    if (!match) return a;
    return {
      ...a,
      submittedByStudent: true,
      submissionNote: match.note,
      gradeAwarded: match.grade || 'Pending',
    };
  });

  const timetable = await safeFetch<TimetableSlot>(
    'timetable',
    query(collection(db, 'timetable'), limit(100)),
    (id, d) => ({
      id,
      day: (d.day as Weekday) || 'Mon',
      period: Number(d.period || 1),
      time: String(d.time || ''),
      section: String(d.section || '9A'),
      subject: String(d.subject || ''),
      teacher: String(d.teacher || ''),
      room: String(d.room || ''),
    })
  );
  timetable.sort((a, b) => a.period - b.period);

  const notices = await safeFetch<NoticeItem>(
    'notices',
    query(collection(db, 'notices'), limit(50)),
    (id, d) => ({
      id,
      title: String(d.title || ''),
      body: String(d.body || ''),
      audience: (d.audience as NoticeItem['audience']) || 'All',
      author: String(d.author || ''),
      date: String(d.dateLabel || ''),
      createdByUid: String(d.createdByUid || ''),
    })
  );

  const feesQuery =
    role === 'admin'
      ? query(collection(db, 'fees'), limit(100))
      : query(
          collection(db, 'fees'),
          or(
            where('studentEmail', '==', normEmail),
            where('parentEmail', '==', normEmail)
          ),
          limit(30)
        );
  const fees = feesQuery
    ? await safeFetch<FeeItem>('fees', feesQuery, (id, d) => ({
        id,
        studentName: String(d.studentName || ''),
        studentEmail: String(d.studentEmail || ''),
        parentEmail: String(d.parentEmail || ''),
        title: String(d.title || ''),
        dueDate: String(d.dueDate || ''),
        amount: Number(d.amount || 0),
        status: (d.status as FeeItem['status']) || 'Pending',
        paidOn: typeof d.paidOn === 'string' ? d.paidOn : undefined,
        receiptNo: typeof d.receiptNo === 'string' ? d.receiptNo : undefined,
      }))
    : [];

  const leavesQuery = isStaff
    ? query(collection(db, 'leaves'), limit(50))
    : query(
        collection(db, 'leaves'),
        or(
          where('studentEmail', '==', normEmail),
          where('parentEmail', '==', normEmail),
          where('submittedByUid', '==', uid)
        ),
        limit(30)
      );
  const leaves = await safeFetch<LeaveRequest>('leaves', leavesQuery, (id, d) => ({
    id,
    studentName: String(d.studentName || ''),
    studentEmail: String(d.studentEmail || ''),
    parentEmail: String(d.parentEmail || ''),
    dateRange: String(d.dateRange || ''),
    reason: String(d.reason || ''),
    submittedBy: String(d.submittedBy || ''),
    submittedByUid: String(d.submittedByUid || ''),
    status: (d.status as LeaveRequest['status']) || 'Pending',
  }));

  const messages = await safeFetch<MessageItem>(
    'messages',
    query(collection(db, 'messages'), limit(80)),
    (id, d) => ({
      id,
      senderRole:
        d.senderRole === 'admin' || d.senderRole === 'teacher' ? 'admin' : 'student',
      senderName: String(d.senderName || ''),
      senderUid: String(d.senderUid || ''),
      text: String(d.text || ''),
      time: String(d.timeLabel || ''),
    })
  );

  const library = await safeFetch<LibraryBook>(
    'library',
    query(collection(db, 'library'), limit(60)),
    (id, d) => ({
      id,
      title: String(d.title || ''),
      author: String(d.author || ''),
      category: String(d.category || ''),
      isbn: String(d.isbn || ''),
      status: (d.status as LibraryBook['status']) || 'Available',
      issuedToName: typeof d.issuedToName === 'string' ? d.issuedToName : '',
      dueDate: typeof d.dueDate === 'string' ? d.dueDate : '',
    })
  );

  const transport = await safeFetch<TransportRoute>(
    'transport',
    query(collection(db, 'transport'), limit(20)),
    (id, d) => ({
      id,
      routeCode: String(d.routeCode || ''),
      routeName: String(d.routeName || ''),
      driverName: String(d.driverName || ''),
      vehicleNo: String(d.vehicleNo || ''),
      currentStop: String(d.currentStop || ''),
      nextStop: String(d.nextStop || ''),
      etaMinutes: Number(d.etaMinutes || 0),
      status: (d.status as TransportRoute['status']) || 'On Time',
    })
  );

  const events = await safeFetch<SchoolEvent>(
    'events',
    query(collection(db, 'events'), limit(40)),
    (id, d) => ({
      id,
      title: String(d.title || ''),
      date: String(d.date || ''),
      time: String(d.time || ''),
      category: (d.category as SchoolEvent['category']) || 'Academic',
      location: String(d.location || ''),
      description: String(d.description || ''),
      createdByUid: String(d.createdByUid || ''),
    })
  );

  return {
    directory,
    students,
    assignments,
    timetable,
    notices,
    fees,
    leaves,
    messages,
    library,
    transport,
    events,
  };
}

export async function addDirectoryUserRecord(
  adminUid: string,
  payload: {
    name: string;
    email: string;
    role: UserRole;
    section: string;
    subject: string;
    rollNo: number;
    parentEmail: string;
  }
) {
  const email = payload.email.trim().toLowerCase();
  const key = encodeEmailKey(email);
  try {
    await setDoc(doc(db, 'directory', key), {
      email,
      name: payload.name.slice(0, 120),
      role: payload.role,
      section: (payload.section || '9A').slice(0, 40),
      subject: (payload.subject || '').slice(0, 80),
      rollNo: payload.rollNo || 0,
      parentEmail: (payload.parentEmail || '').slice(0, 200),
      createdByUid: adminUid,
      createdAt: serverTimestamp(),
    });

    if (payload.role === 'student') {
      const studentId = `stu-${key.slice(0, 48)}`;
      await setDoc(doc(db, 'students', studentId), {
        rollNo: payload.rollNo || 1,
        name: payload.name.slice(0, 120),
        section: (payload.section || '9A').slice(0, 40),
        parentName: payload.parentEmail ? payload.parentEmail.split('@')[0] : 'Guardian',
        ownerEmail: email,
        parentEmail: (payload.parentEmail || '').slice(0, 200),
        attendanceHistoryPct: 100,
        todayStatus: 'Present',
        marks: {
          Mathematics: 0,
          Physics: 0,
          Chemistry: 0,
          English: 0,
          'Computer Science': 0,
          History: 0,
        },
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `directory/${key}`);
  }
}

export async function deleteDirectoryUserRecord(user: DirectoryUser) {
  try {
    await deleteDoc(doc(db, 'directory', user.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `directory/${user.id}`);
  }
}

export async function updateStudentAttendance(
  studentId: string,
  status: AttendanceStatus
) {
  try {
    await updateDoc(doc(db, 'students', studentId), {
      todayStatus: status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `students/${studentId}`);
  }
}

export async function updateStudentMarks(
  studentId: string,
  marks: Record<string, number>
) {
  try {
    await updateDoc(doc(db, 'students', studentId), {
      marks,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `students/${studentId}`);
  }
}

export async function createAssignmentRecord(
  uid: string,
  item: Omit<AssignmentItem, 'id' | 'submittedByStudent' | 'submissionNote' | 'gradeAwarded' | 'createdByUid'>
) {
  try {
    await addDoc(collection(db, 'assignments'), {
      title: item.title.slice(0, 160),
      subject: item.subject.slice(0, 80),
      dueDate: item.dueDate.slice(0, 60),
      instructions: item.instructions.slice(0, 1000),
      postedBy: item.postedBy.slice(0, 120),
      createdByUid: uid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'assignments');
  }
}

export async function deleteAssignmentRecord(id: string) {
  try {
    await deleteDoc(doc(db, 'assignments', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `assignments/${id}`);
  }
}

export async function createSubmissionRecord(
  assignmentId: string,
  studentUid: string,
  studentEmail: string,
  studentName: string,
  note: string
) {
  const subId = `${assignmentId.slice(0, 40)}_${encodeEmailKey(studentEmail).slice(0, 40)}`;
  try {
    await setDoc(doc(db, 'submissions', subId), {
      assignmentId,
      studentEmail: studentEmail.trim().toLowerCase(),
      studentName: studentName.slice(0, 120),
      studentUid,
      note: note.slice(0, 600),
      grade: 'Pending',
      status: 'Submitted',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `submissions/${subId}`);
  }
}

export async function gradeAssignmentSubmissions(
  assignmentId: string,
  grade: string
) {
  try {
    const q = query(
      collection(db, 'submissions'),
      where('assignmentId', '==', assignmentId),
      limit(20)
    );
    const snap = await getDocs(q);
    await Promise.all(
      snap.docs.map((d) =>
        updateDoc(doc(db, 'submissions', d.id), {
          grade: grade.slice(0, 40),
          status: 'Graded',
          updatedAt: serverTimestamp(),
        })
      )
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `submissions/${assignmentId}`);
  }
}

export async function createTimetableSlot(slot: Omit<TimetableSlot, 'id'>) {
  try {
    await addDoc(collection(db, 'timetable'), {
      day: slot.day,
      period: Math.min(12, Math.max(1, slot.period)),
      time: slot.time.slice(0, 40),
      section: (slot.section || '9A').slice(0, 40),
      subject: slot.subject.slice(0, 80),
      teacher: slot.teacher.slice(0, 120),
      room: slot.room.slice(0, 60),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'timetable');
  }
}

export async function deleteTimetableSlot(id: string) {
  try {
    await deleteDoc(doc(db, 'timetable', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `timetable/${id}`);
  }
}

export async function createNoticeRecord(
  uid: string,
  item: Omit<NoticeItem, 'id' | 'date' | 'createdByUid'>
) {
  try {
    await addDoc(collection(db, 'notices'), {
      title: item.title.slice(0, 180),
      body: item.body.slice(0, 1500),
      audience: item.audience,
      author: item.author.slice(0, 120),
      dateLabel: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
      createdByUid: uid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'notices');
  }
}

export async function deleteNoticeRecord(id: string) {
  try {
    await deleteDoc(doc(db, 'notices', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `notices/${id}`);
  }
}

export async function createFeeInvoiceRecord(
  invoice: Omit<FeeItem, 'id' | 'status' | 'paidOn' | 'receiptNo'>
) {
  try {
    await addDoc(collection(db, 'fees'), {
      studentName: invoice.studentName.slice(0, 120),
      studentEmail: invoice.studentEmail.trim().toLowerCase().slice(0, 200),
      parentEmail: invoice.parentEmail.trim().toLowerCase().slice(0, 200),
      title: invoice.title.slice(0, 140),
      dueDate: invoice.dueDate.slice(0, 60),
      amount: Math.max(0, Number(invoice.amount) || 0),
      status: 'Pending',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'fees');
  }
}

export async function deleteFeeInvoiceRecord(feeId: string) {
  try {
    await deleteDoc(doc(db, 'fees', feeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `fees/${feeId}`);
  }
}

export async function markFeePaidRecord(feeId: string) {
  const receiptNo = `CB-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const paidOn = new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  try {
    await updateDoc(doc(db, 'fees', feeId), {
      status: 'Paid',
      paidOn,
      receiptNo,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `fees/${feeId}`);
  }
}

export async function createLeaveRecord(
  uid: string,
  studentEmail: string,
  parentEmail: string,
  req: Omit<LeaveRequest, 'id' | 'status' | 'studentEmail' | 'parentEmail' | 'submittedByUid'>
) {
  try {
    await addDoc(collection(db, 'leaves'), {
      studentName: req.studentName.slice(0, 120),
      studentEmail: studentEmail.slice(0, 200),
      parentEmail: parentEmail.slice(0, 200),
      dateRange: req.dateRange.slice(0, 80),
      reason: req.reason.slice(0, 600),
      submittedBy: req.submittedBy.slice(0, 120),
      submittedByUid: uid,
      status: 'Pending',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'leaves');
  }
}

export async function updateLeaveStatusRecord(
  id: string,
  status: 'Approved' | 'Declined'
) {
  try {
    await updateDoc(doc(db, 'leaves', id), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `leaves/${id}`);
  }
}

export async function sendMessageRecord(
  uid: string,
  senderRole: MessageItem['senderRole'],
  senderName: string,
  text: string
) {
  try {
    await addDoc(collection(db, 'messages'), {
      senderRole,
      senderName: senderName.slice(0, 120),
      senderUid: uid,
      text: text.slice(0, 1000),
      timeLabel: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'messages');
  }
}

export async function createLibraryBook(book: Omit<LibraryBook, 'id' | 'status'>) {
  try {
    await addDoc(collection(db, 'library'), {
      title: book.title.slice(0, 160),
      author: book.author.slice(0, 120),
      category: book.category.slice(0, 80),
      isbn: book.isbn.slice(0, 40),
      status: 'Available',
      issuedToName: '',
      dueDate: '',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'library');
  }
}

export async function toggleLibraryBookIssue(book: LibraryBook, studentName: string) {
  try {
    if (book.status === 'Available') {
      const due = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
      await updateDoc(doc(db, 'library', book.id), {
        status: 'Issued',
        issuedToName: studentName.slice(0, 120),
        dueDate: due,
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'library', book.id), {
        status: 'Available',
        issuedToName: '',
        dueDate: '',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `library/${book.id}`);
  }
}

export async function deleteLibraryBook(id: string) {
  try {
    await deleteDoc(doc(db, 'library', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `library/${id}`);
  }
}

export async function createTransportRoute(route: Omit<TransportRoute, 'id'>) {
  try {
    await addDoc(collection(db, 'transport'), {
      routeCode: route.routeCode.slice(0, 20),
      routeName: route.routeName.slice(0, 120),
      driverName: route.driverName.slice(0, 120),
      vehicleNo: route.vehicleNo.slice(0, 40),
      currentStop: route.currentStop.slice(0, 120),
      nextStop: route.nextStop.slice(0, 120),
      etaMinutes: route.etaMinutes,
      status: route.status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'transport');
  }
}

export async function updateTransportStatus(
  id: string,
  status: TransportRoute['status']
) {
  try {
    await updateDoc(doc(db, 'transport', id), {
      status,
      etaMinutes: status === 'Completed' ? 0 : status === 'Delayed' ? 18 : 8,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `transport/${id}`);
  }
}

export async function deleteTransportRoute(id: string) {
  try {
    await deleteDoc(doc(db, 'transport', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `transport/${id}`);
  }
}

export async function createSchoolEvent(
  uid: string,
  ev: Omit<SchoolEvent, 'id' | 'createdByUid'>
) {
  try {
    await addDoc(collection(db, 'events'), {
      title: ev.title.slice(0, 160),
      date: ev.date.slice(0, 60),
      time: ev.time.slice(0, 60),
      category: ev.category,
      location: ev.location.slice(0, 120),
      description: ev.description.slice(0, 600),
      createdByUid: uid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'events');
  }
}

export async function deleteSchoolEvent(id: string) {
  try {
    await deleteDoc(doc(db, 'events', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `events/${id}`);
  }
}
