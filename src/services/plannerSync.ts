import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { OperationType, db, handleFirestoreError } from '../firebase';
import {
  type ClientRecord,
  type CollabRecord,
  type IncomeRecord,
  type PlannerState,
  type PlannerTask,
  type PreChecklistItem,
  type PriorityLevel,
  type ProjectLeadRecord,
  type PublicationStatus,
  type ResourceItem,
  type SubTaskStatus,
  type TaskStatus,
  getDerivedPubStatus,
  getDerivedSubStatus,
  sanitizeUrl,
  uid,
} from '../types/planner';

const MAX_DOCS_PER_COLLECTION = 250;

const VALID_CONTENT_TYPES = new Set([
  'fotografia',
  'edicion',
  'video',
  'diseno',
  'copy',
  'publicacion',
  'otro',
]);
const VALID_PLATFORMS = new Set([
  'instagram',
  'tiktok',
  'youtube',
  'pinterest',
  'facebook',
  'threads',
]);
const VALID_CHECKLIST_PLATFORMS = new Set(['general', ...VALID_PLATFORMS]);
const VALID_TASK_STATUSES = new Set<TaskStatus>(['inicio', 'comienzo', 'terminado']);
const VALID_SUB_STATUSES = new Set<SubTaskStatus>(['pendiente', 'en_proceso', 'atorado', 'listo']);
const VALID_PUB_STATUSES = new Set<PublicationStatus>([
  'pendiente',
  'revision',
  'programado',
  'publicado',
]);
const VALID_PRIORITIES = new Set<PriorityLevel>(['alta', 'media', 'baja']);
const VALID_CLIENT_STATUSES = new Set(['activo', 'pausa', 'finalizado']);
const VALID_COLLAB_TYPES = new Set(['pagada', 'intercambio', 'ugc', 'embajadora']);
const VALID_COLLAB_STATUSES = new Set([
  'negociacion',
  'confirmada',
  'en_produccion',
  'publicada',
  'cancelada',
]);
const VALID_PROJECT_STAGES = new Set(['futuro_cliente', 'prospecto', 'futura_colaboracion']);

export function sanitizeDocId(raw: string): string {
  const cleaned = String(raw || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  return cleaned || uid();
}

function clampStr(value: unknown, max: number, fallback = ''): string {
  const s = typeof value === 'string' ? value : value == null ? fallback : String(value);
  return s.slice(0, max);
}

function clampNonEmpty(value: unknown, max: number, fallback: string): string {
  const trimmed = clampStr(value, max, '').trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

function clampAmount(value: unknown): number {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(n, 100000000);
}

function clampYear(value: unknown): number {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return new Date().getFullYear();
  return Math.max(2000, Math.min(2100, n));
}

function clampMonth(value: unknown): number {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(11, n));
}

function clampDay(value: unknown): number {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return 1;
  return Math.max(1, Math.min(31, n));
}

function sanitizeTimeStr(value: unknown): string {
  const s = clampStr(value, 10, '');
  return /^([0-9]{2}:[0-9]{2})?$/.test(s) ? s : '';
}

function sanitizePlatformList(list: unknown): string[] {
  if (!Array.isArray(list)) return [];
  const unique: string[] = [];
  for (const item of list) {
    if (typeof item === 'string' && VALID_PLATFORMS.has(item) && !unique.includes(item)) {
      unique.push(item);
      if (unique.length >= 6) break;
    }
  }
  return unique;
}

function sanitizeSafeUrl(value: unknown): string {
  const normalized = sanitizeUrl(clampStr(value, 1000, ''));
  if (!normalized) return '';
  return /^https?:\/\//i.test(normalized) ? normalized.slice(0, 1000) : '';
}

function toTaskPayload(task: PlannerTask, ownerId: string) {
  const status: TaskStatus = VALID_TASK_STATUSES.has(task.status) ? task.status : 'inicio';
  const designStatus = VALID_SUB_STATUSES.has(getDerivedSubStatus(task, 'designStatus'))
    ? getDerivedSubStatus(task, 'designStatus')
    : 'pendiente';
  const copyStatus = VALID_SUB_STATUSES.has(getDerivedSubStatus(task, 'copyStatus'))
    ? getDerivedSubStatus(task, 'copyStatus')
    : 'pendiente';
  const publicationStatus = VALID_PUB_STATUSES.has(getDerivedPubStatus(task))
    ? getDerivedPubStatus(task)
    : 'pendiente';
  const priority: PriorityLevel =
    task.priority && VALID_PRIORITIES.has(task.priority) ? task.priority : 'media';
  const type = VALID_CONTENT_TYPES.has(task.type) ? task.type : 'otro';

  return {
    ownerId,
    title: clampNonEmpty(task.title, 200, 'Sin título'),
    type,
    status,
    year: clampYear(task.year),
    month: clampMonth(task.month),
    day: clampDay(task.day),
    startTime: sanitizeTimeStr(task.startTime),
    endTime: sanitizeTimeStr(task.endTime),
    platforms: sanitizePlatformList(task.platforms),
    platformsDone: sanitizePlatformList(task.platformsDone),
    notes: clampStr(task.notes, 2000, ''),
    designStatus,
    copyStatus,
    publicationStatus,
    priority,
  };
}

function toPreCheckPayload(item: PreChecklistItem, ownerId: string) {
  return {
    ownerId,
    text: clampNonEmpty(item.text, 300, 'Ítem'),
    platform: VALID_CHECKLIST_PLATFORMS.has(item.platform) ? item.platform : 'general',
    done: Boolean(item.done),
  };
}

function toIncomePayload(item: IncomeRecord, ownerId: string) {
  return {
    ownerId,
    title: clampNonEmpty(item.title, 200, 'Ingreso'),
    amount: clampAmount(item.amount),
    status: item.status === 'pendiente' ? 'pendiente' : 'cobrado',
    type: VALID_CONTENT_TYPES.has(item.type) ? item.type : 'otro',
    year: clampYear(item.year),
    month: clampMonth(item.month),
  };
}

function toResourcePayload(item: ResourceItem, ownerId: string) {
  return {
    ownerId,
    kind: item.kind === 'drive' ? 'drive' : 'content',
    name: clampNonEmpty(item.name, 200, 'Recurso'),
    tag: clampStr(item.tag, 60, 'Inspiración'),
    url: sanitizeSafeUrl(item.url),
  };
}

function toClientPayload(item: ClientRecord, ownerId: string) {
  return {
    ownerId,
    name: clampStr(item.name, 160, ''),
    brand: clampStr(item.brand, 160, ''),
    service: clampStr(item.service, 300, ''),
    contact: clampStr(item.contact, 160, ''),
    budget: clampAmount(item.budget),
    status: VALID_CLIENT_STATUSES.has(item.status) ? item.status : 'activo',
    nextDate: clampStr(item.nextDate, 20, ''),
    notes: clampStr(item.notes, 2000, ''),
  };
}

function toCollabPayload(item: CollabRecord, ownerId: string) {
  return {
    ownerId,
    brand: clampNonEmpty(item.brand, 160, 'Marca'),
    type: VALID_COLLAB_TYPES.has(item.type) ? item.type : 'pagada',
    platform: VALID_PLATFORMS.has(item.platform) ? item.platform : 'instagram',
    deliverables: clampStr(item.deliverables, 300, ''),
    amount: clampAmount(item.amount),
    status: VALID_COLLAB_STATUSES.has(item.status) ? item.status : 'negociacion',
    dueDate: clampStr(item.dueDate, 20, ''),
    contact: clampStr(item.contact, 160, ''),
    notes: clampStr(item.notes, 2000, ''),
  };
}

function toProjectPayload(item: ProjectLeadRecord, ownerId: string) {
  return {
    ownerId,
    title: clampNonEmpty(item.title, 200, 'Proyecto'),
    stage: VALID_PROJECT_STAGES.has(item.stage) ? item.stage : 'futuro_cliente',
    priority: VALID_PRIORITIES.has(item.priority) ? item.priority : 'media',
    estimatedValue: clampAmount(item.estimatedValue),
    contact: clampStr(item.contact, 160, ''),
    targetDate: clampStr(item.targetDate, 20, ''),
    notes: clampStr(item.notes, 2000, ''),
  };
}

function stripTimestamps<T extends Record<string, unknown>>(obj: T): Omit<T, 'ownerId' | 'createdAt' | 'updatedAt'> {
  const { ownerId: _o, createdAt: _c, updatedAt: _u, ...rest } = obj;
  return rest;
}

async function fetchOwnedCollection<T>(userId: string, colName: string): Promise<T[]> {
  const path = `users/${userId}/${colName}`;
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', userId),
      limit(MAX_DOCS_PER_COLLECTION),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...stripTimestamps(d.data()) }) as T);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

async function commitBatchedWrites(
  ops: { path: string; id: string; data: Record<string, unknown> }[],
): Promise<void> {
  const CHUNK = 350;
  for (let i = 0; i < ops.length; i += CHUNK) {
    const slice = ops.slice(i, i + CHUNK);
    const batch = writeBatch(db);
    for (const op of slice) {
      batch.set(doc(db, op.path, op.id), op.data);
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, slice[0]?.path ?? null);
    }
  }
}

export async function migrateStateToCloud(
  userId: string,
  state: PlannerState,
): Promise<void> {
  const ops: { path: string; id: string; data: Record<string, unknown> }[] = [];

  ops.push({
    path: `users/${userId}/settings`,
    id: 'planner',
    data: {
      ownerId: userId,
      stickyNotes: clampStr(state.stickyNotes, 4000, ''),
      monthlyGoal: clampAmount(state.monthlyGoal),
      migratedFromLocal: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
  });

  state.tasks.slice(0, 120).forEach((t) => {
    ops.push({
      path: `users/${userId}/tasks`,
      id: sanitizeDocId(t.id),
      data: { ...toTaskPayload(t, userId), createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
    });
  });

  state.preChecklists.slice(0, 60).forEach((p) => {
    ops.push({
      path: `users/${userId}/preChecklists`,
      id: sanitizeDocId(p.id),
      data: { ...toPreCheckPayload(p, userId), createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
    });
  });

  state.incomes.slice(0, 120).forEach((inc) => {
    ops.push({
      path: `users/${userId}/incomes`,
      id: sanitizeDocId(inc.id),
      data: { ...toIncomePayload(inc, userId), createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
    });
  });

  state.resources.slice(0, 80).forEach((r) => {
    ops.push({
      path: `users/${userId}/resources`,
      id: sanitizeDocId(r.id),
      data: { ...toResourcePayload(r, userId), createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
    });
  });

  state.clients.slice(0, 80).forEach((c) => {
    ops.push({
      path: `users/${userId}/clients`,
      id: sanitizeDocId(c.id),
      data: { ...toClientPayload(c, userId), createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
    });
  });

  state.collaborations.slice(0, 80).forEach((col) => {
    ops.push({
      path: `users/${userId}/collaborations`,
      id: sanitizeDocId(col.id),
      data: { ...toCollabPayload(col, userId), createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
    });
  });

  state.projects.slice(0, 80).forEach((p) => {
    ops.push({
      path: `users/${userId}/projects`,
      id: sanitizeDocId(p.id),
      data: { ...toProjectPayload(p, userId), createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
    });
  });

  await commitBatchedWrites(ops);
}

export async function loadOrInitWorkspace(
  userId: string,
  localSnapshot: PlannerState,
): Promise<{ state: PlannerState; migrated: boolean }> {
  const settingsPath = `users/${userId}/settings/planner`;
  let settingsSnap;
  try {
    settingsSnap = await getDoc(doc(db, `users/${userId}/settings`, 'planner'));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, settingsPath);
  }

  if (!settingsSnap.exists()) {
    await migrateStateToCloud(userId, localSnapshot);
    return { state: localSnapshot, migrated: true };
  }

  const settingsData = settingsSnap.data();
  const [tasks, preChecklists, incomes, resources, clients, collaborations, projects] =
    await Promise.all([
      fetchOwnedCollection<PlannerTask>(userId, 'tasks'),
      fetchOwnedCollection<PreChecklistItem>(userId, 'preChecklists'),
      fetchOwnedCollection<IncomeRecord>(userId, 'incomes'),
      fetchOwnedCollection<ResourceItem>(userId, 'resources'),
      fetchOwnedCollection<ClientRecord>(userId, 'clients'),
      fetchOwnedCollection<CollabRecord>(userId, 'collaborations'),
      fetchOwnedCollection<ProjectLeadRecord>(userId, 'projects'),
    ]);

  return {
    migrated: false,
    state: {
      tasks,
      preChecklists,
      incomes,
      resources,
      clients,
      collaborations,
      projects,
      stickyNotes: typeof settingsData.stickyNotes === 'string' ? settingsData.stickyNotes : '',
      monthlyGoal:
        typeof settingsData.monthlyGoal === 'number' && !Number.isNaN(settingsData.monthlyGoal)
          ? settingsData.monthlyGoal
          : 15000,
    },
  };
}

export async function saveSettingsPatch(
  userId: string,
  patch: { stickyNotes?: string; monthlyGoal?: number },
): Promise<void> {
  const path = `users/${userId}/settings/planner`;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.stickyNotes !== undefined) {
    payload.stickyNotes = clampStr(patch.stickyNotes, 4000, '');
  }
  if (patch.monthlyGoal !== undefined) {
    payload.monthlyGoal = clampAmount(patch.monthlyGoal);
  }
  try {
    await updateDoc(doc(db, `users/${userId}/settings`, 'planner'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createTaskDoc(userId: string, task: PlannerTask): Promise<void> {
  const id = sanitizeDocId(task.id);
  const path = `users/${userId}/tasks/${id}`;
  try {
    await setDoc(doc(db, `users/${userId}/tasks`, id), {
      ...toTaskPayload(task, userId),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTaskDoc(userId: string, task: PlannerTask): Promise<void> {
  const id = sanitizeDocId(task.id);
  const path = `users/${userId}/tasks/${id}`;
  const { ownerId: _o, ...fields } = toTaskPayload(task, userId);
  try {
    await updateDoc(doc(db, `users/${userId}/tasks`, id), {
      ...fields,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteDocById(userId: string, colName: string, docId: string): Promise<void> {
  const id = sanitizeDocId(docId);
  const path = `users/${userId}/${colName}/${id}`;
  try {
    await deleteDoc(doc(db, `users/${userId}/${colName}`, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createPreCheckDoc(userId: string, item: PreChecklistItem): Promise<void> {
  const id = sanitizeDocId(item.id);
  const path = `users/${userId}/preChecklists/${id}`;
  try {
    await setDoc(doc(db, `users/${userId}/preChecklists`, id), {
      ...toPreCheckPayload(item, userId),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updatePreCheckDoc(userId: string, item: PreChecklistItem): Promise<void> {
  const id = sanitizeDocId(item.id);
  const path = `users/${userId}/preChecklists/${id}`;
  const { ownerId: _o, ...fields } = toPreCheckPayload(item, userId);
  try {
    await updateDoc(doc(db, `users/${userId}/preChecklists`, id), {
      ...fields,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function resetAllPreChecksCloud(userId: string, items: PreChecklistItem[]): Promise<void> {
  if (items.length === 0) return;
  const batch = writeBatch(db);
  items.forEach((item) => {
    const id = sanitizeDocId(item.id);
    batch.update(doc(db, `users/${userId}/preChecklists`, id), {
      done: false,
      updatedAt: serverTimestamp(),
    });
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${userId}/preChecklists`);
  }
}

export async function createIncomeDoc(userId: string, item: IncomeRecord): Promise<void> {
  const id = sanitizeDocId(item.id);
  const path = `users/${userId}/incomes/${id}`;
  try {
    await setDoc(doc(db, `users/${userId}/incomes`, id), {
      ...toIncomePayload(item, userId),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateIncomeDoc(userId: string, item: IncomeRecord): Promise<void> {
  const id = sanitizeDocId(item.id);
  const path = `users/${userId}/incomes/${id}`;
  const { ownerId: _o, ...fields } = toIncomePayload(item, userId);
  try {
    await updateDoc(doc(db, `users/${userId}/incomes`, id), {
      ...fields,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createResourceDoc(userId: string, item: ResourceItem): Promise<void> {
  const id = sanitizeDocId(item.id);
  const path = `users/${userId}/resources/${id}`;
  try {
    await setDoc(doc(db, `users/${userId}/resources`, id), {
      ...toResourcePayload(item, userId),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createClientDoc(userId: string, item: ClientRecord): Promise<void> {
  const id = sanitizeDocId(item.id);
  const path = `users/${userId}/clients/${id}`;
  try {
    await setDoc(doc(db, `users/${userId}/clients`, id), {
      ...toClientPayload(item, userId),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateClientDoc(userId: string, item: ClientRecord): Promise<void> {
  const id = sanitizeDocId(item.id);
  const path = `users/${userId}/clients/${id}`;
  const { ownerId: _o, ...fields } = toClientPayload(item, userId);
  try {
    await updateDoc(doc(db, `users/${userId}/clients`, id), {
      ...fields,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createCollabDoc(userId: string, item: CollabRecord): Promise<void> {
  const id = sanitizeDocId(item.id);
  const path = `users/${userId}/collaborations/${id}`;
  try {
    await setDoc(doc(db, `users/${userId}/collaborations`, id), {
      ...toCollabPayload(item, userId),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCollabDoc(userId: string, item: CollabRecord): Promise<void> {
  const id = sanitizeDocId(item.id);
  const path = `users/${userId}/collaborations/${id}`;
  const { ownerId: _o, ...fields } = toCollabPayload(item, userId);
  try {
    await updateDoc(doc(db, `users/${userId}/collaborations`, id), {
      ...fields,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createProjectDoc(userId: string, item: ProjectLeadRecord): Promise<void> {
  const id = sanitizeDocId(item.id);
  const path = `users/${userId}/projects/${id}`;
  try {
    await setDoc(doc(db, `users/${userId}/projects`, id), {
      ...toProjectPayload(item, userId),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProjectDoc(userId: string, item: ProjectLeadRecord): Promise<void> {
  const id = sanitizeDocId(item.id);
  const path = `users/${userId}/projects/${id}`;
  const { ownerId: _o, ...fields } = toProjectPayload(item, userId);
  try {
    await updateDoc(doc(db, `users/${userId}/projects`, id), {
      ...fields,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
