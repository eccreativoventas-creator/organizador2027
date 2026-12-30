import { useState, type FormEvent } from 'react';
import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import {
  MONTHS,
  PLATFORMS,
  type PlannerTask,
  type PreChecklistItem,
  getContentType,
  getPlatform,
} from '../types/planner';

interface PlatformsTabProps {
  year: number;
  month: number;
  monthTasks: PlannerTask[];
  preChecklists: PreChecklistItem[];
  onOpenNewTask: () => void;
  onToggleTaskPlatformDone: (taskId: string, platformId: string) => void;
  onToggleTaskPlatformTarget: (taskId: string, platformId: string) => void;
  onAddPreCheck: (text: string, platform: string) => void;
  onTogglePreCheck: (id: string) => void;
  onDeletePreCheck: (id: string) => void;
  onResetPreChecks: () => void;
}

export default function PlatformsTab({
  year,
  month,
  monthTasks,
  preChecklists,
  onOpenNewTask,
  onToggleTaskPlatformDone,
  onToggleTaskPlatformTarget,
  onAddPreCheck,
  onTogglePreCheck,
  onDeletePreCheck,
  onResetPreChecks,
}: PlatformsTabProps) {
  const [platformFilter, setPlatformFilter] = useState<string>('all');
  const [newCheckText, setNewCheckText] = useState('');
  const [newCheckPlatform, setNewCheckPlatform] = useState('instagram');

  const filteredTasks = monthTasks.filter(
    (t) => platformFilter === 'all' || t.platforms.includes(platformFilter),
  );

  const handleAddPreCheck = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newCheckText.trim();
    if (!trimmed) return;
    onAddPreCheck(trimmed, newCheckPlatform);
    setNewCheckText('');
  };

  return (
    <div className="animate-panel-in">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif-editorial text-2xl font-extrabold text-[#18181B]">
            Checklist de{' '}
            <span className="inline-block rounded-[10px] bg-[#D9F95F] px-2.5">Plataformas</span> 📱
          </h2>
          <p className="mt-1 text-sm text-[#52525B]">
            Controla en qué redes sociales ya publicaste tu contenido de{' '}
            <strong className="text-[#18181B]">
              {MONTHS[month]} {year}
            </strong>{' '}
            y repasa tu checklist pre-publicación.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenNewTask}
          className="btn-pop shadow-pop-sm inline-flex items-center gap-1.5 rounded-full border-[1.8px] border-[#18181B] bg-[#FF4791] px-4 py-2 text-sm font-bold text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Nueva tarea con plataformas
        </button>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        {PLATFORMS.map((p) => {
          const assigned = monthTasks.filter((t) => t.platforms.includes(p.id));
          const done = assigned.filter((t) => t.platformsDone.includes(p.id));
          const pct = assigned.length ? Math.round((done.length / assigned.length) * 100) : 0;
          return (
            <div
              key={p.id}
              className={`shadow-pop-sm rounded-[18px] border-2 border-[#18181B] p-3.5 ${p.bgClass}`}
            >
              <div className="flex items-center justify-between gap-1 text-sm font-extrabold text-[#18181B]">
                <span className="truncate">
                  {p.emoji} {p.label}
                </span>
                <span className="tabular-nums shrink-0">
                  {done.length}/{assigned.length}
                </span>
              </div>
              <div className="my-2 h-2.5 w-full overflow-hidden rounded-full border-[1.8px] border-[#18181B] bg-white">
                <div
                  className="h-full bg-[linear-gradient(90deg,#FF4791,#D9F95F)] transition-[width] duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="tabular-nums text-[11px] font-bold text-[#52525B]">
                {pct}% publicado
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1.25fr_1fr]">
        <div className="shadow-pop-sm rounded-[22px] border-2 border-[#18181B] bg-[#FFF0F6] p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-serif-editorial text-xl font-extrabold text-[#18181B]">
              Publicaciones por Contenido
            </h3>
            <select
              value={platformFilter}
              onChange={(e) => setPlatformFilter(e.target.value)}
              aria-label="Filtrar por plataforma"
              className="rounded-xl border-[1.8px] border-[#18181B] bg-white px-3 py-1.5 text-xs font-bold text-[#18181B] outline-none"
            >
              <option value="all">Todas las plataformas</option>
              {PLATFORMS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.emoji} {p.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-3">
            {filteredTasks.length === 0 ? (
              <div className="rounded-[14px] border-[1.5px] border-dashed border-[#A1A1AA] bg-white/70 px-3 py-6 text-center text-xs text-[#52525B]">
                No hay tareas en {MONTHS[month]} para esta plataforma. Crea o edita una tarea para
                asignarle plataformas.
              </div>
            ) : (
              filteredTasks.map((t) => {
                const ct = getContentType(t.type);
                return (
                  <div
                    key={t.id}
                    className="shadow-pop-xs rounded-[18px] border-[1.8px] border-[#18181B] bg-white p-3.5"
                  >
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <div className="text-sm font-extrabold text-[#18181B]">
                        {ct.emoji} {t.title}
                      </div>
                      <span className="tabular-nums rounded-lg border border-[#D4D4D8] bg-[#F4F4F5] px-2 py-0.5 text-[11px] font-bold text-[#18181B] whitespace-nowrap">
                        Día {t.day} · {t.startTime || '--:--'}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {PLATFORMS.map((p) => {
                        const isAssigned = t.platforms.includes(p.id);
                        const isDone = t.platformsDone.includes(p.id);
                        if (!isAssigned) {
                          return (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => onToggleTaskPlatformTarget(t.id, p.id)}
                              title={`Agregar ${p.label} a esta tarea`}
                              className="inline-flex items-center gap-1 rounded-full border-[1.3px] border-[#18181B] bg-[#FAFAFA] px-2.5 py-1 text-[11px] font-bold text-[#52525B] opacity-70 hover:opacity-100 hover:bg-[#FFF0F6] cursor-pointer whitespace-nowrap"
                            >
                              + {p.emoji} {p.short}
                            </button>
                          );
                        }
                        return (
                          <label
                            key={p.id}
                            className={`inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-[#18181B] px-2.5 py-1 text-xs font-bold text-[#18181B] cursor-pointer whitespace-nowrap transition-colors ${
                              isDone ? 'bg-[#D9F95F]' : p.bgClass
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isDone}
                              onChange={() => onToggleTaskPlatformDone(t.id, p.id)}
                              className="h-3.5 w-3.5 accent-[#FF4791] cursor-pointer"
                            />
                            <span className={isDone ? 'line-through' : ''}>
                              {p.emoji} {p.label}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="shadow-pop-sm rounded-[22px] border-2 border-[#18181B] bg-[#E7F7FE] p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-serif-editorial text-xl font-extrabold text-[#18181B]">
              ✅ Checklist Pre-Publicación
            </h3>
            <button
              type="button"
              onClick={onResetPreChecks}
              className="btn-pop shadow-pop-xs inline-flex items-center gap-1 rounded-full border-[1.6px] border-[#18181B] bg-[#D9F95F] px-3 py-1 text-xs font-bold text-[#18181B] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              Reiniciar
            </button>
          </div>

          <form onSubmit={handleAddPreCheck} className="mb-3 flex flex-wrap gap-2">
            <input
              type="text"
              value={newCheckText}
              onChange={(e) => setNewCheckText(e.target.value)}
              placeholder="Ej. Revisar audio en tendencia..."
              required
              className="min-w-[160px] flex-1 rounded-xl border-[1.8px] border-[#18181B] bg-white px-3 py-2 text-xs font-medium text-[#18181B] outline-none"
            />
            <select
              value={newCheckPlatform}
              onChange={(e) => setNewCheckPlatform(e.target.value)}
              aria-label="Plataforma del checklist"
              className="rounded-xl border-[1.8px] border-[#18181B] bg-white px-2.5 py-2 text-xs font-bold text-[#18181B] outline-none"
            >
              {PLATFORMS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.emoji} {p.label}
                </option>
              ))}
              <option value="general">General</option>
            </select>
            <button
              type="submit"
              className="btn-pop shadow-pop-xs inline-flex items-center gap-1 rounded-full border-[1.6px] border-[#18181B] bg-[#FF4791] px-3 py-2 text-xs font-bold text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Agregar
            </button>
          </form>

          <div className="flex flex-col gap-2">
            {preChecklists.length === 0 ? (
              <div className="rounded-[14px] border-[1.5px] border-dashed border-[#A1A1AA] bg-white/70 px-3 py-6 text-center text-xs text-[#52525B]">
                Agrega pasos de revisión antes de publicar tus contenidos.
              </div>
            ) : (
              preChecklists.map((item) => {
                const p = getPlatform(item.platform);
                const tagLabel = p ? p.short : 'General';
                const tagBg = p ? p.bgClass : 'bg-[#F4F4F5]';
                return (
                  <div
                    key={item.id}
                    className={`shadow-pop-xs flex items-center justify-between gap-2.5 rounded-[14px] border-[1.8px] border-[#18181B] px-3 py-2.5 transition-colors ${
                      item.done ? 'bg-[#F4FCE3]' : 'bg-white'
                    }`}
                  >
                    <label className="flex flex-1 cursor-pointer items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={item.done}
                        onChange={() => onTogglePreCheck(item.id)}
                        className="h-5 w-5 shrink-0 accent-[#FF4791] cursor-pointer"
                      />
                      <span
                        className={`text-[13px] font-bold leading-snug text-[#18181B] ${
                          item.done ? 'line-through opacity-65' : ''
                        }`}
                      >
                        {item.text}
                      </span>
                    </label>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <span
                        className={`inline-flex items-center rounded-full border-[1.5px] border-[#18181B] px-2 py-0.5 text-[11px] font-extrabold whitespace-nowrap ${tagBg}`}
                      >
                        {tagLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeletePreCheck(item.id)}
                        aria-label="Eliminar ítem"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-[7px] border-[1.2px] border-[#18181B] bg-white cursor-pointer hover:bg-[#FECDD3]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
