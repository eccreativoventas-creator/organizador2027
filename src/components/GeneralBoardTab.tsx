import { useMemo, useRef, useState, type DragEvent, type KeyboardEvent } from 'react';
import {
  AlertCircle,
  ArrowUpDown,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  GripVertical,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  CONTENT_TYPES,
  MONTHS,
  PLATFORMS,
  PUB_STATUS_OPTIONS,
  type PlannerTask,
  type PublicationStatus,
  SUB_STATUS_OPTIONS,
  type SubTaskStatus,
  type TaskStatus,
  formatDateInputValue,
  getContentType,
  getDerivedPubStatus,
  getDerivedSubStatus,
  getPlatform,
  isTaskOverdue,
  uid,
} from '../types/planner';

interface GeneralBoardTabProps {
  allTasks: PlannerTask[];
  selectedYear: number;
  selectedMonth: number;
  onUpdateTask: (taskId: string, patch: Partial<PlannerTask>) => void;
  onCreateInlineTask: (task: PlannerTask) => void;
  onMoveStatus: (taskId: string, status: TaskStatus) => void;
  onOpenNewTask: () => void;
  onEditTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
}

type GroupMode = 'week' | 'status';
type SortMode = 'date_asc' | 'date_desc' | 'priority' | 'status' | 'title' | 'type';

const PRIORITY_RANK: Record<string, number> = { alta: 0, media: 1, baja: 2 };
const STATUS_RANK: Record<string, number> = { inicio: 0, comienzo: 1, terminado: 2 };
const PRIORITY_COLOR: Record<string, string> = {
  alta: '#E2445C',
  media: '#F59E0B',
  baja: '#00A85F',
};
const PRIORITY_LABEL: Record<string, string> = {
  alta: 'Prioridad alta',
  media: 'Prioridad media',
  baja: 'Prioridad baja',
};

interface GroupDef {
  id: string;
  label: string;
  color: string;
  tasks: PlannerTask[];
  defaultDateOffset?: number;
  defaultStatus?: TaskStatus;
  defaultPubStatus?: PublicationStatus;
}

function getStartOfWeek(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = (d.getDay() + 6) % 7; // Monday = 0
  d.setDate(d.getDate() - day);
  return d;
}

export default function GeneralBoardTab({
  allTasks,
  onUpdateTask,
  onCreateInlineTask,
  onMoveStatus,
  onOpenNewTask,
  onEditTask,
  onDeleteTask,
}: GeneralBoardTabProps) {
  const [groupMode, setGroupMode] = useState<GroupMode>('week');
  const [sortMode, setSortMode] = useState<SortMode>('date_asc');
  const [searchQuery, setSearchQuery] = useState('');
  const [channelFilter, setChannelFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pendientes' | TaskStatus>('all');
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [inlineDrafts, setInlineDrafts] = useState<Record<string, string>>({});
  const [editingTitleId, setEditingTitleId] = useState<string | null>(null);
  const [titleDraft, setTitleDraft] = useState('');
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverGroup, setDragOverGroup] = useState<string | null>(null);
  const dragIdRef = useRef<string | null>(null);

  const today = useMemo(() => new Date(), []);
  const startOfThisWeek = useMemo(() => getStartOfWeek(today), [today]);
  const startOfNextWeek = useMemo(() => {
    const d = new Date(startOfThisWeek);
    d.setDate(d.getDate() + 7);
    return d;
  }, [startOfThisWeek]);
  const startOfAfterNext = useMemo(() => {
    const d = new Date(startOfThisWeek);
    d.setDate(d.getDate() + 14);
    return d;
  }, [startOfThisWeek]);

  const compareTasks = useMemo(() => {
    const byDateAsc = (a: PlannerTask, b: PlannerTask) =>
      a.year - b.year ||
      a.month - b.month ||
      a.day - b.day ||
      String(a.startTime || '').localeCompare(String(b.startTime || '')) ||
      (PRIORITY_RANK[a.priority ?? 'media'] ?? 1) - (PRIORITY_RANK[b.priority ?? 'media'] ?? 1) ||
      String(a.title || '').localeCompare(String(b.title || ''), 'es');

    return (a: PlannerTask, b: PlannerTask): number => {
      if (sortMode === 'date_desc') {
        return (
          b.year - a.year ||
          b.month - a.month ||
          b.day - a.day ||
          String(b.startTime || '').localeCompare(String(a.startTime || '')) ||
          String(a.title || '').localeCompare(String(b.title || ''), 'es')
        );
      }
      if (sortMode === 'priority') {
        return (
          (PRIORITY_RANK[a.priority ?? 'media'] ?? 1) -
            (PRIORITY_RANK[b.priority ?? 'media'] ?? 1) || byDateAsc(a, b)
        );
      }
      if (sortMode === 'status') {
        return (STATUS_RANK[a.status] ?? 0) - (STATUS_RANK[b.status] ?? 0) || byDateAsc(a, b);
      }
      if (sortMode === 'title') {
        return String(a.title || '').localeCompare(String(b.title || ''), 'es') || byDateAsc(a, b);
      }
      if (sortMode === 'type') {
        return (
          getContentType(a.type).label.localeCompare(getContentType(b.type).label, 'es') ||
          byDateAsc(a, b)
        );
      }
      return byDateAsc(a, b);
    };
  }, [sortMode]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...allTasks]
      .filter((t) => {
        if (statusFilter === 'pendientes') return t.status !== 'terminado';
        if (statusFilter !== 'all') return t.status === statusFilter;
        return true;
      })
      .filter((t) => {
        if (channelFilter === 'all') return true;
        return Array.isArray(t.platforms) && t.platforms.includes(channelFilter);
      })
      .filter((t) => {
        if (!q) return true;
        return (
          String(t.title || '').toLowerCase().includes(q) ||
          String(t.notes || '').toLowerCase().includes(q) ||
          getContentType(t.type).label.toLowerCase().includes(q) ||
          (MONTHS[t.month] ?? '').toLowerCase().includes(q)
        );
      })
      .sort(compareTasks);
  }, [allTasks, statusFilter, channelFilter, searchQuery, compareTasks]);

  const groups: GroupDef[] = useMemo(() => {
    if (groupMode === 'status') {
      return [
        {
          id: 'inicio',
          label: 'Inicio / Pendientes',
          color: '#579BFC',
          tasks: filteredTasks.filter((t) => t.status === 'inicio'),
          defaultStatus: 'inicio',
          defaultPubStatus: 'pendiente',
        },
        {
          id: 'comienzo',
          label: 'En proceso / Programadas',
          color: '#FDAB3D',
          tasks: filteredTasks.filter((t) => t.status === 'comienzo'),
          defaultStatus: 'comienzo',
          defaultPubStatus: 'programado',
        },
        {
          id: 'terminado',
          label: 'Terminado / Publicadas',
          color: '#00C875',
          tasks: filteredTasks.filter((t) => t.status === 'terminado'),
          defaultStatus: 'terminado',
          defaultPubStatus: 'publicado',
        },
      ];
    }

    const thisWeekMs = startOfThisWeek.getTime();
    const nextWeekMs = startOfNextWeek.getTime();
    const afterNextMs = startOfAfterNext.getTime();

    const overdue: PlannerTask[] = [];
    const thisWeek: PlannerTask[] = [];
    const nextWeek: PlannerTask[] = [];
    const later: PlannerTask[] = [];
    const done: PlannerTask[] = [];

    filteredTasks.forEach((t) => {
      if (t.status === 'terminado') {
        done.push(t);
        return;
      }
      const taskMs = new Date(t.year, t.month, t.day).getTime();
      if (taskMs < thisWeekMs) overdue.push(t);
      else if (taskMs < nextWeekMs) thisWeek.push(t);
      else if (taskMs < afterNextMs) nextWeek.push(t);
      else later.push(t);
    });

    const result: GroupDef[] = [];
    if (overdue.length > 0) {
      result.push({
        id: 'overdue',
        label: 'Atrasadas',
        color: '#E2445C',
        tasks: overdue,
        defaultDateOffset: 0,
        defaultStatus: 'inicio',
        defaultPubStatus: 'pendiente',
      });
    }
    result.push(
      {
        id: 'this_week',
        label: 'Esta semana',
        color: '#579BFC',
        tasks: thisWeek,
        defaultDateOffset: 0,
        defaultStatus: 'inicio',
        defaultPubStatus: 'pendiente',
      },
      {
        id: 'next_week',
        label: 'Próxima semana',
        color: '#A25DDC',
        tasks: nextWeek,
        defaultDateOffset: 7,
        defaultStatus: 'inicio',
        defaultPubStatus: 'pendiente',
      },
      {
        id: 'later',
        label: 'Más adelante',
        color: '#FF4791',
        tasks: later,
        defaultDateOffset: 14,
        defaultStatus: 'inicio',
        defaultPubStatus: 'pendiente',
      },
      {
        id: 'done',
        label: 'Publicadas / Listas',
        color: '#00C875',
        tasks:
          sortMode === 'date_asc'
            ? [...done].sort(
                (a, b) =>
                  b.year - a.year ||
                  b.month - a.month ||
                  b.day - a.day ||
                  String(a.title || '').localeCompare(String(b.title || ''), 'es'),
              )
            : done,
        defaultDateOffset: 0,
        defaultStatus: 'terminado',
        defaultPubStatus: 'publicado',
      },
    );
    return result;
  }, [filteredTasks, groupMode, startOfThisWeek, startOfNextWeek, startOfAfterNext]);

  const toggleGroupCollapse = (groupId: string) => {
    setCollapsed((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  const handleInlineAdd = (group: GroupDef) => {
    const title = (inlineDrafts[group.id] || '').trim();
    if (!title) return;

    const baseDate = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() + (group.defaultDateOffset ?? 0),
    );
    const status = group.defaultStatus ?? 'inicio';
    const pubStatus = group.defaultPubStatus ?? 'pendiente';

    onCreateInlineTask({
      id: uid(),
      title,
      type: 'publicacion',
      status,
      year: baseDate.getFullYear(),
      month: baseDate.getMonth(),
      day: baseDate.getDate(),
      startTime: '10:00',
      endTime: '11:00',
      platforms: channelFilter !== 'all' ? [channelFilter] : ['instagram'],
      platformsDone: status === 'terminado' ? ['instagram'] : [],
      notes: '',
      designStatus: status === 'terminado' ? 'listo' : 'pendiente',
      copyStatus: status === 'terminado' ? 'listo' : 'pendiente',
      publicationStatus: pubStatus,
    });

    setInlineDrafts((prev) => ({ ...prev, [group.id]: '' }));
  };

  const handleInlineKeyDown = (e: KeyboardEvent<HTMLInputElement>, group: GroupDef) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleInlineAdd(group);
    }
  };

  const handleCommitTitle = (taskId: string) => {
    const trimmed = titleDraft.trim();
    if (trimmed) onUpdateTask(taskId, { title: trimmed });
    setEditingTitleId(null);
  };

  const handleDateChange = (taskId: string, value: string) => {
    if (!value) return;
    const [y, m, d] = value.split('-').map(Number);
    if (!y || !m || !d) return;
    onUpdateTask(taskId, { year: y, month: m - 1, day: d });
  };

  const handleChannelChange = (task: PlannerTask, nextChannel: string) => {
    if (!nextChannel) {
      onUpdateTask(task.id, { platforms: [], platformsDone: [] });
      return;
    }
    const rest = task.platforms.filter((p) => p !== nextChannel);
    onUpdateTask(task.id, { platforms: [nextChannel, ...rest] });
  };

  const handlePubStatusChange = (taskId: string, nextPub: PublicationStatus) => {
    const opt = PUB_STATUS_OPTIONS.find((o) => o.id === nextPub);
    if (!opt) return;
    onUpdateTask(taskId, { publicationStatus: nextPub });
    onMoveStatus(taskId, opt.mappedStatus);
  };

  const handleDragStart = (e: DragEvent<HTMLTableRowElement>, taskId: string) => {
    dragIdRef.current = taskId;
    setDraggedId(taskId);
    try {
      e.dataTransfer.setData('text/plain', taskId);
      e.dataTransfer.effectAllowed = 'move';
    } catch {
      // Fallback uses dragIdRef
    }
  };

  const handleDropOnGroup = (e: DragEvent<HTMLElement>, group: GroupDef) => {
    e.preventDefault();
    let id = dragIdRef.current || draggedId;
    if (!id) {
      try {
        id = e.dataTransfer.getData('text/plain');
      } catch {
        id = null;
      }
    }
    dragIdRef.current = null;
    setDragOverGroup(null);
    setDraggedId(null);
    if (!id) return;

    if (groupMode === 'status' && group.defaultStatus) {
      onUpdateTask(id, { publicationStatus: group.defaultPubStatus });
      onMoveStatus(id, group.defaultStatus);
      return;
    }

    if (group.id === 'done') {
      onUpdateTask(id, { publicationStatus: 'publicado', designStatus: 'listo', copyStatus: 'listo' });
      onMoveStatus(id, 'terminado');
      return;
    }

    const baseDate = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() + (group.defaultDateOffset ?? 0),
    );
    const task = allTasks.find((t) => t.id === id);
    if (task && task.status === 'terminado') {
      onMoveStatus(id, 'inicio');
      onUpdateTask(id, {
        year: baseDate.getFullYear(),
        month: baseDate.getMonth(),
        day: baseDate.getDate(),
        publicationStatus: 'pendiente',
      });
    } else {
      onUpdateTask(id, {
        year: baseDate.getFullYear(),
        month: baseDate.getMonth(),
        day: baseDate.getDate(),
      });
    }
  };

  const pendingCount = allTasks.filter((t) => t.status !== 'terminado').length;
  const doneCount = allTasks.filter((t) => t.status === 'terminado').length;

  return (
    <div className="animate-panel-in">
      {/* Header matching Monday-style Schedule */}
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-serif-editorial text-2xl font-extrabold text-[#18181B] sm:text-3xl">
            Cronograma de Contenido
          </h2>
          <p className="mt-0.5 text-xs font-medium text-[#52525B] sm:text-sm">
            Organiza cada publicación en filas horizontales con estados de color clicables.{' '}
            <span className="tabular-nums font-bold text-[#18181B]">
              {pendingCount} pendientes · {doneCount} listas
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border-[1.6px] border-[#18181B] bg-[#F4F4F5] p-0.5">
            <button
              type="button"
              onClick={() => setGroupMode('week')}
              className={`rounded-lg px-3 py-1.5 text-xs font-extrabold whitespace-nowrap cursor-pointer transition-colors ${
                groupMode === 'week' ? 'bg-white text-[#18181B] shadow-sm' : 'text-[#52525B]'
              }`}
            >
              Por semana
            </button>
            <button
              type="button"
              onClick={() => setGroupMode('status')}
              className={`rounded-lg px-3 py-1.5 text-xs font-extrabold whitespace-nowrap cursor-pointer transition-colors ${
                groupMode === 'status' ? 'bg-white text-[#18181B] shadow-sm' : 'text-[#52525B]'
              }`}
            >
              Por estado
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenNewTask}
            className="btn-pop shadow-pop-xs inline-flex items-center gap-1.5 rounded-lg border-[1.8px] border-[#18181B] bg-[#0073EA] px-4 py-2 text-xs font-extrabold text-white whitespace-nowrap cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Nueva tarea
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="mb-5 flex flex-wrap items-center gap-2 border-b border-[#E4E4E7] pb-4">
        <div className="relative flex min-w-[220px] flex-1 items-center sm:max-w-[280px]">
          <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#71717A]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar / filtrar tablero..."
            aria-label="Buscar en tablero general"
            className="w-full rounded-lg border-[1.6px] border-[#D4D4D8] bg-white py-1.5 pr-3 pl-8 text-xs font-medium text-[#18181B] outline-none focus:border-[#18181B]"
          />
        </div>

        <select
          value={channelFilter}
          onChange={(e) => setChannelFilter(e.target.value)}
          aria-label="Filtrar por canal"
          className="rounded-lg border-[1.6px] border-[#D4D4D8] bg-white px-3 py-1.5 text-xs font-bold text-[#18181B] outline-none focus:border-[#18181B]"
        >
          <option value="all">Todos los canales</option>
          {PLATFORMS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>

        <div className="inline-flex items-center gap-1.5 rounded-lg border-[1.6px] border-[#D4D4D8] bg-white px-2.5 py-1.5 focus-within:border-[#18181B]">
          <ArrowUpDown className="h-3.5 w-3.5 shrink-0 text-[#71717A]" aria-hidden="true" />
          <select
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as SortMode)}
            aria-label="Ordenar actividades"
            className="bg-transparent text-xs font-bold text-[#18181B] outline-none cursor-pointer"
          >
            <option value="date_asc">Fecha: próximas</option>
            <option value="date_desc">Fecha: recientes</option>
            <option value="priority">Prioridad: alta primero</option>
            <option value="status">Estado</option>
            <option value="title">Nombre (A–Z)</option>
            <option value="type">Categoría</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: 'Todos' },
              { id: 'pendientes', label: 'Solo pendientes' },
              { id: 'inicio', label: 'Inicio' },
              { id: 'comienzo', label: 'En proceso' },
              { id: 'terminado', label: 'Publicadas' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`rounded-lg border-[1.5px] px-2.5 py-1 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                statusFilter === f.id
                  ? 'border-[#18181B] bg-[#18181B] text-white'
                  : 'border-[#D4D4D8] bg-white text-[#18181B] hover:border-[#18181B]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Collapsible Horizontal Groups (Monday.com style) */}
      <div className="flex flex-col gap-6">
        {groups.map((group) => {
          const isCollapsed = Boolean(collapsed[group.id]);
          const isDragOver = dragOverGroup === group.id;

          return (
            <section
              key={group.id}
              onDragEnter={(e) => {
                e.preventDefault();
                if (dragOverGroup !== group.id) setDragOverGroup(group.id);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverGroup !== group.id) setDragOverGroup(group.id);
              }}
              onDragLeave={(e) => {
                const next = e.relatedTarget as Node | null;
                if (next && e.currentTarget.contains(next)) return;
                setDragOverGroup((curr) => (curr === group.id ? null : curr));
              }}
              onDrop={(e) => handleDropOnGroup(e, group)}
              className={`overflow-x-auto rounded-xl transition-colors ${
                isDragOver ? 'bg-[#FFF3B0]/50 ring-2 ring-dashed ring-[#18181B]' : ''
              }`}
            >
              <div className="min-w-[940px]">
                {/* Group Title Row */}
                <div className="mb-1.5 flex items-center justify-between px-1">
                  <button
                    type="button"
                    onClick={() => toggleGroupCollapse(group.id)}
                    className="inline-flex items-center gap-1.5 text-base font-extrabold cursor-pointer"
                    style={{ color: group.color }}
                  >
                    {isCollapsed ? (
                      <ChevronRight className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                    <span>{group.label}</span>
                    <span className="tabular-nums ml-1 text-xs font-bold text-[#71717A]">
                      ({group.tasks.length})
                    </span>
                  </button>
                </div>

                {!isCollapsed && (
                  <table className="w-full table-fixed border-separate border-spacing-y-[2px] text-left">
                    <thead>
                      <tr className="text-[11px] font-bold text-[#71717A]">
                        <th className="w-[27%] px-3 py-1.5">Actividad</th>
                        <th className="w-[12%] px-1 py-1.5 text-center">Canal</th>
                        <th className="w-[12%] px-1 py-1.5 text-center">Categoría</th>
                        <th className="w-[11%] px-1 py-1.5 text-center">Diseño</th>
                        <th className="w-[11%] px-1 py-1.5 text-center">Copy</th>
                        <th className="w-[12%] px-1 py-1.5 text-center">Publicación</th>
                        <th className="w-[11%] px-2 py-1.5 text-center">Fecha</th>
                        <th className="w-[4%] px-1 py-1.5" />
                      </tr>
                    </thead>

                    <tbody>
                      {group.tasks.map((task) => {
                        const primaryChannelId = task.platforms[0] || '';
                        const primaryPlatform = getPlatform(primaryChannelId);
                        const ct = getContentType(task.type);
                        const designSt = getDerivedSubStatus(task, 'designStatus');
                        const copySt = getDerivedSubStatus(task, 'copyStatus');
                        const pubSt = getDerivedPubStatus(task);
                        const designMeta =
                          SUB_STATUS_OPTIONS.find((s) => s.id === designSt) ??
                          SUB_STATUS_OPTIONS[0];
                        const copyMeta =
                          SUB_STATUS_OPTIONS.find((s) => s.id === copySt) ?? SUB_STATUS_OPTIONS[0];
                        const pubMeta =
                          PUB_STATUS_OPTIONS.find((s) => s.id === pubSt) ?? PUB_STATUS_OPTIONS[0];
                        const overdue = isTaskOverdue(task);
                        const isDone = task.status === 'terminado';
                        const isEditingTitle = editingTitleId === task.id;
                        const isDragging = draggedId === task.id;

                        return (
                          <tr
                            key={task.id}
                            draggable
                            onDragStart={(e) => handleDragStart(e, task.id)}
                            onDragEnd={() => {
                              setDraggedId(null);
                              setDragOverGroup(null);
                            }}
                            className={`group bg-[#F7F8FA] transition-opacity hover:bg-[#EFF1F5] ${
                              isDragging ? 'opacity-45' : ''
                            }`}
                          >
                            {/* Actividad / Title */}
                            <td className="relative h-10 bg-white px-2 py-0 shadow-[inset_0_0_0_1px_#E6E9EF]">
                              <span
                                className="absolute top-0 bottom-0 left-0 w-[6px]"
                                style={{ backgroundColor: group.color }}
                                aria-hidden="true"
                              />
                              <div className="flex items-center gap-1.5 pl-2">
                                <GripVertical className="h-3.5 w-3.5 shrink-0 cursor-grab text-[#A1A1AA] opacity-60 group-hover:opacity-100 active:cursor-grabbing" />
                                <span
                                  className="h-2 w-2 shrink-0 rounded-full"
                                  style={{ backgroundColor: PRIORITY_COLOR[task.priority ?? 'media'] ?? '#F59E0B' }}
                                  title={PRIORITY_LABEL[task.priority ?? 'media'] ?? 'Prioridad media'}
                                  aria-label={PRIORITY_LABEL[task.priority ?? 'media'] ?? 'Prioridad media'}
                                />
                                {isEditingTitle ? (
                                  <input
                                    type="text"
                                    value={titleDraft}
                                    autoFocus
                                    onChange={(e) => setTitleDraft(e.target.value)}
                                    onBlur={() => handleCommitTitle(task.id)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') handleCommitTitle(task.id);
                                      if (e.key === 'Escape') setEditingTitleId(null);
                                    }}
                                    className="min-w-0 flex-1 rounded border border-[#0073EA] bg-white px-1.5 py-0.5 text-xs font-semibold text-[#18181B] outline-none"
                                  />
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingTitleId(task.id);
                                      setTitleDraft(task.title);
                                    }}
                                    className={`min-w-0 flex-1 truncate text-left text-[13px] font-semibold text-[#18181B] cursor-text ${
                                      isDone ? 'line-through opacity-60' : ''
                                    }`}
                                    title="Clic para editar título"
                                  >
                                    {task.title}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => onEditTask(task.id)}
                                  title={task.notes ? `Nota: ${task.notes}` : 'Ver detalles / notas'}
                                  aria-label="Abrir detalles de la actividad"
                                  className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full cursor-pointer transition-colors hover:bg-[#E5E7EB] ${
                                    task.notes ? 'text-[#0073EA]' : 'text-[#A1A1AA]'
                                  }`}
                                >
                                  <MessageSquare className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>

                            {/* Canal (Solid color cell) */}
                            <td className="h-10 p-0 pl-[2px]">
                              <select
                                value={primaryChannelId}
                                onChange={(e) => handleChannelChange(task, e.target.value)}
                                aria-label={`Canal de ${task.title}`}
                                className="h-10 w-full cursor-pointer px-1 text-center text-xs font-bold outline-none transition-opacity hover:opacity-90"
                                style={{
                                  backgroundColor: primaryPlatform
                                    ? primaryPlatform.solidBg
                                    : '#9CA3AF',
                                  color: primaryPlatform ? primaryPlatform.solidText : '#FFFFFF',
                                }}
                              >
                                <option value="" className="bg-white text-[#18181B]">
                                  Sin canal
                                </option>
                                {PLATFORMS.map((p) => (
                                  <option
                                    key={p.id}
                                    value={p.id}
                                    className="bg-white text-[#18181B]"
                                  >
                                    {p.label}
                                  </option>
                                ))}
                              </select>
                            </td>

                            {/* Categoría (Solid color cell) */}
                            <td className="h-10 p-0 pl-[2px]">
                              <select
                                value={task.type}
                                onChange={(e) => onUpdateTask(task.id, { type: e.target.value })}
                                aria-label={`Categoría de ${task.title}`}
                                className="h-10 w-full cursor-pointer px-1 text-center text-xs font-bold outline-none transition-opacity hover:opacity-90"
                                style={{
                                  backgroundColor: ct.solidBg,
                                  color: ct.solidText,
                                }}
                              >
                                {CONTENT_TYPES.map((c) => (
                                  <option
                                    key={c.id}
                                    value={c.id}
                                    className="bg-white text-[#18181B]"
                                  >
                                    {c.label}
                                  </option>
                                ))}
                              </select>
                            </td>

                            {/* Diseño (Solid status cell) */}
                            <td className="h-10 p-0 pl-[2px]">
                              <select
                                value={designSt}
                                onChange={(e) =>
                                  onUpdateTask(task.id, {
                                    designStatus: e.target.value as SubTaskStatus,
                                  })
                                }
                                aria-label={`Estado de diseño de ${task.title}`}
                                className="h-10 w-full cursor-pointer px-1 text-center text-xs font-bold outline-none transition-opacity hover:opacity-90"
                                style={{
                                  backgroundColor: designMeta.bg,
                                  color: designMeta.text,
                                }}
                              >
                                {SUB_STATUS_OPTIONS.map((opt) => (
                                  <option
                                    key={opt.id}
                                    value={opt.id}
                                    className="bg-white text-[#18181B]"
                                  >
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            </td>

                            {/* Copywriting (Solid status cell) */}
                            <td className="h-10 p-0 pl-[2px]">
                              <select
                                value={copySt}
                                onChange={(e) =>
                                  onUpdateTask(task.id, {
                                    copyStatus: e.target.value as SubTaskStatus,
                                  })
                                }
                                aria-label={`Estado de copy de ${task.title}`}
                                className="h-10 w-full cursor-pointer px-1 text-center text-xs font-bold outline-none transition-opacity hover:opacity-90"
                                style={{
                                  backgroundColor: copyMeta.bg,
                                  color: copyMeta.text,
                                }}
                              >
                                {SUB_STATUS_OPTIONS.map((opt) => (
                                  <option
                                    key={opt.id}
                                    value={opt.id}
                                    className="bg-white text-[#18181B]"
                                  >
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            </td>

                            {/* Estado / Publicación (Solid status cell) */}
                            <td className="h-10 p-0 pl-[2px]">
                              <select
                                value={pubSt}
                                onChange={(e) =>
                                  handlePubStatusChange(task.id, e.target.value as PublicationStatus)
                                }
                                aria-label={`Estado de publicación de ${task.title}`}
                                className="h-10 w-full cursor-pointer px-1 text-center text-xs font-bold outline-none transition-opacity hover:opacity-90"
                                style={{
                                  backgroundColor: pubMeta.bg,
                                  color: pubMeta.text,
                                }}
                              >
                                {PUB_STATUS_OPTIONS.map((opt) => (
                                  <option
                                    key={opt.id}
                                    value={opt.id}
                                    className="bg-white text-[#18181B]"
                                  >
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            </td>

                            {/* Fecha de publicación */}
                            <td className="h-10 bg-white px-2 shadow-[inset_0_0_0_1px_#E6E9EF]">
                              <div className="flex items-center justify-center gap-1">
                                {isDone ? (
                                  <CheckCircle2
                                    className="h-3.5 w-3.5 shrink-0 text-[#00C875]"
                                    aria-label="Publicado"
                                  />
                                ) : (
                                  <AlertCircle
                                    className={`h-3.5 w-3.5 shrink-0 ${
                                      overdue ? 'text-[#E2445C]' : 'text-[#FDAB3D]'
                                    }`}
                                    aria-label={overdue ? 'Atrasada' : 'Pendiente'}
                                  />
                                )}
                                <input
                                  type="date"
                                  value={formatDateInputValue(task.year, task.month, task.day)}
                                  onChange={(e) => handleDateChange(task.id, e.target.value)}
                                  aria-label={`Fecha de ${task.title}`}
                                  className="tabular-nums w-full bg-transparent text-[11px] font-bold text-[#18181B] outline-none cursor-pointer"
                                />
                              </div>
                            </td>

                            {/* Row Actions */}
                            <td className="h-10 bg-white px-1 shadow-[inset_0_0_0_1px_#E6E9EF]">
                              <div className="flex items-center justify-center gap-0.5">
                                <button
                                  type="button"
                                  onClick={() => onEditTask(task.id)}
                                  aria-label="Editar tarea"
                                  title="Editar"
                                  className="inline-flex h-6 w-6 items-center justify-center rounded text-[#71717A] cursor-pointer hover:bg-[#FFD6E8] hover:text-[#18181B]"
                                >
                                  <Pencil className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteTask(task.id)}
                                  aria-label="Eliminar tarea"
                                  title="Eliminar"
                                  className="inline-flex h-6 w-6 items-center justify-center rounded text-[#71717A] cursor-pointer hover:bg-[#FECDD3] hover:text-[#E2445C]"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}

                      {/* Inline "+ Agregar" Row */}
                      <tr className="bg-white">
                        <td
                          colSpan={8}
                          className="relative h-9 px-2 shadow-[inset_0_0_0_1px_#E6E9EF]"
                        >
                          <span
                            className="absolute top-0 bottom-0 left-0 w-[6px] opacity-45"
                            style={{ backgroundColor: group.color }}
                            aria-hidden="true"
                          />
                          <div className="flex items-center gap-2 pl-3">
                            <Plus className="h-3.5 w-3.5 shrink-0 text-[#71717A]" />
                            <input
                              type="text"
                              value={inlineDrafts[group.id] || ''}
                              onChange={(e) =>
                                setInlineDrafts((prev) => ({
                                  ...prev,
                                  [group.id]: e.target.value,
                                }))
                              }
                              onKeyDown={(e) => handleInlineKeyDown(e, group)}
                              placeholder={`Agregar actividad en "${group.label}" y presiona Enter...`}
                              className="min-w-0 flex-1 bg-transparent text-xs font-medium text-[#18181B] placeholder:text-[#9CA3AF] outline-none"
                            />
                            {(inlineDrafts[group.id] || '').trim() && (
                              <button
                                type="button"
                                onClick={() => handleInlineAdd(group)}
                                className="rounded bg-[#0073EA] px-2.5 py-0.5 text-[11px] font-bold text-white cursor-pointer"
                              >
                                Agregar
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
