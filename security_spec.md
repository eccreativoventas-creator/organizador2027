# Security Specification — Content Estudio Planner

## 1. Data Invariants
1. **Strict Tenant Isolation**: Every document lives under `/users/{userId}/...` and carries an immutable `ownerId` equal to `request.auth.uid`. No user may read, list, create, update, or delete another user's records.
2. **Verified Identity for Writes**: All `create`, `update`, and `delete` operations require `request.auth != null && request.auth.token.email_verified == true`.
3. **Immutable Ownership & Timestamps**: On `create`, `createdAt == request.time` and `updatedAt == request.time`. On `update`, `ownerId` and `createdAt` remain unchanged and `updatedAt == request.time`.
4. **No Shadow Fields**: Every `create` enforces both `hasAll(...)` and `hasOnly(...)`. Every `update` validates the full incoming entity with `isValid[Entity](incoming())` and uses `incoming().diff(existing()).affectedKeys().hasOnly(...)`.
5. **Bounded Arrays & Strings (Denial of Wallet Guard)**: Every string checks `.size()`. Task `platforms` and `platformsDone` are capped at 6 entries and allowlisted with `.hasOnly(...)`.
6. **Path Variable Hardening**: Single-document operations (`get`, `create`, `update`, `delete`) validate document IDs with `isValidId(id)` (`^[a-zA-Z0-9_\\-]+$`, length `<= 128`).
7. **PII Isolation**: Client/collaboration contact fields live strictly inside `/users/{userId}/...` and are readable only by `request.auth.uid == userId`.
8. **Safe URLs**: Resource links must be empty or start with `http://` or `https://`.
9. **Server-Enforced List Queries**: Every `allow list` validates `existing().ownerId == request.auth.uid` directly in the rule (no client-side trust).

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. **Cross-Tenant Read**: User B executes `get` on `/users/userA/tasks/task_1`.
2. **Cross-Tenant List**: User B executes `list` on `/users/userA/clients` without matching `ownerId`.
3. **Owner Spoofing on Create**: User A creates `/users/userA/tasks/t1` with `{ ownerId: "userB", ... }`.
4. **Owner Hijack on Update**: User A updates `/users/userA/tasks/t1` changing `ownerId` to `"userB"`.
5. **Shadow / Ghost Field Injection**: User A creates `/users/userA/tasks/t2` adding `{ isAdmin: true }`.
6. **Unverified Email Write**: User with `email_verified: false` attempts to create `/users/userA/clients/c1`.
7. **ID Poisoning**: User A creates `/users/userA/tasks/invalid$id!with%20bad` or an ID > 128 chars.
8. **1MB String Exhaustion**: User A creates `/users/userA/tasks/t3` with `notes` containing 10,000 characters.
9. **Platform Array Abuse**: User A creates `/users/userA/tasks/t4` with `platforms: ["evil_net"]` or 20 entries.
10. **Forged Client Timestamp**: User A creates `/users/userA/incomes/i1` with `createdAt` set to a past client date instead of `serverTimestamp()`.
11. **Unsafe URL Scheme**: User A creates `/users/userA/resources/r1` with `url: "javascript:alert(1)"`.
12. **Type Poisoning on Update**: User A updates `/users/userA/incomes/i1` setting `amount: "999999"` (string instead of number) or `amount: -500`.
