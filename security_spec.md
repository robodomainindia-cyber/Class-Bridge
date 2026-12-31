# ClassBridge Security Specification

## 1. Data Invariants
1. Only a verified Google account matching a bootstrapped administrator email (`chukkajovin@gmail.com` or `robodomainindia@gmail.com`), listed in `/admins/{uid}`, or assigned `role: "admin"` in `/directory/{emailKey}` has administrator privileges (used by Admins and Teachers).
2. Only Admins may create, modify, or delete `/directory/{emailKey}` records that assign `admin` or `student` roles (legacy `teacher`/`parent` values are normalized cleanly). Users cannot self-assign or escalate roles.
3. Every verified Gmail account can read only its own `/directory/{emailKey}` document (unless Admin).
4. Admins (and Teachers using the Admin portal) manage student attendance, marks, timetable, assignments, notices, fees, events, transport, and library loans.
5. Students (and Parents using the Student portal) can read only their own `/students/{studentId}`, `/fees/{feeId}`, `/submissions/{submissionId}`, and `/leaves/{leaveId}` records.
6. All writes enforce `email_verified == true`, strict allowed/required keys (`hasAll` + `hasOnly`), bounded string sizes, safe document IDs (`isValidId()`), and server timestamps (`request.time`).

## 2. Dirty Dozen Malicious Payloads (All Must Return PERMISSION_DENIED)
1. Unauthenticated read of `/directory/aarav_at_gmail_dot_com`
2. Unverified email spoofing `chukkajovin@gmail.com` with `email_verified: false`
3. Student attempting to create `/directory/me_at_gmail_dot_com` with `role: "admin"`
4. Student attempting to write `/admins/{uid}` for self-promotion
5. Parent attempting to list `/directory` to scrape school emails
6. Student attempting to update `/students/stu-1` `marks` directly
7. Parent injecting an extra shadow field `isVerified: true` into `/fees/fee-2` payment update
8. Creating `/notices/bad!!id` with invalid document ID characters
9. Creating `/messages/msg-1` with `senderUid` spoofed to another user's UID
10. Submitting `/notices/not-1` with a 10KB string exceeding `maxLength: 1500`
11. Creating `/leaves/lv-1` with a backdated client timestamp instead of `request.time`
12. Modifying a finalized `/leaves/lv-1` (`status: "Approved"`) as a non-admin user
