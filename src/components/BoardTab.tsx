import { useRef, useState, type DragEvent } from 'react';
import { GripVertical, Mic, Pencil, Plus, Trash2 } from 'lucide-react';
import {
  CONTENT_TYPES,
  type PlannerTask,
  type TaskStatus,
  getContentType,
  getPlatform,
} from '../types/planner';

interface BoardTabProps {
  monthTasks: PlannerTask[];
  stickyNotes: string;
  onStickyChange: (value: string) => void;
  onDictateSticky: () => void;
  onMoveStatus: (taskId: string, status: TaskStatus) => void;
  onTogglePlatformDone: (taskId: string, platformId: string) => void;
  onOpenNewTask: (presetStatus?: TaskStatus) => void;
  onEditTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
}

const COLUMNS: { status: TaskStatus; label: string; headerBg: string; dotColor: string }[] = [
  { status: 'inicio', label: 'Inicio', headerBg: 'bg-[#FFF3B0]', dotColor: '#579BFC' },
  { status: 'comienzo', label: 'En proceso', headerBg: 'bg-[#FFD6E8]', dotColor: '#F59E0B' },
  { status: 'terminado', label: 'Terminado', headerBg: 'bg-[#D9F95F]', dotColor: '#00A85F' },
];

export default function BoardTab({
  monthTasks,
  stickyNotes,
  onStickyChange,
  onDictateSticky,
  onMoveStatus,
  onTogglePlatformDone,
  onOpenNewTask,
  onEditTask,
  onDeleteTask,
}: BoardTabProps) {
  const [filterType, setFilterType] = useState<string>('all');
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<TaskStatus | null>(null);
  const dragIdRef = useRef<string | null>(null);

  const safeTasks = Array.isArray(monthTasks) ? monthTasks.filter(Boolean) : [];

  const filteredTasks = [...safeTasks]
    .filter((t) => filterType === 'all' || t.type === filterType)
    .sort(
      (a, b) =>
        (Number(a.day) || 1) - (Number(b.day) || 1) ||
        String(a.startTime || '').localeCompare(String(b.startTime || '')) ||
        String(a.title || '').localeCompare(String(b.title || ''), 'es'),
    );

  const handleDragStart = (e: DragEvent<HTMLDivElement>, taskId: string) => {
    dragIdRef.current = taskId;
    setDraggedId(taskId);
    try {
      e.dataTransfer.setData('text/plain', taskId);
      e.dataTransfer.effectAllowed = 'move';
    } catch {
      // Fallback uses dragIdRef
    }
  };

  const handleDragEnd = () => {
    dragIdRef.current = null;
    setDraggedId(null);
    setDragOverCol(null);
  };

  const handleDragEnter = (e: DragEvent<HTMLDivElement>, status: TaskStatus) => {
    e.preventDefault();
    if (dragOverCol !== status) setDragOverCol(status);
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>, status: TaskStatus) => {
    e.preventDefault();
    try {
      e.dataTransfer.dropEffect = 'move';
    } catch {
      // Ignore
    }
    if (dragOverCol !== status) setDragOverCol(status);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>, status: TaskStatus) => {
    const next = e.relatedTarget as Node | null;
    if (next && e.currentTarget.contains(next)) return;
    setDragOverCol((curr) => (curr === status ? null : curr));
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>, status: TaskStatus) => {
    e.preventDefault();
    let droppedId = dragIdRef.current || draggedId;
    if (!droppedId) {
      try {
        droppedId = e.dataTransfer.getData('text/plain');
      } catch {
        droppedId = null;
      }
    }
    dragIdRef.current = null;
    setDragOverCol(null);
    setDraggedId(null);
    if (droppedId) onMoveStatus(droppedId, status);
  };

  const summaryItems = CONTENT_TYPES.map((ct) => ({
    ct,
    count: safeTasks.filter((t) => t.type === ct.id).length,
  })).filter((entry) => entry.count > 0);

  return (
    <div className="animate-panel-in">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFilterType('all')}
            className={`inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-[#18181B] px-3 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              filterType === 'all'
                ? 'bg-[#18181B] text-white'
                : 'bg-white text-[#18181B] hover:bg-[#FFF0F6]'
            }`}
          >
            Todos
          </button>
          {CONTENT_TYPES.map((ct) => (
            <button
              key={ct.id}
              type="button"
              onClick={() => setFilterType(ct.id)}
              className={`inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-[#18181B] px-3 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                filterType === ct.id
                  ? 'bg-[#18181B] text-white'
                  : 'bg-white text-[#18181B] hover:bg-[#FFF0F6]'
              }`}
            >
              <span
                className="h-2.5 w-2.5 rounded-full border border-[#18181B]/40"
                style={{ backgroundColor: ct.solidBg }}
                aria-hidden="true"
              />
              <span>{ct.label}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => onOpenNewTask('inicio')}
          className="btn-pop shadow-pop-sm inline-flex items-center gap-1.5 rounded-full border-[1.8px] border-[#18181B] bg-[#FF4791] px-4 py-2 text-sm font-bold text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Crear Tarea
        </button>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[1fr_260px]">
        <div className="overflow-x-auto pb-2">
          <div className="grid min-w-[660px] grid-cols-3 gap-3.5">
            {COLUMNS.map((col) => {
              const colTasks = filteredTasks.filter((t) => t.status === col.status);
              const isOver = dragOverCol === col.status;
              return (
                <div
                  key={col.status}
                  onDragEnter={(e) => handleDragEnter(e, col.status)}
                  onDragOver={(e) => handleDragOver(e, col.status)}
                  onDragLeave={(e) => handleDragLeave(e, col.status)}
                  onDrop={(e) => handleDrop(e, col.status)}
                  className={`shadow-pop-sm flex min-h-[300px] flex-col gap-3 rounded-[22px] border-2 border-[#18181B] p-3 transition-colors ${
                    isOver ? 'border-dashed bg-[#FFF3B0]' : 'bg-white'
                  }`}
                >
                  <div
                    className={`flex items-center justify-between gap-2 rounded-[14px] border-[1.5px] border-[#18181B] px-3 py-2 text-sm font-extrabold ${col.headerBg}`}
                  >
                    <span className="inline-flex min-w-0 items-center gap-2 truncate">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full border border-[#18181B]"
                        style={{ backgroundColor: col.dotColor }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{col.label}</span>
                    </span>
                    <span className="tabular-nums rounded-full border-[1.5px] border-[#18181B] bg-white px-2.5 py-0.5 text-xs font-extrabold shrink-0">
                      {colTasks.length}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col gap-3">
                    {colTasks.length === 0 ? (
                      <div className="rounded-[14px] border-[1.5px] border-dashed border-[#D4D4D8] px-3 py-6 text-center text-xs text-[#52525B]">
                        Sin tareas aquí.
                        <br />
                        Arrastra una tarjeta o crea una nueva.
                      </div>
                    ) : (
                      colTasks.map((task) => {
                        const ct = getContentType(task.type);
                        const taskPlatforms = Array.isArray(task.platforms) ? task.platforms : [];
                        const taskDonePlatforms = Array.isArray(task.platformsDone)
                          ? task.platformsDone
                          : [];
                        const timeLabel = task.startTime
                          ? `${task.startTime}${task.endTime ? ` - ${task.endTime}` : ''}`
                          : 'Sin horario';
                        const isDoneCol = task.status === 'terminado';
                        const isDragging = draggedId === task.id;

                        return (
                          <div
                            key={task.id}
                            draggable
                            onDragStart={(e) => handleDragStart(e, task.id)}
                            onDragEnd={handleDragEnd}
                            className={`shadow-pop-sm cursor-grab select-none rounded-2xl border-[1.8px] border-[#18181B] bg-white p-3 transition-transform duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 active:cursor-grabbing ${
                              isDragging ? 'rotate-1 opacity-50' : ''
                            }`}
                          >
                            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1.5">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-[#18181B] px-2.5 py-0.5 text-[11px] font-extrabold whitespace-nowrap ${ct.bgClass}`}
                              >
                                <GripVertical className="h-3 w-3 text-[#52525B]" aria-hidden="true" />
                                {ct.label}
                              </span>
                              <span className="tabular-nums rounded-lg border border-[#D4D4D8] bg-[#F4F4F5] px-2 py-0.5 text-[11px] font-bold text-[#18181B] whitespace-nowrap">
                                Día {Number(task.day) || 1} · {timeLabel}
                              </span>
                            </div>

                            <h3
                              className={`mb-1 text-[14px] leading-snug font-extrabold text-[#18181B] ${
                                isDoneCol ? 'line-through opacity-70' : ''
                              }`}
                            >
                              {task.title || 'Sin título'}
                            </h3>

                            {task.notes && (
                              <p className="mb-2 text-xs leading-relaxed text-[#52525B]">
                                {task.notes}
                              </p>
                            )}

                            {taskPlatforms.length > 0 && (
                              <div className="mb-2 flex flex-wrap gap-1.5">
                                {taskPlatforms.map((pid) => {
                                  const p = getPlatform(pid);
                                  if (!p) return null;
                                  const isDone = taskDonePlatforms.includes(pid);
                                  return (
                                    <button
                                      key={pid}
                                      type="button"
                                      draggable={false}
                                      onClick={() => onTogglePlatformDone(task.id, pid)}
                                      title={`Marcar publicado en ${p.label}`}
                                      className={`inline-flex items-center gap-1 rounded-full border-[1.3px] border-[#18181B] px-2 py-0.5 text-[11px] font-extrabold whitespace-nowrap cursor-pointer transition-colors ${
                                        isDone
                                          ? 'bg-[#D9F95F] line-through'
                                          : 'bg-[#FAFAFA] hover:bg-[#FFF0F6]'
                                      }`}
                                    >
                                      {p.short} {isDone ? '✓' : '○'}
                                    </button>
                                  );
                                })}
                              </div>
                            )}

                            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-[#D4D4D8] pt-2">
                              <div className="flex flex-wrap gap-1">
                                {(['inicio', 'comienzo', 'terminado'] as TaskStatus[]).map((st) => (
                                  <button
                                    key={st}
                                    type="button"
                                    draggable={false}
                                    onClick={() => onMoveStatus(task.id, st)}
                                    className={`rounded-[7px] border-[1.2px] border-[#18181B] px-1.5 py-0.5 text-[10.5px] font-extrabold whitespace-nowrap cursor-pointer transition-colors ${
                                      task.status === st
                                        ? 'bg-[#18181B] text-white'
                                        : 'bg-[#FAFAFA] text-[#18181B] hover:bg-[#FFF0F6]'
                                    }`}
                                  >
                                    {st === 'inicio'
                                      ? 'Inicio'
                                      : st === 'comienzo'
                                        ? 'Proceso'
                                        : 'Listo'}
                                  </button>
                                ))}
                              </div>
                              <div className="flex gap-1">
                                <button
                                  type="button"
                                  draggable={false}
                                  onClick={() => onEditTask(task.id)}
                                  aria-label="Editar tarea"
                                  title="Editar"
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-[7px] border-[1.2px] border-[#18181B] bg-white text-[#18181B] cursor-pointer hover:bg-[#FFD6E8]"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  draggable={false}
                                  onClick={() => onDeleteTask(task.id)}
                                  aria-label="Eliminar tarea"
                                  title="Eliminar"
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-[7px] border-[1.2px] border-[#18181B] bg-white text-[#18181B] cursor-pointer hover:bg-[#FECDD3]"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenNewTask(col.status)}
                    className="inline-flex w-full items-center justify-center gap-1 rounded-xl border-[1.4px] border-dashed border-[#A1A1AA] bg-[#FAFAFC] py-1.5 text-xs font-bold text-[#52525B] cursor-pointer hover:border-[#18181B] hover:bg-[#FFF0F6] hover:text-[#18181B]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Crear tarea
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <aside className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-1">
          <div className="shadow-pop relative rounded-[18px] border-2 border-[#18181B] bg-[#FFD6E8] px-4 pt-5 pb-4">
            <div className="sticky-paperclip" aria-hidden="true" />
            <h3 className="font-serif-editorial mb-2 text-xl font-extrabold text-[#18181B]">
              Save the Date
            </h3>
            <p className="mb-2 text-xs font-bold text-[#18181B]">
              Notas rápidas e ideas del mes:
            </p>
            <textarea
              value={stickyNotes}
              onChange={(e) => onStickyChange(e.target.value)}
              placeholder="Anota lanzamientos, entregas urgentes o ideas..."
              rows={5}
              className="w-full resize-y rounded-xl border-[1.5px] border-[#18181B] bg-white/80 p-2.5 text-[13px] leading-relaxed text-[#18181B] outline-none"
            />
            <div className="mt-2.5 flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-[#52525B]">Guardado automático</span>
              <button
                type="button"
                onClick={onDictateSticky}
                className="btn-pop shadow-pop-xs inline-flex items-center gap-1 rounded-full border-[1.6px] border-[#18181B] bg-[#D9F95F] px-3 py-1 text-xs font-bold text-[#18181B] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Mic className="h-3.5 w-3.5" />
                Dictar nota
              </button>
            </div>
          </div>

          <div className="shadow-pop-sm rounded-[20px] border-2 border-[#18181B] bg-white p-4">
            <h3 className="mb-2.5 text-sm font-extrabold text-[#18181B]">
              Resumen por Contenido
            </h3>
            {summaryItems.length === 0 ? (
              <p className="text-xs text-[#52525B]">Sin tareas este mes.</p>
            ) : (
              <div className="flex flex-col gap-1.5">
                {summaryItems.map(({ ct, count }) => (
                  <div
                    key={ct.id}
                    className={`flex items-center justify-between rounded-[10px] border-[1.2px] border-[#18181B] px-2.5 py-1.5 text-xs font-bold ${ct.bgClass}`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="h-2 w-2 rounded-full border border-[#18181B]/40"
                        style={{ backgroundColor: ct.solidBg }}
                        aria-hidden="true"
                      />
                      {ct.label}
                    </span>
                    <span className="tabular-nums font-extrabold">{count}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
