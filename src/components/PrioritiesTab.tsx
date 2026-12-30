import { useMemo, useState, type DragEvent } from 'react';
import { AlertCircle, Check, Pencil, Plus } from 'lucide-react';
import {
  type CollabRecord,
  MONTHS,
  type PlannerTask,
  type PriorityLevel,
  type ProjectLeadRecord,
  type TaskStatus,
  formatCurrency,
  getContentType,
  isTaskOverdue,
} from '../types/planner';

interface PrioritiesTabProps {
  allTasks: PlannerTask[];
  projects: ProjectLeadRecord[];
  collaborations: CollabRecord[];
  onUpdateTask: (taskId: string, patch: Partial<PlannerTask>) => void;
  onMoveStatus: (taskId: string, status: TaskStatus) => void;
  onEditTask: (taskId: string) => void;
  onOpenNewTask: () => void;
  onGoToSection: (section: 'projects' | 'collaborations') => void;
}

const PRIORITY_COLUMNS: {
  level: PriorityLevel;
  label: string;
  headerBg: string;
  color: string;
}[] = [
  { level: 'alta', label: 'Alta / Urgente', headerBg: 'bg-[#FEE2E2]', color: '#E2445C' },
  { level: 'media', label: 'Media / Próximas', headerBg: 'bg-[#FFF3B0]', color: '#FDAB3D' },
  { level: 'baja', label: 'Baja / Después', headerBg: 'bg-[#ECFF9E]', color: '#00C875' },
];

function getDerivedPriority(task: PlannerTask): PriorityLevel {
  if (task.priority) return task.priority;
  if (isTaskOverdue(task)) return 'alta';
  const today = new Date();
  const todayMs = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const taskMs = new Date(task.year, task.month, task.day).getTime();
  const diffDays = (taskMs - todayMs) / (1000 * 60 * 60 * 24);
  if (diffDays <= 1 && task.status !== 'terminado') return 'alta';
  if (diffDays <= 5) return 'media';
  return 'baja';
}

export default function PrioritiesTab({
  allTasks,
  projects,
  collaborations,
  onUpdateTask,
  onMoveStatus,
  onEditTask,
  onOpenNewTask,
  onGoToSection,
}: PrioritiesTabProps) {
  const [onlyPending, setOnlyPending] = useState(true);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverLevel, setDragOverLevel] = useState<PriorityLevel | null>(null);

  const visibleTasks = useMemo(
    () =>
      allTasks
        .filter((t) => (!onlyPending ? true : t.status !== 'terminado'))
        .sort(
          (a, b) =>
            a.year - b.year ||
            a.month - b.month ||
            a.day - b.day ||
            (a.startTime || '').localeCompare(b.startTime || ''),
        ),
    [allTasks, onlyPending],
  );

  const highProjects = projects.filter((p) => p.priority === 'alta');
  const activeCollabs = collaborations.filter(
    (c) => c.status === 'confirmada' || c.status === 'en_produccion',
  );

  const handleDragStart = (e: DragEvent<HTMLElement>, id: string) => {
    setDraggedId(id);
    e.dataTransfer.setData('text/plain', id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDrop = (e: DragEvent<HTMLElement>, level: PriorityLevel) => {
    e.preventDefault();
    const id = draggedId || e.dataTransfer.getData('text/plain');
    setDragOverLevel(null);
    setDraggedId(null);
    if (id) onUpdateTask(id, { priority: level });
  };

  return (
    <div className="animate-panel-in">
      {/* Header */}
      <div className="shadow-pop-sm mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[20px] border-2 border-[#18181B] bg-[#FEE2E2] px-5 py-4">
        <div>
          <h2 className="font-serif-editorial text-2xl font-extrabold text-[#18181B]">
            Panel de{' '}
            <span className="inline-block rounded-[10px] bg-white px-2.5">Prioridades</span>
          </h2>
          <p className="mt-1 text-sm font-medium text-[#18181B]/80">
            Visualiza qué es urgente primero. Arrastra tareas horizontalmente entre{' '}
            <strong>Alta</strong>, <strong>Media</strong> y <strong>Baja</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full border-[1.6px] border-[#18181B] bg-white p-0.5">
            <button
              type="button"
              onClick={() => setOnlyPending(true)}
              className={`rounded-full px-3 py-1 text-xs font-extrabold whitespace-nowrap cursor-pointer ${
                onlyPending ? 'bg-[#18181B] text-white' : 'text-[#18181B]'
              }`}
            >
              Solo pendientes
            </button>
            <button
              type="button"
              onClick={() => setOnlyPending(false)}
              className={`rounded-full px-3 py-1 text-xs font-extrabold whitespace-nowrap cursor-pointer ${
                !onlyPending ? 'bg-[#18181B] text-white' : 'text-[#18181B]'
              }`}
            >
              Todas
            </button>
          </div>
          <button
            type="button"
            onClick={onOpenNewTask}
            className="btn-pop shadow-pop-xs inline-flex items-center gap-1 rounded-full border-[1.8px] border-[#18181B] bg-[#FF4791] px-4 py-1.5 text-xs font-bold text-white whitespace-nowrap cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Nueva tarea
          </button>
        </div>
      </div>

      {/* Always-Horizontal 3-Column Priority Board */}
      <div className="overflow-x-auto pb-2">
        <div className="grid min-w-[700px] grid-cols-3 items-stretch gap-3.5">
          {PRIORITY_COLUMNS.map((col) => {
            const colTasks = visibleTasks.filter((t) => getDerivedPriority(t) === col.level);
            const isOver = dragOverLevel === col.level;

            return (
              <section
                key={col.level}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragOverLevel !== col.level) setDragOverLevel(col.level);
                }}
                onDragLeave={() =>
                  setDragOverLevel((curr) => (curr === col.level ? null : curr))
                }
                onDrop={(e) => handleDrop(e, col.level)}
                className={`shadow-pop-sm flex min-h-[300px] flex-col rounded-[22px] border-2 border-[#18181B] p-3 transition-colors ${
                  isOver ? 'border-dashed bg-[#FFF3B0]/70' : 'bg-white'
                }`}
              >
                <div
                  className={`mb-3 flex items-center justify-between gap-2 rounded-[14px] border-[1.5px] border-[#18181B] px-3 py-2 text-xs font-extrabold text-[#18181B] sm:text-sm ${col.headerBg}`}
                >
                  <span className="truncate">{col.label}</span>
                  <span
                    className="tabular-nums shrink-0 rounded-full px-2 py-0.5 text-[11px] font-extrabold text-white"
                    style={{ backgroundColor: col.color }}
                  >
                    {colTasks.length}
                  </span>
                </div>

                <div className="flex flex-1 flex-col gap-2.5">
                  {colTasks.length === 0 ? (
                    <div className="flex flex-1 items-center justify-center rounded-[14px] border-[1.5px] border-dashed border-[#D4D4D8] px-3 py-6 text-center text-xs text-[#71717A]">
                      Sin tareas en prioridad {col.level}.
                    </div>
                  ) : (
                    colTasks.map((task) => {
                      const ct = getContentType(task.type);
                      const overdue = isTaskOverdue(task);
                      const isDone = task.status === 'terminado';
                      const isDragging = draggedId === task.id;

                      return (
                        <article
                          key={task.id}
                          draggable
                          onDragStart={(e) => handleDragStart(e, task.id)}
                          onDragEnd={() => {
                            setDraggedId(null);
                            setDragOverLevel(null);
                          }}
                          className={`shadow-pop-xs cursor-grab rounded-2xl border-[1.8px] border-[#18181B] bg-white p-3 transition-transform duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 active:cursor-grabbing ${
                            isDragging ? 'rotate-1 opacity-55' : ''
                          }`}
                        >
                          <div className="mb-1.5 flex items-start gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                onMoveStatus(task.id, isDone ? 'inicio' : 'terminado')
                              }
                              aria-label={isDone ? 'Marcar pendiente' : 'Marcar terminada'}
                              className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-[1.6px] border-[#18181B] cursor-pointer ${
                                isDone ? 'bg-[#00C875] text-white' : 'bg-white hover:bg-[#D9F95F]'
                              }`}
                            >
                              {isDone && <Check className="h-3 w-3" />}
                            </button>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`text-sm leading-snug font-extrabold text-[#18181B] ${
                                    isDone ? 'line-through opacity-60' : ''
                                  }`}
                                >
                                  {task.title}
                                </span>
                                {overdue && (
                                  <span className="inline-flex items-center gap-0.5 rounded bg-[#E2445C] px-1.5 py-0.5 text-[10px] font-bold text-white">
                                    <AlertCircle className="h-2.5 w-2.5" />
                                    Atrasada
                                  </span>
                                )}
                              </div>
                              <div className="tabular-nums mt-0.5 text-[11px] font-semibold text-[#52525B]">
                                {ct.emoji} {ct.label} · {task.day} {MONTHS[task.month].slice(0, 3)}
                                {task.startTime ? ` ${task.startTime}` : ''}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 border-t border-dashed border-[#D4D4D8] pt-2">
                            <select
                              value={getDerivedPriority(task)}
                              onChange={(e) =>
                                onUpdateTask(task.id, {
                                  priority: e.target.value as PriorityLevel,
                                })
                              }
                              aria-label={`Cambiar prioridad de ${task.title}`}
                              className="rounded-lg border-[1.3px] border-[#18181B] bg-[#FAFAFA] px-2 py-0.5 text-[11px] font-bold text-[#18181B] outline-none cursor-pointer"
                            >
                              <option value="alta">Alta</option>
                              <option value="media">Media</option>
                              <option value="baja">Baja</option>
                            </select>

                            <button
                              type="button"
                              onClick={() => onEditTask(task.id)}
                              aria-label="Editar tarea"
                              className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[#18181B] bg-white cursor-pointer hover:bg-[#FFD6E8]"
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </div>

      {/* Highlights from Projects & Collabs */}
      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="shadow-pop-sm rounded-[20px] border-2 border-[#18181B] bg-[#F4ECFF] p-4">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <h3 className="font-serif-editorial text-lg font-extrabold text-[#18181B]">
              Proyectos de prioridad alta
            </h3>
            <button
              type="button"
              onClick={() => onGoToSection('projects')}
              className="text-xs font-extrabold text-[#18181B] underline cursor-pointer"
            >
              Ver todos
            </button>
          </div>
          {highProjects.length === 0 ? (
            <p className="text-xs text-[#52525B]">
              No hay proyectos marcados con prioridad alta.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {highProjects.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-2 rounded-xl border-[1.5px] border-[#18181B] bg-white px-3 py-2 text-xs font-bold"
                >
                  <span className="truncate text-[#18181B]">{p.title}</span>
                  <span className="tabular-nums shrink-0 text-[#E2445C]">
                    {p.estimatedValue > 0 ? formatCurrency(p.estimatedValue) : 'Seguimiento'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="shadow-pop-sm rounded-[20px] border-2 border-[#18181B] bg-[#FFF0F6] p-4">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <h3 className="font-serif-editorial text-lg font-extrabold text-[#18181B]">
              Colaboraciones activas
            </h3>
            <button
              type="button"
              onClick={() => onGoToSection('collaborations')}
              className="text-xs font-extrabold text-[#18181B] underline cursor-pointer"
            >
              Ver todas
            </button>
          </div>
          {activeCollabs.length === 0 ? (
            <p className="text-xs text-[#52525B]">No hay colaboraciones confirmadas o activas.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {activeCollabs.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-2 rounded-xl border-[1.5px] border-[#18181B] bg-white px-3 py-2 text-xs font-bold"
                >
                  <span className="truncate text-[#18181B]">
                    {c.brand} · {c.deliverables || 'Entregable pendiente'}
                  </span>
                  <span className="tabular-nums shrink-0 text-[#52525B]">
                    {c.dueDate || 'Sin fecha'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
