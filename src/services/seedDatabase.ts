import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  writeBatch,
  type DocumentReference,
} from 'firebase/firestore';
import {
  ADMIN_BOOTSTRAP_EMAIL,
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  SEED_AI_KNOWLEDGE_BASE,
  SEED_CHALLENGES,
  SEED_EMISSION_FACTORS,
  SEED_MEMBERSHIPS,
  SEED_NEIGHBORHOODS,
  SEED_QUIZZES,
  SEED_QUIZ_ANSWER_KEYS,
  SEED_QUIZ_QUESTIONS,
  SEED_REWARDS,
  SEED_USERS,
} from '../data/seedData';

export interface CollectionSeedResult {
  collection: string;
  attempted: number;
  inserted: number;
  skippedExisting: number;
  error?: string;
}

export interface SeedDatabaseReport {
  ok: boolean;
  requiresAdminSignIn?: boolean;
  totalAttempted: number;
  totalInserted: number;
  totalSkipped: number;
  collections: CollectionSeedResult[];
  errors: string[];
  completedAt: string;
}

interface PendingWriteOp {
  collectionName: string;
  ref: DocumentReference;
  payload: Record<string, unknown>;
}

const MAX_OPS_PER_BATCH = 350;

/**
 * Automated, idempotent Firestore seeder that creates documents across all ECOTWIN
 * collections using writeBatch without overwriting or deleting existing records.
 */
export async function seedDatabase(): Promise<SeedDatabaseReport> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    return {
      ok: false,
      requiresAdminSignIn: true,
      totalAttempted: 0,
      totalInserted: 0,
      totalSkipped: 0,
      collections: [],
      errors: [
        `Sign in with a verified Administrator Google account (${ADMIN_BOOTSTRAP_EMAIL}) to write seed collections directly to Cloud Firestore.`,
      ],
      completedAt: new Date().toISOString(),
    };
  }

  const datasets: Array<{
    collectionName: string;
    items: Array<{ docId: string; data: Record<string, unknown> }>;
  }> = [
    {
      collectionName: 'neighborhoods',
      items: SEED_NEIGHBORHOODS.map((n) => ({
        docId: n.id,
        data: { ...n, updatedAt: serverTimestamp() },
      })),
    },
    {
      collectionName: 'users',
      items: SEED_USERS.map((u) => ({
        docId: u.uid,
        data: { ...u, createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
      })),
    },
    {
      collectionName: 'challenges',
      items: SEED_CHALLENGES.map((c) => ({
        docId: c.id,
        data: { ...c, createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
      })),
    },
    {
      collectionName: 'ai_knowledge_base',
      items: SEED_AI_KNOWLEDGE_BASE.map((f) => ({
        docId: f.id,
        data: { ...f, updatedAt: serverTimestamp() },
      })),
    },
    {
      collectionName: 'rewards',
      items: SEED_REWARDS.map((r) => ({
        docId: r.id,
        data: { ...r, updatedAt: serverTimestamp() },
      })),
    },
    {
      collectionName: 'quiz_questions',
      items: SEED_QUIZ_QUESTIONS.map((q) => ({
        docId: q.id,
        data: { ...q, updatedAt: serverTimestamp() },
      })),
    },
    {
      collectionName: 'quiz_answer_keys',
      items: SEED_QUIZ_ANSWER_KEYS.map((k) => ({
        docId: k.id,
        data: { ...k, updatedAt: serverTimestamp() },
      })),
    },
    {
      collectionName: 'quizzes',
      items: SEED_QUIZZES.map((qz) => ({
        docId: qz.id,
        data: { ...qz, updatedAt: serverTimestamp() },
      })),
    },
    {
      collectionName: 'memberships',
      items: SEED_MEMBERSHIPS.map((m) => ({
        docId: m.id,
        data: { ...m, updatedAt: serverTimestamp() },
      })),
    },
    {
      collectionName: 'emission_factors',
      items: SEED_EMISSION_FACTORS.map((ef) => ({
        docId: ef.id,
        data: { ...ef, updatedAt: serverTimestamp() },
      })),
    },
  ];

  const reportRows: CollectionSeedResult[] = [];
  const errors: string[] = [];
  const opsToCommit: PendingWriteOp[] = [];

  // Step 1: Read existing document IDs once per collection so existing production records are NEVER overwritten
  for (const ds of datasets) {
    try {
      const existingSnap = await getDocs(query(collection(db, ds.collectionName), limit(250)));
      const existingIds = new Set(existingSnap.docs.map((d) => d.id));

      let skipped = 0;
      let queued = 0;
      for (const entry of ds.items) {
        if (existingIds.has(entry.docId)) {
          skipped += 1;
        } else {
          queued += 1;
          opsToCommit.push({
            collectionName: ds.collectionName,
            ref: doc(db, ds.collectionName, entry.docId),
            payload: entry.data,
          });
        }
      }

      reportRows.push({
        collection: ds.collectionName,
        attempted: ds.items.length,
        inserted: queued,
        skippedExisting: skipped,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`[${ds.collectionName}] Inspect failed: ${msg}`);
      reportRows.push({
        collection: ds.collectionName,
        attempted: ds.items.length,
        inserted: 0,
        skippedExisting: 0,
        error: msg,
      });
    }
  }

  // Step 2: Commit new documents in atomic writeBatch chunks
  for (let i = 0; i < opsToCommit.length; i += MAX_OPS_PER_BATCH) {
    const chunk = opsToCommit.slice(i, i + MAX_OPS_PER_BATCH);
    const batch = writeBatch(db);
    for (const op of chunk) {
      batch.set(op.ref, op.payload);
    }
    try {
      await batch.commit();
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, 'seedDatabase/batch');
      } catch (wrapped) {
        const msg = wrapped instanceof Error ? wrapped.message : String(wrapped);
        errors.push(`Batch commit failed: ${msg}`);
        // Mark affected collections cleanly
        const affected = new Set(chunk.map((c) => c.collectionName));
        for (const row of reportRows) {
          if (affected.has(row.collection)) {
            row.inserted = 0;
            row.error = 'Batch commit denied or failed (verify Admin role permissions).';
          }
        }
      }
    }
  }

  const totalAttempted = reportRows.reduce((s, r) => s + r.attempted, 0);
  const totalInserted = reportRows.reduce((s, r) => s + r.inserted, 0);
  const totalSkipped = reportRows.reduce((s, r) => s + r.skippedExisting, 0);

  return {
    ok: errors.length === 0,
    totalAttempted,
    totalInserted,
    totalSkipped,
    collections: reportRows,
    errors,
    completedAt: new Date().toISOString(),
  };
}
