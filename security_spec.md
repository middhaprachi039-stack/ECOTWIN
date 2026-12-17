# ECOTWIN Firestore Security Specification

## 1. Data Invariants
1. **Identity & Email Verification**: All standard writes require an authenticated user with `request.auth.token.email_verified == true`.
2. **PII Isolation**: User emails and private carbon profiles live exclusively under `/users/{userId}/private/profile`, readable/writable only by the owner or verified admin. `/users/{userId}` holds zero PII.
3. **No Self-Verification or Self-Minting**: A resident creating a `/submissions/{submissionId}` document must set `status == 'Pending'`, `creditsAwarded == 0`, `evidenceTier != 'moderator_verified'`, `residentId == request.auth.uid`, and reference an existing neighborhood. Only a trusted admin can transition a `Pending` submission to `Verified` or `Rejected` (once transitioned, status is terminally locked).
4. **Immutable Ledger**: `/transactions/{transactionId}` records can only be created by an admin and cannot be updated or deleted by any client.
5. **Protected Neighborhood Targets**: Only admins can modify `verifiedCo2SavedKg`, `monthlyTargetKg`, or `rewardPoolCredits` on `/neighborhoods/{neighborhoodId}`.
6. **Strict Server Timestamps & Bounded Keys**: All `createdAt` / `updatedAt` fields must equal `request.time`, and every create/update enforces strict allowlisted keys.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Submission Create**: Anonymous/null auth attempts to write `/submissions/sub1` -> `PERMISSION_DENIED`.
2. **Unverified Email Write**: Auth user with `email_verified: false` attempts to create `/users/{uid}` -> `PERMISSION_DENIED`.
3. **Self-Verified Submission**: Authenticated resident submits `/submissions/sub2` with `status: 'Verified'` and `creditsAwarded: 55` -> `PERMISSION_DENIED`.
4. **Shadow Ghost Field Injection**: Resident creates `/users/{uid}` with extra field `isAdmin: true` -> `PERMISSION_DENIED`.
5. **Identity Spoofing on Submission**: User A creates `/submissions/sub3` with `residentId: 'userB'` -> `PERMISSION_DENIED`.
6. **PII Read Leak**: User B reads `/users/userA/private/profile` -> `PERMISSION_DENIED`.
7. **Orphaned Neighborhood Reference**: User creates `/submissions/sub4` with non-existent `neighborhoodId: 'fake-hood'` -> `PERMISSION_DENIED`.
8. **Path ID Poisoning**: User attempts to write `/submissions/../../bad$id` -> `PERMISSION_DENIED`.
9. **Terminal State Re-open**: Non-admin or admin attempts to update a `Verified` submission back to `Pending` -> `PERMISSION_DENIED`.
10. **Non-Admin Credit Minting**: Resident attempts to create `/transactions/tx1` directly -> `PERMISSION_DENIED`.
11. **Non-Admin Verified CO2 Tampering**: Resident updates `/neighborhoods/oakwood` changing `verifiedCo2SavedKg` -> `PERMISSION_DENIED`.
12. **Client Timestamp Forgery**: User creates `/submissions/sub5` with a forged past `createdAt` timestamp instead of `request.time` -> `PERMISSION_DENIED`.
