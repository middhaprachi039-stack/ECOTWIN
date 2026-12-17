/**
 * Security Rule Verification Specification (Dirty Dozen Adversarial Suite)
 * Validates that every invariant in security_spec.md is enforced by firestore.rules.
 */
export interface AdversarialPayloadCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  payload?: Record<string, unknown>;
}

export const DIRTY_DOZEN_CASES: AdversarialPayloadCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Submission Create',
    collectionPath: 'submissions/sub_unauth',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified Email Profile Write',
    collectionPath: 'users/userA',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Self-Verified Submission Bypass',
    collectionPath: 'submissions/sub_self_verify',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { status: 'Verified', creditsAwarded: 55, evidenceTier: 'moderator_verified' },
  },
  {
    id: 4,
    name: 'Shadow Ghost Field Injection',
    collectionPath: 'users/userA',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { isAdmin: true },
  },
  {
    id: 5,
    name: 'Identity Spoofing on Submission',
    collectionPath: 'submissions/sub_spoof',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { residentId: 'userB' },
  },
  {
    id: 6,
    name: 'PII Private Profile Cross-Read',
    collectionPath: 'users/userA/private/profile',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Orphaned Neighborhood Reference',
    collectionPath: 'submissions/sub_orphan',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { neighborhoodId: 'nonexistent-hood' },
  },
  {
    id: 8,
    name: 'Path ID Poisoning',
    collectionPath: 'submissions/invalid$id!@#',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Terminal State Re-open',
    collectionPath: 'submissions/sub_verified',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { status: 'Pending' },
  },
  {
    id: 10,
    name: 'Non-Admin Credit Minting',
    collectionPath: 'transactions/tx_forge',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Non-Admin Verified CO2 Tampering',
    collectionPath: 'neighborhoods/oakwood',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { verifiedCo2SavedKg: 99999 },
  },
  {
    id: 12,
    name: 'Client Timestamp Forgery',
    collectionPath: 'submissions/sub_time_forge',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
  },
];
