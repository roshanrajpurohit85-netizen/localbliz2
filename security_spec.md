# LocalBiz AI — Firestore Security Specification

## 1. Data Invariants
1. **Tenant Isolation**: Every `/businesses/{businessId}` document belongs to a single verified `ownerId == request.auth.uid`. Non-owners and unauthenticated users can never read, list, update, or delete another user's business data.
2. **Master Gate Subcollections**: Every subcollection (`/tasks`, `/kpis`, `/chats`, `/reports`) under `/businesses/{businessId}` validates parent ownership via `get(/databases/$(database)/documents/businesses/$(businessId)).data.ownerId == request.auth.uid` on writes and `get`, and binds `businessId` + `ownerId` immutably.
3. **Zero Privilege Escalation**: `/users/{userId}` stores no `role` claim; `planId` on self-registration is locked to `'free'` and cannot be upgraded by client writes (`incoming().planId == existing().planId` for non-admin updates). Admin access requires `request.auth.token.email_verified == true` and either the bootstrapped admin email or existence in `/admins/{uid}`.
4. **PII & Lead Protection**: `/leads/{leadId}` permits validated public creation (`status == 'new'`), while `get`, `list`, `update`, and `delete` are strictly restricted to verified admins. `/users/{userId}` PII is readable only by the owner or verified admin.
5. **Temporal & Structural Integrity**: All `createdAt` fields must equal `request.time`, all `updatedAt` fields must equal `request.time`, all document IDs match `^[a-zA-Z0-9_\-]+$` (<= 128 chars), and all strings/lists enforce explicit `.size()` bounds.
6. **Terminal State Locking**: `/tasks` locks `'Archived'` records and `/leads` locks `'closed'` records against non-admin edits.

## 2. The "Dirty Dozen" Malicious Payloads (All Must Fail with PERMISSION_DENIED)
1. **Unauthenticated Business Read**: `get(/businesses/biz-1)` with `auth == null` -> Rejected.
2. **Cross-Tenant Business Hijack**: `get(/businesses/biz-victim)` or `update` where `request.auth.uid != resource.data.ownerId` -> Rejected.
3. **Blanket Business List Scraping**: `list(/businesses)` without `where('ownerId', '==', uid)` -> Rejected (`resource.data.ownerId == request.auth.uid`).
4. **Self-Assigned Plan Escalation**: `update(/users/u1, { planId: 'professional' })` by non-admin -> Rejected (`affectedKeys()` + `planId == existing().planId`).
5. **Shadow Field Injection on User**: `create(/users/u1, { ..., isAdmin: true })` -> Rejected (`keys().hasOnly(...)`).
6. **Unverified Admin Email Spoof**: `list(/leads)` with `token.email == 'roshanrajpurohit85@gmail.com'` and `token.email_verified == false` -> Rejected.
7. **Orphaned Subcollection Task**: `create(/businesses/nonexistent/tasks/t1, ...)` -> Rejected (`exists()` / `get()` on parent fails).
8. **Cross-Owner Subcollection Injection**: `create(/businesses/biz-victim/kpis/k1, { ownerId: attackerUid })` -> Rejected (parent `ownerId != request.auth.uid`).
9. **ID Poisoning / Resource Exhaustion**: `create(/businesses/<200-char-junk-id>, ...)` -> Rejected (`isValidId()`).
10. **Forged Server Timestamp**: `create(/leads/l1, { ..., createdAt: <yesterday> })` -> Rejected (`createdAt == request.time`).
11. **Oversized String Payload (Denial of Wallet)**: `create(/leads/l1, { message: <10KB string> })` -> Rejected (`message.size() <= 2000`).
12. **Terminal State Mutation**: `update(/leads/l1, { status: 'new' })` by non-admin or on closed record -> Rejected.
