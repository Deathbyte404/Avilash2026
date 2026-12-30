# AVILASH Security Specification (Phase 0)

## 1. Data Invariants
1. **Student PII Isolation**: `applications`, `members`, and `contactMessages` contain student names, contact numbers, or emails. No unauthenticated or non-admin user may ever `get`, `list`, `update`, or `delete` these documents.
2. **No Self-Approval on Application Submit**: Public creation on `/applications/{applicationId}` strictly enforces `status == 'pending'`, `adminNotes == ''`, `consentAccepted == true`, `guardianConsentConfirmed == true`, and `createdAt == request.time`.
3. **No Self-Assigned Admin Roles**: Only authenticated administrators (primary account `avilashest2026@avilash-admin.local` created in Firebase Authentication, or existing `/admins/{uid}` documents) can create, update, or delete `/admins/{adminId}` documents. `OWNER` and `ADMIN` roles have identical, unrestricted administrative privileges.
4. **Admin ID & Password Only (No Google OAuth)**: No Google Sign-In or external social login is used. Passwords are stored and verified strictly by Firebase Authentication and never placed in frontend source code or Firestore records. Public self-registration should be disabled in Firebase Authentication settings.
5. **Unpublished Draft Protection**: Public `get`/`list` queries on `events`, `gallery`, `notices`, `team`, and `achievements` strictly require `resource.data.published == true`.
6. **Strict Schema Keys & Sizes**: Every write passes a standalone `isValid[Entity]` blueprint checking types, bounded `.size()` limits, `hasAll`/`hasOnly` keys on create, and `affectedKeys().hasOnly(...)` on update.

## 2. Dirty Dozen Attack Payloads (All Must Return PERMISSION_DENIED)
1. Public `list` on `/applications` attempting to scrape student phone numbers.
2. Public `create` on `/applications` with `"status": "approved"` (self-approval shortcut).
3. Public `create` on `/applications` with shadow field `"isVerified": true`.
4. Public `create` on `/applications` with `"consentAccepted": false`.
5. Public `create` on `/applications` with 10,000-character `fullName` (denial of wallet).
6. Authenticated non-admin attempting `create` on `/admins/{ownUid}` with `"role": "owner"`.
7. Unauthenticated user attempting to read `/applications`, `/members`, or `/contactMessages`.
8. Non-admin reading `/events/{id}` where `published == false`.
9. Admin updating `/applications/{id}` with `"referenceNumber": "TAMPERED"` (immutable field).
10. Public `create` on `/applications` with forged past timestamp `"createdAt": "2020-01-01T00:00:00Z"`.
11. Unauthenticated `update` on `/siteContent/main` trying to deface hero text.
12. Public `create` on `/contactMessages` with `"status": "reviewed"` or 50,000-character message.
