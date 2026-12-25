# Security Spec — MathBoost 4 (Giao bài & Nộp bài)

## 1. Data Invariants
- Every `Assignment` belongs strictly to one authenticated, email-verified teacher (`teacherId == request.auth.uid`).
- No teacher PII (email, phone, address) is stored on `/assignments/{assignmentId}`.
- `/assignments/{assignmentId}` allows single-doc `get` by valid link ID so students opening a Google Sites link can load the worksheet, while `list` is restricted strictly to the owning teacher (`resource.data.teacherId == request.auth.uid`).
- Every `Submission` under `/assignments/{assignmentId}/submissions/{submissionId}` can only be created if the parent assignment exists and has `status == 'open'`.
- Students cannot `get`, `list`, `update`, or `delete` any submission document — protecting student names and scores.
- Only the owning teacher (verified via `get()` on the parent assignment) can `get`, `list`, add `teacherNote` via `update`, or `delete` submissions.
- Timestamps (`createdAt`, `updatedAt`, `submittedAt`) must equal `request.time`.
- All IDs match `^[a-zA-Z0-9_\-]+$` and are bounded `<= 128` characters.

## 2. Adversarial "Dirty Dozen" Payloads (All must be DENIED)
1. **Spoofed Teacher ID** — Authenticated user tries creating `/assignments/a1` with `teacherId: "other-teacher-uid"`.
2. **Unverified Email Create** — Authenticated user with `email_verified: false` tries creating `/assignments/a2`.
3. **Ghost Shadow Field on Assignment** — Teacher creates assignment with extra unexpected key `isAdmin: true`.
4. **Oversized Questions Array** — Teacher creates assignment with 16 questions (`> 15`).
5. **Poisoned Document ID** — Client tries `get` or `create` at `/assignments/bad id with spaces!@#`.
6. **Unauthorized Assignment List** — Unauthenticated user or other teacher runs `list` on `/assignments` without matching `teacherId`.
7. **Submit to Closed Assignment** — Student creates submission under an assignment with `status: "closed"`.
8. **Orphaned Submission** — Student creates submission under nonexistent `/assignments/ghost-999/submissions/s1`.
9. **Student Snooping Submissions** — Unauthenticated user or another student tries `get` or `list` on `/assignments/{id}/submissions`.
10. **Fake Timestamp** — Client submits `submittedAt: new Date("2020-01-01")` instead of `serverTimestamp()`.
11. **Shadow Field on Submission** — Student creates submission with extra key `teacherNote: "10 điểm!"`.
12. **Teacher Mutating Student Score** — Teacher tries updating `score` or `studentName` on an existing submission (only `teacherNote` is allowed in `affectedKeys().hasOnly(['teacherNote'])`).
