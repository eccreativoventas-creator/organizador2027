import { Pencil, Plus } from 'lucide-react';
import { MONTHS, type PlannerTask, getContentType } from '../types/planner';

interface ScheduleTabProps {
  year: number;
  month: number;
  selectedDay: number;
  monthTasks: PlannerTask[];
  onSelectDay: (day: number) => void;
  onOpenScheduleModal: (startTime?: string, day?: number) => void;
  onEditTask: (taskId: string) => void;
}

const HOURS = Array.from({ length: 16 }, (_, idx) => idx + 7); // 07:00 to 22:00

export default function ScheduleTab({
  year,
  month,
  selectedDay,
  monthTasks,
  onSelectDay,
  onOpenScheduleModal,
  onEditTask,
}: ScheduleTabProps) {
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const dayTasks = monthTasks.filter((t) => Number(t.day) === selectedDay);

  return (
    <div className="animate-panel-in">
      <div className="shadow-pop-sm mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[20px] border-2 border-[#18181B] bg-[#BCE7FA] px-5 py-4">
        <div>
          <h2 className="font-serif-editorial text-2xl font-extrabold text-[#18181B]">
            Agenda por{' '}
            <span className="inline-block rounded-[10px] bg-[#FFD6E8] px-2.5">Horarios</span>
          </h2>
          <p className="mt-1 text-sm font-semibold text-[#18181B]">
            Elige un día de {MONTHS[month]} {year} y organiza tus bloques de creación hora por hora.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenScheduleModal(undefined, selectedDay)}
          className="btn-pop shadow-pop-sm inline-flex items-center gap-1.5 rounded-full border-[1.8px] border-[#18181B] bg-[#D9F95F] px-4 py-2 text-sm font-bold text-[#18181B] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Agendar en este día
        </button>
      </div>

      <div className="mb-4 flex gap-1.5 overflow-x-auto pb-2">
        {days.map((d) => {
          const hasTasks = monthTasks.some((t) => Number(t.day) === d);
          const weekday = new Date(year, month, d).toLocaleDateString('es-MX', { weekday: 'short' });
          const isActive = d === selectedDay;
          return (
            <button
              key={d}
              type="button"
              onClick={() => onSelectDay(d)}
              className={`min-w-[52px] shrink-0 rounded-[14px] border-[1.5px] border-[#18181B] px-1.5 py-2 text-center cursor-pointer transition-colors ${
                hasTasks ? 'border-b-4 border-b-[#FF4791]' : ''
              } ${
                isActive
                  ? 'shadow-pop-xs bg-[#FF4791] text-white'
                  : 'bg-white text-[#18181B] hover:bg-[#FFF0F6]'
              }`}
            >
              <div className="text-[10px] font-bold uppercase opacity-80">{weekday}</div>
              <div className="tabular-nums text-[15px] font-extrabold">{d}</div>
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-2">
        {HOURS.map((h) => {
          const hourStr = `${String(h).padStart(2, '0')}:00`;
          const tasksInHour = dayTasks.filter(
            (t) => t.startTime && parseInt(t.startTime.split(':')[0], 10) === h,
          );
          return (
            <div key={h} className="grid grid-cols-[84px_1fr] items-stretch gap-3 sm:grid-cols-[96px_1fr]">
              <div className="tabular-nums flex items-center justify-center rounded-[14px] border-[1.8px] border-[#18181B] bg-white px-2 py-2.5 text-sm font-extrabold text-[#18181B]">
                {hourStr}
              </div>
              <div
                className={`flex min-h-[52px] flex-wrap items-center justify-between gap-2 rounded-[14px] border-[1.8px] border-[#18181B] px-3 py-2 transition-colors ${
                  tasksInHour.length === 0 ? 'bg-white hover:bg-[#FFF0F6]' : 'bg-white'
                }`}
              >
                <div className="flex flex-1 flex-wrap gap-2">
                  {tasksInHour.length === 0 ? (
                    <span className="text-xs font-medium text-[#71717A]">Disponible</span>
                  ) : (
                    tasksInHour.map((t) => {
                      const ct = getContentType(t.type);
                      const statusColor =
                        t.status === 'terminado'
                          ? '#00A85F'
                          : t.status === 'comienzo'
                            ? '#F59E0B'
                            : '#579BFC';
                      return (
                        <div
                          key={t.id}
                          className={`shadow-pop-xs inline-flex items-center gap-2 rounded-xl border-[1.5px] border-[#18181B] px-2.5 py-1.5 text-xs font-bold text-[#18181B] ${ct.bgClass}`}
                        >
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full border border-[#18181B]"
                            style={{ backgroundColor: statusColor }}
                            aria-hidden="true"
                          />
                          <span className="tabular-nums">
                            {t.title} ({t.startTime})
                          </span>
                          <button
                            type="button"
                            onClick={() => onEditTask(t.id)}
                            aria-label="Editar tarea"
                            className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[#18181B] bg-white cursor-pointer hover:bg-[#FFD6E8]"
                          >
                            <Pencil className="h-3 w-3" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onOpenScheduleModal(hourStr, selectedDay)}
                  className="btn-pop shadow-pop-xs inline-flex items-center gap-1 rounded-full border-[1.6px] border-[#18181B] bg-white px-3 py-1 text-xs font-bold text-[#18181B] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="h-3 w-3" />
                  Agendar
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
