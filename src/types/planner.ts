export type TaskStatus = 'inicio' | 'comienzo' | 'terminado';
export type SubTaskStatus = 'pendiente' | 'en_proceso' | 'atorado' | 'listo';
export type PublicationStatus = 'pendiente' | 'revision' | 'programado' | 'publicado';
export type PriorityLevel = 'alta' | 'media' | 'baja';
export type ClientStatus = 'activo' | 'pausa' | 'finalizado';
export type CollabStatus = 'negociacion' | 'confirmada' | 'en_produccion' | 'publicada' | 'cancelada';
export type CollabType = 'pagada' | 'intercambio' | 'ugc' | 'embajadora';
export type ProjectStage = 'futuro_cliente' | 'prospecto' | 'futura_colaboracion';
export type IncomeStatus = 'cobrado' | 'pendiente';
export type ResourceKind = 'drive' | 'content';
export type TabId =
  | 'board'
  | 'general'
  | 'calendar'
  | 'schedule'
  | 'platforms'
  | 'priorities'
  | 'clients'
  | 'collaborations'
  | 'projects'
  | 'income'
  | 'links';

export interface ContentTypeConfig {
  id: string;
  label: string;
  emoji: string;
  bgClass: string;
  solidBg: string;
  solidText: string;
}

export interface PlatformConfig {
  id: string;
  label: string;
  short: string;
  emoji: string;
  bgClass: string;
  solidBg: string;
  solidText: string;
}

export interface PlannerTask {
  id: string;
  title: string;
  type: string;
  status: TaskStatus;
  year: number;
  month: number;
  day: number;
  startTime: string;
  endTime: string;
  platforms: string[];
  platformsDone: string[];
  notes: string;
  designStatus?: SubTaskStatus;
  copyStatus?: SubTaskStatus;
  publicationStatus?: PublicationStatus;
  priority?: PriorityLevel;
}

export interface ClientRecord {
  id: string;
  name: string;
  brand: string;
  service: string;
  contact: string;
  budget: number;
  status: ClientStatus;
  nextDate: string;
  notes: string;
}

export interface CollabRecord {
  id: string;
  brand: string;
  type: CollabType;
  platform: string;
  deliverables: string;
  amount: number;
  status: CollabStatus;
  dueDate: string;
  contact: string;
  notes: string;
}

export interface ProjectLeadRecord {
  id: string;
  title: string;
  stage: ProjectStage;
  priority: PriorityLevel;
  estimatedValue: number;
  contact: string;
  targetDate: string;
  notes: string;
}

export interface PreChecklistItem {
  id: string;
  text: string;
  platform: string;
  done: boolean;
}

export interface IncomeRecord {
  id: string;
  title: string;
  amount: number;
  status: IncomeStatus;
  type: string;
  year: number;
  month: number;
}

export interface ResourceItem {
  id: string;
  kind: ResourceKind;
  name: string;
  tag: string;
  url: string;
}

export interface PlannerState {
  tasks: PlannerTask[];
  preChecklists: PreChecklistItem[];
  incomes: IncomeRecord[];
  resources: ResourceItem[];
  clients: ClientRecord[];
  collaborations: CollabRecord[];
  projects: ProjectLeadRecord[];
  stickyNotes: string;
  monthlyGoal: number;
}

export const MONTHS: readonly string[] = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

export const CONTENT_TYPES: readonly ContentTypeConfig[] = [
  {
    id: 'fotografia',
    label: 'Fotografía',
    emoji: '📸',
    bgClass: 'bg-[#FFD6E8]',
    solidBg: '#E11D74',
    solidText: '#FFFFFF',
  },
  {
    id: 'edicion',
    label: 'Edición',
    emoji: '🎬',
    bgClass: 'bg-[#BCE7FA]',
    solidBg: '#7C3AED',
    solidText: '#FFFFFF',
  },
  {
    id: 'video',
    label: 'Video / Reels',
    emoji: '🎥',
    bgClass: 'bg-[#D9F95F]',
    solidBg: '#0EA5E9',
    solidText: '#FFFFFF',
  },
  {
    id: 'diseno',
    label: 'Diseño',
    emoji: '🎨',
    bgClass: 'bg-[#E5D4FF]',
    solidBg: '#FACC15',
    solidText: '#18181B',
  },
  {
    id: 'copy',
    label: 'Copywriting',
    emoji: '✍️',
    bgClass: 'bg-[#FFF3B0]',
    solidBg: '#F97316',
    solidText: '#FFFFFF',
  },
  {
    id: 'publicacion',
    label: 'Publicación',
    emoji: '📱',
    bgClass: 'bg-[#D1FAE5]',
    solidBg: '#00C875',
    solidText: '#FFFFFF',
  },
  {
    id: 'otro',
    label: 'Otro',
    emoji: '•',
    bgClass: 'bg-[#F4F4F5]',
    solidBg: '#6B7280',
    solidText: '#FFFFFF',
  },
];

export const PLATFORMS: readonly PlatformConfig[] = [
  {
    id: 'instagram',
    label: 'Instagram',
    short: 'IG',
    emoji: '📸',
    bgClass: 'bg-[#FFD6E8]',
    solidBg: '#A25DDC',
    solidText: '#FFFFFF',
  },
  {
    id: 'tiktok',
    label: 'TikTok',
    short: 'TT',
    emoji: '🎵',
    bgClass: 'bg-[#BCE7FA]',
    solidBg: '#00B8D9',
    solidText: '#FFFFFF',
  },
  {
    id: 'youtube',
    label: 'YouTube',
    short: 'YT',
    emoji: '▶️',
    bgClass: 'bg-[#FFF3B0]',
    solidBg: '#E2445C',
    solidText: '#FFFFFF',
  },
  {
    id: 'pinterest',
    label: 'Pinterest',
    short: 'PIN',
    emoji: '📌',
    bgClass: 'bg-[#FECDD3]',
    solidBg: '#E11D48',
    solidText: '#FFFFFF',
  },
  {
    id: 'facebook',
    label: 'Facebook',
    short: 'FB',
    emoji: '📘',
    bgClass: 'bg-[#E5D4FF]',
    solidBg: '#3B82F6',
    solidText: '#FFFFFF',
  },
  {
    id: 'threads',
    label: 'Threads',
    short: 'TH',
    emoji: '🧵',
    bgClass: 'bg-[#ECFF9E]',
    solidBg: '#5B21B6',
    solidText: '#FFFFFF',
  },
];

export const SUB_STATUS_OPTIONS: {
  id: SubTaskStatus;
  label: string;
  bg: string;
  text: string;
}[] = [
  { id: 'pendiente', label: 'Pendiente', bg: '#C4C4C4', text: '#18181B' },
  { id: 'en_proceso', label: 'En proceso', bg: '#FDAB3D', text: '#18181B' },
  { id: 'atorado', label: 'Atorado', bg: '#E2445C', text: '#FFFFFF' },
  { id: 'listo', label: 'Listo', bg: '#00C875', text: '#FFFFFF' },
];

export const PUB_STATUS_OPTIONS: {
  id: PublicationStatus;
  label: string;
  bg: string;
  text: string;
  mappedStatus: TaskStatus;
}[] = [
  { id: 'pendiente', label: 'Pendiente', bg: '#579BFC', text: '#FFFFFF', mappedStatus: 'inicio' },
  { id: 'revision', label: 'Por revisar', bg: '#784BD1', text: '#FFFFFF', mappedStatus: 'comienzo' },
  { id: 'programado', label: 'Programado', bg: '#FDAB3D', text: '#18181B', mappedStatus: 'comienzo' },
  { id: 'publicado', label: 'Publicado', bg: '#00C875', text: '#FFFFFF', mappedStatus: 'terminado' },
];

export const DRIVE_TAGS: readonly string[] = [
  '📸 Fotos',
  '🎬 Videos / Edits',
  '🎨 Diseños / Assets',
  '📄 Clientes / Contratos',
];

export const CONTENT_LINK_TAGS: readonly string[] = [
  'Inspiración',
  '🎨 Canva / Figma',
  '🎵 Audio / Trend',
  '📱 Post / Referencia',
];

export const STORAGE_KEY = 'creator_studio_planner_v2';
export const LEGACY_STORAGE_KEY = 'creator_studio_planner_v1';

export function uid(): string {
  return `id_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
}

export function getContentType(typeId: string): ContentTypeConfig {
  return CONTENT_TYPES.find((c) => c.id === typeId) ?? CONTENT_TYPES[CONTENT_TYPES.length - 1];
}

export function getPlatform(platformId: string): PlatformConfig | undefined {
  return PLATFORMS.find((p) => p.id === platformId);
}

export function getDerivedSubStatus(task: PlannerTask, field: 'designStatus' | 'copyStatus'): SubTaskStatus {
  const existing = task[field];
  if (existing) return existing;
  if (task.status === 'terminado') return 'listo';
  if (task.status === 'comienzo') return 'en_proceso';
  return 'pendiente';
}

export function getDerivedPubStatus(task: PlannerTask): PublicationStatus {
  if (task.publicationStatus) return task.publicationStatus;
  if (task.status === 'terminado') return 'publicado';
  if (task.status === 'comienzo') return 'programado';
  return 'pendiente';
}

export function formatCurrency(value: number): string {
  return `$${Number(value || 0).toLocaleString('es-MX')}`;
}

export function formatDateInputValue(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function isTaskOverdue(task: PlannerTask): boolean {
  if (task.status === 'terminado') return false;
  const today = new Date();
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const taskDate = new Date(task.year, task.month, task.day).getTime();
  return taskDate < todayStart;
}

export function getDefaultState(): PlannerState {
  const now = new Date();
  const m = now.getMonth();
  const y = now.getFullYear();
  const d = now.getDate();

  const plusDays = (offset: number) => {
    const dt = new Date(y, m, d + offset);
    return { year: dt.getFullYear(), month: dt.getMonth(), day: dt.getDate() };
  };

  const d1 = plusDays(0);
  const d2 = plusDays(1);
  const d3 = plusDays(2);
  const d4 = plusDays(5);
  const d5 = plusDays(8);

  return {
    tasks: [
      {
        id: uid(),
        title: 'Sesión de fotos producto skincare',
        type: 'fotografia',
        status: 'inicio',
        ...d1,
        startTime: '10:00',
        endTime: '12:00',
        platforms: ['instagram', 'pinterest'],
        platformsDone: [],
        notes: 'Luz natural, fondo rosa pastel + props de flores.',
        designStatus: 'pendiente',
        copyStatus: 'listo',
        publicationStatus: 'pendiente',
      },
      {
        id: uid(),
        title: 'Edición Reel backstage + subtítulos',
        type: 'edicion',
        status: 'comienzo',
        ...d2,
        startTime: '14:00',
        endTime: '15:30',
        platforms: ['instagram', 'tiktok', 'youtube'],
        platformsDone: ['instagram'],
        notes: 'Exportar sin marca de agua para TikTok y Shorts.',
        designStatus: 'en_proceso',
        copyStatus: 'listo',
        publicationStatus: 'programado',
      },
      {
        id: uid(),
        title: 'Diseñar carrusel portada estilo editorial',
        type: 'diseno',
        status: 'terminado',
        ...d3,
        startTime: '09:00',
        endTime: '10:00',
        platforms: ['instagram', 'facebook'],
        platformsDone: ['instagram', 'facebook'],
        notes: 'Exportado en 1080x1350 listo para publicar.',
        designStatus: 'listo',
        copyStatus: 'listo',
        publicationStatus: 'publicado',
      },
      {
        id: uid(),
        title: 'Guion y tips rápidos en Pinterest',
        type: 'copy',
        status: 'comienzo',
        ...d4,
        startTime: '11:00',
        endTime: '12:00',
        platforms: ['pinterest'],
        platformsDone: [],
        notes: 'Definir títulos cortos con palabras clave.',
        designStatus: 'atorado',
        copyStatus: 'en_proceso',
        publicationStatus: 'revision',
      },
      {
        id: uid(),
        title: 'Video tutorial para TikTok y Reels',
        type: 'video',
        status: 'inicio',
        ...d5,
        startTime: '16:00',
        endTime: '17:30',
        platforms: ['tiktok', 'instagram'],
        platformsDone: [],
        notes: 'Grabar con luz frontal y audio en tendencia.',
        designStatus: 'pendiente',
        copyStatus: 'pendiente',
        publicationStatus: 'pendiente',
      },
    ],
    preChecklists: [
      { id: uid(), text: 'Revisar ortografía en portada y subtítulos', platform: 'instagram', done: true },
      { id: uid(), text: 'Guardar audio en tendencia antes de exportar', platform: 'tiktok', done: false },
      { id: uid(), text: 'Subir portada llamativa + hashtags clave', platform: 'youtube', done: false },
      { id: uid(), text: 'Agregar enlace al tablero o sitio en el Pin', platform: 'pinterest', done: false },
      { id: uid(), text: 'Responder primeros comentarios en los primeros 15 min', platform: 'instagram', done: false },
    ],
    incomes: [
      {
        id: uid(),
        title: 'Paquete 10 Fotos + 2 Reels (Marca Local)',
        amount: 4500,
        status: 'cobrado',
        type: 'fotografia',
        year: y,
        month: m,
      },
      {
        id: uid(),
        title: 'Edición mensual de TikToks',
        amount: 3200,
        status: 'pendiente',
        type: 'edicion',
        year: y,
        month: m,
      },
    ],
    resources: [
      { id: uid(), kind: 'drive', name: 'Fotos RAW & Selección Clientes', tag: '📸 Fotos', url: 'https://drive.google.com' },
      { id: uid(), kind: 'drive', name: 'Videos Editados & Exportaciones', tag: '🎬 Videos / Edits', url: 'https://drive.google.com' },
      { id: uid(), kind: 'content', name: 'Tablero de Inspiración Pinterest', tag: 'Inspiración', url: 'https://mx.pinterest.com' },
      { id: uid(), kind: 'content', name: 'Plantillas Carruseles Canva', tag: '🎨 Canva / Figma', url: 'https://www.canva.com' },
    ],
    stickyNotes:
      'Recordar subir historias del detrás de cámaras.\nRevisar entregas del viernes antes de las 5 PM.',
    clients: [
      {
        id: uid(),
        name: 'Laura Méndez',
        brand: 'Glow Skincare MX',
        service: 'Paquete mensual 8 Fotos + 4 Reels',
        contact: '@glowskincare.mx',
        budget: 6500,
        status: 'activo',
        nextDate: formatDateInputValue(d2.year, d2.month, d2.day),
        notes: 'Entrega el día 15 de cada mes.',
      },
      {
        id: uid(),
        name: 'Sofía Ruiz',
        brand: 'Atelier Flor Studio',
        service: 'Sesión de temporada + diseño carruseles',
        contact: 'hola@atelierflor.com',
        budget: 4200,
        status: 'activo',
        nextDate: formatDateInputValue(d4.year, d4.month, d4.day),
        notes: 'Prefiere paleta en tonos pastel.',
      },
    ],
    collaborations: [
      {
        id: uid(),
        brand: 'Velvet Beauty Lab',
        type: 'pagada',
        platform: 'instagram',
        deliverables: '1 Reel + 3 Historias con enlace',
        amount: 3500,
        status: 'confirmada',
        dueDate: formatDateInputValue(d3.year, d3.month, d3.day),
        contact: '@velvetbeautylab',
        notes: 'Enviar borrador para aprobación antes de subir.',
      },
      {
        id: uid(),
        brand: 'Aura Matcha Bar',
        type: 'intercambio',
        platform: 'tiktok',
        deliverables: '1 TikTok reseña + unboxing',
        amount: 0,
        status: 'negociacion',
        dueDate: formatDateInputValue(d5.year, d5.month, d5.day),
        contact: '@auramatchabar',
        notes: 'Incluye kit degustación completo.',
      },
    ],
    projects: [
      {
        id: uid(),
        title: 'Boutique Loma Alta — Contenido mensual',
        stage: 'futuro_cliente',
        priority: 'alta',
        estimatedValue: 8000,
        contact: '@boutiquelomaalta',
        targetDate: formatDateInputValue(d4.year, d4.month, d4.day),
        notes: 'Mandar propuesta de paquete básico y premium.',
      },
      {
        id: uid(),
        title: 'Estudio Pilares — Fotos para lanzamiento',
        stage: 'prospecto',
        priority: 'media',
        estimatedValue: 5000,
        contact: 'contacto@estudiopilares.mx',
        targetDate: formatDateInputValue(d5.year, d5.month, d5.day),
        notes: 'Pidieron cotización por Instagram DM.',
      },
      {
        id: uid(),
        title: 'Solara Accesorios — Campaña verano',
        stage: 'futura_colaboracion',
        priority: 'alta',
        estimatedValue: 4000,
        contact: '@solara.accesorios',
        targetDate: formatDateInputValue(d5.year, d5.month, d5.day),
        notes: 'Proponer colaboración de Reels + Stories.',
      },
    ],
    monthlyGoal: 15000,
  };
}

export function normalizeState(raw: unknown): PlannerState | null {
  if (!raw || typeof raw !== 'object') return null;
  const parsed = raw as Partial<PlannerState>;
  if (!Array.isArray(parsed.tasks)) return null;

  const fallback = getDefaultState();
  return {
    tasks: parsed.tasks.map((t) => ({
      id: typeof t.id === 'string' && t.id ? t.id : uid(),
      title: String(t.title || 'Sin título'),
      type: typeof t.type === 'string' ? t.type : 'otro',
      status: t.status === 'comienzo' || t.status === 'terminado' ? t.status : 'inicio',
      year: Number(t.year) || new Date().getFullYear(),
      month: Math.max(0, Math.min(11, Number(t.month) || 0)),
      day: Math.max(1, Math.min(31, Number(t.day) || 1)),
      startTime: typeof t.startTime === 'string' ? t.startTime : '10:00',
      endTime: typeof t.endTime === 'string' ? t.endTime : '11:00',
      platforms: Array.isArray(t.platforms) ? t.platforms.filter((p): p is string => typeof p === 'string') : [],
      platformsDone: Array.isArray(t.platformsDone) ? t.platformsDone.filter((p): p is string => typeof p === 'string') : [],
      notes: typeof t.notes === 'string' ? t.notes : '',
      designStatus:
        t.designStatus === 'pendiente' ||
        t.designStatus === 'en_proceso' ||
        t.designStatus === 'atorado' ||
        t.designStatus === 'listo'
          ? t.designStatus
          : undefined,
      copyStatus:
        t.copyStatus === 'pendiente' ||
        t.copyStatus === 'en_proceso' ||
        t.copyStatus === 'atorado' ||
        t.copyStatus === 'listo'
          ? t.copyStatus
          : undefined,
      publicationStatus:
        t.publicationStatus === 'pendiente' ||
        t.publicationStatus === 'revision' ||
        t.publicationStatus === 'programado' ||
        t.publicationStatus === 'publicado'
          ? t.publicationStatus
          : undefined,
      priority:
        t.priority === 'alta' || t.priority === 'media' || t.priority === 'baja'
          ? t.priority
          : undefined,
    })),
    preChecklists: Array.isArray(parsed.preChecklists)
      ? parsed.preChecklists.map((item) => ({
          id: typeof item.id === 'string' && item.id ? item.id : uid(),
          text: String(item.text || ''),
          platform: typeof item.platform === 'string' ? item.platform : 'general',
          done: Boolean(item.done),
        }))
      : fallback.preChecklists,
    incomes: Array.isArray(parsed.incomes)
      ? parsed.incomes.map((inc) => ({
          id: typeof inc.id === 'string' && inc.id ? inc.id : uid(),
          title: String(inc.title || ''),
          amount: Number(inc.amount) || 0,
          status: inc.status === 'pendiente' ? 'pendiente' : 'cobrado',
          type: typeof inc.type === 'string' ? inc.type : 'otro',
          year: Number(inc.year) || new Date().getFullYear(),
          month: Math.max(0, Math.min(11, Number(inc.month) || 0)),
        }))
      : [],
    resources: Array.isArray(parsed.resources)
      ? parsed.resources.map((r) => ({
          id: typeof r.id === 'string' && r.id ? r.id : uid(),
          kind: r.kind === 'drive' ? 'drive' : 'content',
          name: String(r.name || ''),
          tag: typeof r.tag === 'string' ? r.tag : 'Inspiración',
          url: sanitizeUrl(String(r.url || '')),
        }))
      : [],
    clients: Array.isArray(parsed.clients)
      ? parsed.clients.map((c) => ({
          id: typeof c.id === 'string' && c.id ? c.id : uid(),
          name: String(c.name || ''),
          brand: String(c.brand || ''),
          service: String(c.service || ''),
          contact: String(c.contact || ''),
          budget: Number(c.budget) || 0,
          status: c.status === 'pausa' || c.status === 'finalizado' ? c.status : 'activo',
          nextDate: typeof c.nextDate === 'string' ? c.nextDate : '',
          notes: String(c.notes || ''),
        }))
      : fallback.clients,
    collaborations: Array.isArray(parsed.collaborations)
      ? parsed.collaborations.map((col) => ({
          id: typeof col.id === 'string' && col.id ? col.id : uid(),
          brand: String(col.brand || ''),
          type:
            col.type === 'intercambio' || col.type === 'ugc' || col.type === 'embajadora'
              ? col.type
              : 'pagada',
          platform: typeof col.platform === 'string' ? col.platform : 'instagram',
          deliverables: String(col.deliverables || ''),
          amount: Number(col.amount) || 0,
          status:
            col.status === 'confirmada' ||
            col.status === 'en_produccion' ||
            col.status === 'publicada' ||
            col.status === 'cancelada'
              ? col.status
              : 'negociacion',
          dueDate: typeof col.dueDate === 'string' ? col.dueDate : '',
          contact: String(col.contact || ''),
          notes: String(col.notes || ''),
        }))
      : fallback.collaborations,
    projects: Array.isArray(parsed.projects)
      ? parsed.projects.map((p) => ({
          id: typeof p.id === 'string' && p.id ? p.id : uid(),
          title: String(p.title || ''),
          stage:
            p.stage === 'prospecto' || p.stage === 'futura_colaboracion'
              ? p.stage
              : 'futuro_cliente',
          priority:
            p.priority === 'alta' || p.priority === 'baja' ? p.priority : 'media',
          estimatedValue: Number(p.estimatedValue) || 0,
          contact: String(p.contact || ''),
          targetDate: typeof p.targetDate === 'string' ? p.targetDate : '',
          notes: String(p.notes || ''),
        }))
      : fallback.projects,
    stickyNotes: typeof parsed.stickyNotes === 'string' ? parsed.stickyNotes : '',
    monthlyGoal: typeof parsed.monthlyGoal === 'number' && !Number.isNaN(parsed.monthlyGoal) ? parsed.monthlyGoal : 15000,
  };
}

export function sanitizeUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function loadInitialState(): PlannerState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY);
    if (raw) {
      const normalized = normalizeState(JSON.parse(raw));
      if (normalized) return normalized;
    }
  } catch {
    // Fallback to default state if storage is unavailable or corrupted
  }
  const def = getDefaultState();
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(def));
  } catch {
    // Ignore storage quota errors
  }
  return def;
}
