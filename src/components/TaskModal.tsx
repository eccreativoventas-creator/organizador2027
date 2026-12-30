import { useEffect, useState, type FormEvent } from 'react';
import { Mic, Save, X } from 'lucide-react';
import {
  CONTENT_TYPES,
  MONTHS,
  PLATFORMS,
  type PlannerTask,
  type PriorityLevel,
  type TaskStatus,
  uid,
} from '../types/planner';

interface TaskModalProps {
  isOpen: boolean;
  editingTask: PlannerTask | null;
  selectedYear: number;
  selectedMonth: number;
  presetDay: number;
  presetStartTime?: string;
  presetStatus?: TaskStatus;
  onClose: () => void;
  onSave: (task: PlannerTask, isEdit: boolean) => void;
  onDictateIntoField: (onUpdate: (text: string) => void) => void;
}

export default function TaskModal({
  isOpen,
  editingTask,
  selectedYear,
  selectedMonth,
  presetDay,
  presetStartTime,
  presetStatus,
  onClose,
  onSave,
  onDictateIntoField,
}: TaskModalProps) {
  const [title, setTitle] = useState('');
  const [type, setType] = useState('fotografia');
  const [status, setStatus] = useState<TaskStatus>('inicio');
  const [month, setMonth] = useState(selectedMonth);
  const [day, setDay] = useState(presetDay);
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('11:00');
  const [platforms, setPlatforms] = useState<string[]>([]);
  const [priority, setPriority] = useState<PriorityLevel>('media');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (editingTask) {
      setTitle(editingTask.title);
      setType(editingTask.type);
      setStatus(editingTask.status);
      setMonth(editingTask.month);
      setDay(editingTask.day);
      setStartTime(editingTask.startTime || '10:00');
      setEndTime(editingTask.endTime || '11:00');
      setPlatforms([...editingTask.platforms]);
      setPriority(editingTask.priority ?? 'media');
      setNotes(editingTask.notes || '');
    } else {
      setTitle('');
      setType('fotografia');
      setStatus(presetStatus ?? 'inicio');
      setMonth(selectedMonth);
      setDay(presetDay);
      if (presetStartTime) {
        setStartTime(presetStartTime);
        const startH = parseInt(presetStartTime.split(':')[0], 10);
        const endH = String(Math.min(23, startH + 1)).padStart(2, '0');
        setEndTime(`${endH}:00`);
      } else {
        setStartTime('10:00');
        setEndTime('11:00');
      }
      setPlatforms([]);
      setPriority('media');
      setNotes('');
    }
  }, [isOpen, editingTask, selectedMonth, presetDay, presetStartTime, presetStatus]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const togglePlatform = (pid: string) => {
    setPlatforms((prev) =>
      prev.includes(pid) ? prev.filter((item) => item !== pid) : [...prev, pid],
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;

    const derivedSub = status === 'terminado' ? 'listo' : status === 'comienzo' ? 'en_proceso' : 'pendiente';
    const derivedPub = status === 'terminado' ? 'publicado' : status === 'comienzo' ? 'programado' : 'pendiente';

    const payload: PlannerTask = {
      id: editingTask ? editingTask.id : uid(),
      title: trimmedTitle,
      type,
      status,
      year: editingTask ? editingTask.year : selectedYear,
      month,
      day: Math.max(1, Math.min(31, Number(day) || 1)),
      startTime,
      endTime,
      platforms,
      platformsDone: editingTask
        ? editingTask.platformsDone.filter((p) => platforms.includes(p))
        : [],
      priority,
      designStatus: editingTask?.designStatus ?? derivedSub,
      copyStatus: editingTask?.copyStatus ?? derivedSub,
      publicationStatus: editingTask?.publicationStatus ?? derivedPub,
      notes: notes.trim(),
    };

    onSave(payload, Boolean(editingTask));
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-heading"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-[#18181B]/55 p-4 backdrop-blur-[3px]"
    >
      <div className="shadow-pop-modal animate-panel-in max-h-[92vh] w-full max-w-[560px] overflow-y-auto rounded-[24px] border-[2.5px] border-[#18181B] bg-white p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2
            id="task-modal-heading"
            className="font-serif-editorial text-2xl font-extrabold text-[#18181B]"
          >
            {editingTask ? 'Editar tarea' : 'Nueva tarea de contenido'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="btn-pop shadow-pop-xs inline-flex h-8 w-8 items-center justify-center rounded-full border-[1.8px] border-[#18181B] bg-white text-[#18181B] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div>
            <label
              htmlFor="modal-task-title"
              className="mb-1 block text-xs font-extrabold text-[#18181B]"
            >
              Título de la tarea
            </label>
            <div className="flex gap-2">
              <input
                id="modal-task-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej. Editar carrusel de lanzamiento"
                required
                className="min-w-0 flex-1 rounded-xl border-[1.8px] border-[#18181B] bg-[#FAFAFA] px-3 py-2 text-sm text-[#18181B] outline-none focus:bg-white"
              />
              <button
                type="button"
                onClick={() => onDictateIntoField((text) => setTitle(text))}
                aria-label="Dictar título"
                title="Dictar título"
                className="btn-pop shadow-pop-xs inline-flex h-10 w-11 shrink-0 items-center justify-center rounded-full border-[1.8px] border-[#18181B] bg-[#FFD6E8] text-[#18181B] cursor-pointer"
              >
                <Mic className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="modal-task-type"
                className="mb-1 block text-xs font-extrabold text-[#18181B]"
              >
                Tipo de contenido
              </label>
              <select
                id="modal-task-type"
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full rounded-xl border-[1.8px] border-[#18181B] bg-[#FAFAFA] px-2.5 py-2 text-sm font-medium text-[#18181B] outline-none focus:bg-white"
              >
                {CONTENT_TYPES.map((ct) => (
                  <option key={ct.id} value={ct.id}>
                    {ct.emoji} {ct.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="modal-task-status"
                className="mb-1 block text-xs font-extrabold text-[#18181B]"
              >
                Estado
              </label>
              <select
                id="modal-task-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="w-full rounded-xl border-[1.8px] border-[#18181B] bg-[#FAFAFA] px-2.5 py-2 text-sm font-medium text-[#18181B] outline-none focus:bg-white"
              >
                <option value="inicio">Inicio (Por hacer)</option>
                <option value="comienzo">En proceso</option>
                <option value="terminado">Terminado</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="modal-task-month"
                className="mb-1 block text-xs font-extrabold text-[#18181B]"
              >
                Mes
              </label>
              <select
                id="modal-task-month"
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
                className="w-full rounded-xl border-[1.8px] border-[#18181B] bg-[#FAFAFA] px-2.5 py-2 text-sm font-medium text-[#18181B] outline-none focus:bg-white"
              >
                {MONTHS.map((m, i) => (
                  <option key={m} value={i}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="modal-task-day"
                className="mb-1 block text-xs font-extrabold text-[#18181B]"
              >
                Día del mes
              </label>
              <input
                id="modal-task-day"
                type="number"
                min={1}
                max={31}
                value={day}
                onChange={(e) => setDay(Number(e.target.value))}
                className="tabular-nums w-full rounded-xl border-[1.8px] border-[#18181B] bg-[#FAFAFA] px-3 py-2 text-sm text-[#18181B] outline-none focus:bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="modal-task-start"
                className="mb-1 block text-xs font-extrabold text-[#18181B]"
              >
                Hora de inicio
              </label>
              <input
                id="modal-task-start"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="tabular-nums w-full rounded-xl border-[1.8px] border-[#18181B] bg-[#FAFAFA] px-3 py-2 text-sm text-[#18181B] outline-none focus:bg-white"
              />
            </div>
            <div>
              <label
                htmlFor="modal-task-end"
                className="mb-1 block text-xs font-extrabold text-[#18181B]"
              >
                Hora de fin
              </label>
              <input
                id="modal-task-end"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="tabular-nums w-full rounded-xl border-[1.8px] border-[#18181B] bg-[#FAFAFA] px-3 py-2 text-sm text-[#18181B] outline-none focus:bg-white"
              />
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-extrabold text-[#18181B]">
              Plataformas donde se publicará (para tu checklist)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {PLATFORMS.map((p) => {
                const checked = platforms.includes(p.id);
                return (
                  <label
                    key={p.id}
                    className={`inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-[#18181B] px-2.5 py-1 text-xs font-bold text-[#18181B] cursor-pointer whitespace-nowrap ${p.bgClass}`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => togglePlatform(p.id)}
                      className="h-3.5 w-3.5 accent-[#FF4791] cursor-pointer"
                    />
                    {p.emoji} {p.label}
                  </label>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_140px]">
            <div>
              <label
                htmlFor="modal-task-notes"
                className="mb-1 block text-xs font-extrabold text-[#18181B]"
              >
                Notas / Detalles / Enlace rápido
              </label>
              <div className="flex items-start gap-2">
                <textarea
                  id="modal-task-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Detalles, cliente, props necesarios..."
                  className="min-w-0 flex-1 rounded-xl border-[1.8px] border-[#18181B] bg-[#FAFAFA] px-3 py-2 text-sm text-[#18181B] outline-none focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => onDictateIntoField((text) => setNotes(text))}
                  aria-label="Dictar notas"
                  title="Dictar notas"
                  className="btn-pop shadow-pop-xs inline-flex h-10 w-11 shrink-0 items-center justify-center rounded-full border-[1.8px] border-[#18181B] bg-[#FFD6E8] text-[#18181B] cursor-pointer"
                >
                  <Mic className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div>
              <label
                htmlFor="modal-task-priority"
                className="mb-1 block text-xs font-extrabold text-[#18181B]"
              >
                Prioridad
              </label>
              <select
                id="modal-task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                className="w-full rounded-xl border-[1.8px] border-[#18181B] bg-[#FAFAFA] px-2.5 py-2 text-sm font-bold text-[#18181B] outline-none focus:bg-white"
              >
                <option value="alta">Alta</option>
                <option value="media">Media</option>
                <option value="baja">Baja</option>
              </select>
            </div>
          </div>

          <div className="mt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="btn-pop shadow-pop-sm inline-flex items-center rounded-full border-[1.8px] border-[#18181B] bg-white px-4 py-2 text-sm font-bold text-[#18181B] whitespace-nowrap cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn-pop shadow-pop-sm inline-flex items-center gap-1.5 rounded-full border-[1.8px] border-[#18181B] bg-[#D9F95F] px-4 py-2 text-sm font-bold text-[#18181B] whitespace-nowrap cursor-pointer"
            >
              <Save className="h-4 w-4" />
              Guardar Tarea
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
