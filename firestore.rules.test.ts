/**
 * Security Rules Verification Suite (Dirty Dozen) for Content Estudio Planner.
 * Run against the Firestore Emulator with @firebase/rules-unit-testing installed.
 */
import { readFileSync } from 'node:fs';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, getDocs, collection, query, where, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';

let testEnv: RulesTestEnvironment;

const baseTask = (ownerId: string) => ({
  ownerId,
  title: 'Reel lanzamiento skincare',
  type: 'video',
  status: 'inicio',
  year: 2026,
  month: 11,
  day: 28,
  startTime: '10:00',
  endTime: '11:00',
  platforms: ['instagram', 'tiktok'],
  platformsDone: [],
  notes: 'Notas breves',
  designStatus: 'pendiente',
  copyStatus: 'pendiente',
  publicationStatus: 'pendiente',
  priority: 'media',
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
});

export async function runDirtyDozenSuite() {
  testEnv = await initializeTestEnvironment({
    projectId: 'gen-lang-client-0340461704',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  });

  const userA = testEnv.authenticatedContext('userA', { email: 'a@example.com', email_verified: true });
  const userB = testEnv.authenticatedContext('userB', { email: 'b@example.com', email_verified: true });
  const unverified = testEnv.authenticatedContext('userU', { email: 'u@example.com', email_verified: false });

  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'users/userA/tasks/task_1'), {
      ...baseTask('userA'),
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    await setDoc(doc(ctx.firestore(), 'users/userA/clients/client_1'), {
      ownerId: 'userA',
      name: 'Laura',
      brand: 'Glow',
      service: 'Fotos',
      contact: '@glow',
      budget: 5000,
      status: 'activo',
      nextDate: '2026-12-30',
      notes: '',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  });

  // Positive sanity check
  await assertSucceeds(getDoc(doc(userA.firestore(), 'users/userA/tasks/task_1')));

  // 1. Cross-tenant read
  await assertFails(getDoc(doc(userB.firestore(), 'users/userA/tasks/task_1')));
  // 2. Cross-tenant list
  await assertFails(getDocs(query(collection(userB.firestore(), 'users/userA/clients'), where('ownerId', '==', 'userA'))));
  // 3. Owner spoofing on create
  await assertFails(setDoc(doc(userA.firestore(), 'users/userA/tasks/t1'), baseTask('userB')));
  // 4. Owner hijack on update
  await assertFails(updateDoc(doc(userA.firestore(), 'users/userA/tasks/task_1'), { ownerId: 'userB', updatedAt: serverTimestamp() }));
  // 5. Shadow field injection
  await assertFails(setDoc(doc(userA.firestore(), 'users/userA/tasks/t2'), { ...baseTask('userA'), isAdmin: true }));
  // 6. Unverified email write
  await assertFails(setDoc(doc(unverified.firestore(), 'users/userU/tasks/t_u'), baseTask('userU')));
  // 7. ID poisoning
  await assertFails(setDoc(doc(userA.firestore(), 'users/userA/tasks/bad$id!'), baseTask('userA')));
  // 8. 1MB string exhaustion
  await assertFails(setDoc(doc(userA.firestore(), 'users/userA/tasks/t3'), { ...baseTask('userA'), notes: 'x'.repeat(10000) }));
  // 9. Platform array abuse
  await assertFails(setDoc(doc(userA.firestore(), 'users/userA/tasks/t4'), { ...baseTask('userA'), platforms: ['evil_net'] }));
  // 10. Forged client timestamp
  await assertFails(setDoc(doc(userA.firestore(), 'users/userA/tasks/t5'), { ...baseTask('userA'), createdAt: new Date(2020, 0, 1) }));
  // 11. Unsafe URL scheme
  await assertFails(setDoc(doc(userA.firestore(), 'users/userA/resources/r1'), {
    ownerId: 'userA',
    kind: 'content',
    name: 'Mal',
    tag: 'Ref',
    url: 'javascript:alert(1)',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }));
  // 12. Negative amount / wrong type on income
  await assertFails(setDoc(doc(userA.firestore(), 'users/userA/incomes/i1'), {
    ownerId: 'userA',
    title: 'Fake',
    amount: -500,
    status: 'cobrado',
    type: 'otro',
    year: 2026,
    month: 11,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }));

  await testEnv.cleanup();
}
