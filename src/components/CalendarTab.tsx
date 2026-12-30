import { useMemo, useState, type DragEvent } from 'react';
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  CONTENT_TYPES,
  MONTHS,
  type PlannerTask,
  type TaskStatus,
  getContentType,
  getPlatform,
  isTaskOverdue,
} from '../types/planner';

interface CalendarTabProps {
  allTasks: PlannerTask[];
  selectedYear: number;
  selectedMonth: number;
  selectedDay: number;
  onChangeMonthYear: (year: number, month: number) => void;
  onSelectDay: (day: number) => void;
  onMoveTaskDate: (taskId: string, year: number, month: number, day: number) => void;
  onMoveStatus: (taskId: string, status: TaskStatus) => void;
  onTogglePlatformDone: (taskId: string, platformId: string) => void;
  onOpenNewTask: (startTime?: string, day?: number) => void;
  onEditTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
}

type CalendarView = 'month' | 'week';
type FilterMode = 'all' | 'pendientes' | TaskStatus;

const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'] as const;

const STATUS_BADGE: Record<TaskStatus, { label: string; bg: string; text: string }> = {
  inicio: { label: 'Inicio', bg: '#579BFC', text: '#FFFFFF' },
  comienzo: { label: 'En proceso', bg: '#FDAB3D', text: '#18181B' },
  terminado: { label: 'Terminado', bg: '#00C875', text: '#FFFFFF' },
};

function getMondayOfDate(year: number, month: number, day: number): Date {
  const dt = new Date(year, month, day);
  const weekday = (dt.getDay() + 6) % 7;
  dt.setDate(dt.getDate() - weekday);
  return dt;
}

export default function CalendarTab({
  allTasks,
  selectedYear,
  selectedMonth,
  selectedDay,
  onChangeMonthYear,
  onSelectDay,
  onMoveTaskDate,
  onMoveStatus,
  onTogglePlatformDone,
  onOpenNewTask,
  onEditTask,
  onDeleteTask,
}: CalendarTabProps) {
  const [calendarView, setCalendarView] = useState<CalendarView>('month');
  const [statusFilter, setStatusFilter] = useState<FilterMode>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverKey, setDragOverKey] = useState<string | null>(null);

  const today = useMemo(() => new Date(), []);
  const isSameDate = (y: number, m: number, d: number, ref: Date) =>
    y === ref.getFullYear() && m === ref.getMonth() && d === ref.getDate();

  const filteredAllTasks = useMemo(
    () =>
      allTasks
        .filter((t) => {
          if (statusFilter === 'pendientes') return t.status !== 'terminado';
          if (statusFilter !== 'all') return t.status === statusFilter;
          return true;
        })
        .filter((t) => typeFilter === 'all' || t.type === typeFilter)
        .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || '')),
    [allTasks, statusFilter, typeFilter],
  );

  // Summary counts for the visible month (and global overdue/today)
  const summary = useMemo(() => {
    const visibleMonthAll = allTasks.filter(
      (t) => Number(t.year) === selectedYear && Number(t.month) === selectedMonth,
    );
    const pendientesMes = visibleMonthAll.filter((t) => t.status !== 'terminado').length;
    const terminadasMes = visibleMonthAll.filter((t) => t.status === 'terminado').length;
    const paraHoy = allTasks.filter(
      (t) => isSameDate(t.year, t.month, t.day, today) && t.status !== 'terminado',
    ).length;
    const vencidas = allTasks.filter((t) => isTaskOverdue(t)).length;
    return { pendientesMes, terminadasMes, paraHoy, vencidas };
  }, [allTasks, selectedYear, selectedMonth, today]);

  const dateKey = (y: number, m: number, d: number) => `${y}-${m}-${d}`;

  const tasksByKey = useMemo(() => {
    const map = new Map<string, PlannerTask[]>();
    filteredAllTasks.forEach((task) => {
      const k = dateKey(Number(task.year), Number(task.month), Number(task.day));
      const existing = map.get(k);
      if (existing) existing.push(task);
      else map.set(k, [task]);
    });
    return map;
  }, [filteredAllTasks]);

  const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
  const firstWeekday = (new Date(selectedYear, selectedMonth, 1).getDay() + 6) % 7;
  const totalCells = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;

  const weekDates = useMemo(() => {
    const monday = getMondayOfDate(selectedYear, selectedMonth, selectedDay);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return d;
    });
  }, [selectedYear, selectedMonth, selectedDay]);

  const selectedDayTasks = tasksByKey.get(dateKey(selectedYear, selectedMonth, selectedDay)) ?? [];

  const handlePrev = () => {
    if (calendarView === 'week') {
      const d = new Date(selectedYear, selectedMonth, selectedDay - 7);
      onChangeMonthYear(d.getFullYear(), d.getMonth());
      onSelectDay(d.getDate());
      return;
    }
    if (selectedMonth === 0) onChangeMonthYear(selectedYear - 1, 11);
    else onChangeMonthYear(selectedYear, selectedMonth - 1);
  };

  const handleNext = () => {
    if (calendarView === 'week') {
      const d = new Date(selectedYear, selectedMonth, selectedDay + 7);
      onChangeMonthYear(d.getFullYear(), d.getMonth());
      onSelectDay(d.getDate());
      return;
    }
    if (selectedMonth === 11) onChangeMonthYear(selectedYear + 1, 0);
    else onChangeMonthYear(selectedYear, selectedMonth + 1);
  };

  const handleGoToday = () => {
    onChangeMonthYear(today.getFullYear(), today.getMonth());
    onSelectDay(today.getDate());
  };

  const handleDragStart = (e: DragEvent<HTMLButtonElement>, taskId: string) => {
    setDraggedId(taskId);
    e.dataTransfer.setData('text/plain', taskId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDropOnDate = (e: DragEvent<HTMLDivElement>, y: number, m: number, d: number) => {
    e.preventDefault();
    const id = draggedId || e.dataTransfer.getData('text/plain');
    setDragOverKey(null);
    setDraggedId(null);
    if (id) onMoveTaskDate(id, y, m, d);
  };

  const headerTitle =
    calendarView === 'week'
      ? `${weekDates[0].getDate()} ${MONTHS[weekDates[0].getMonth()].slice(0, 3)} – ${weekDates[6].getDate()} ${MONTHS[weekDates[6].getMonth()].slice(0, 3)} ${weekDates[6].getFullYear()}`
      : `${MONTHS[selectedMonth]} ${selectedYear}`;

  return (
    <div className="animate-panel-in">
      {/* Header */}
      <div className="shadow-pop-sm mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[20px] border-2 border-[#18181B] bg-[#E5D4FF] px-5 py-4">
        <div>
          <h2 className="font-serif-editorial text-2xl font-extrabold text-[#18181B]">
            Calendario de{' '}
            <span className="inline-block rounded-[10px] bg-white px-2.5">Pendientes</span>
          </h2>
          <p className="mt-1 text-sm font-medium text-[#18181B]/80">
            Visualiza tus fechas reales por mes o semana, detecta tareas vencidas y arrastra para
            reprogramar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full border-[1.8px] border-[#18181B] bg-white p-0.5">
            <button
              type="button"
              onClick={() => setCalendarView('month')}
              className={`rounded-full px-3 py-1 text-xs font-extrabold whitespace-nowrap cursor-pointer ${
                calendarView === 'month' ? 'bg-[#18181B] text-white' : 'text-[#18181B]'
              }`}
            >
              Mes
            </button>
            <button
              type="button"
              onClick={() => setCalendarView('week')}
              className={`rounded-full px-3 py-1 text-xs font-extrabold whitespace-nowrap cursor-pointer ${
                calendarView === 'week' ? 'bg-[#18181B] text-white' : 'text-[#18181B]'
              }`}
            >
              Semana
            </button>
          </div>

          <button
            type="button"
            onClick={handlePrev}
            aria-label="Periodo anterior"
            className="btn-pop shadow-pop-xs inline-flex h-9 w-9 items-center justify-center rounded-full border-[1.8px] border-[#18181B] bg-white text-[#18181B] cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[165px] text-center text-sm font-extrabold text-[#18181B] whitespace-nowrap sm:text-base">
            {headerTitle}
          </span>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Periodo siguiente"
            className="btn-pop shadow-pop-xs inline-flex h-9 w-9 items-center justify-center rounded-full border-[1.8px] border-[#18181B] bg-white text-[#18181B] cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleGoToday}
            className="btn-pop shadow-pop-xs inline-flex items-center rounded-full border-[1.8px] border-[#18181B] bg-[#D9F95F] px-3.5 py-1.5 text-xs font-extrabold text-[#18181B] whitespace-nowrap cursor-pointer"
          >
            Hoy
          </button>
          <button
            type="button"
            onClick={() => onOpenNewTask(undefined, selectedDay)}
            className="btn-pop shadow-pop-xs inline-flex items-center gap-1 rounded-full border-[1.8px] border-[#18181B] bg-[#FF4791] px-3.5 py-1.5 text-xs font-extrabold text-white whitespace-nowrap cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Nueva
          </button>
        </div>
      </div>

      {/* Pending KPI Summary Strip */}
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="shadow-pop-xs rounded-[16px] border-[1.8px] border-[#18181B] bg-[#FFF0F6] px-3.5 py-2.5">
          <div className="text-[11px] font-bold text-[#52525B]">Pendientes del mes</div>
          <div className="tabular-nums text-2xl font-extrabold text-[#18181B]">
            {summary.pendientesMes}
          </div>
        </div>
        <div className="shadow-pop-xs rounded-[16px] border-[1.8px] border-[#18181B] bg-[#FEE2E2] px-3.5 py-2.5">
          <div className="text-[11px] font-bold text-[#991B1B]">Atrasadas</div>
          <div className="tabular-nums text-2xl font-extrabold text-[#E2445C]">
            {summary.vencidas}
          </div>
        </div>
        <div className="shadow-pop-xs rounded-[16px] border-[1.8px] border-[#18181B] bg-[#FFF8D6] px-3.5 py-2.5">
          <div className="text-[11px] font-bold text-[#52525B]">Pendientes hoy</div>
          <div className="tabular-nums text-2xl font-extrabold text-[#18181B]">
            {summary.paraHoy}
          </div>
        </div>
        <div className="shadow-pop-xs rounded-[16px] border-[1.8px] border-[#18181B] bg-[#ECFF9E] px-3.5 py-2.5">
          <div className="text-[11px] font-bold text-[#52525B]">Terminadas del mes</div>
          <div className="tabular-nums text-2xl font-extrabold text-[#18181B]">
            {summary.terminadasMes}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: 'Todos' },
              { id: 'pendientes', label: 'Solo pendientes' },
              { id: 'inicio', label: 'Inicio' },
              { id: 'comienzo', label: 'En proceso' },
              { id: 'terminado', label: 'Terminado' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`rounded-full border-[1.5px] border-[#18181B] px-3 py-1 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                statusFilter === f.id
                  ? 'bg-[#18181B] text-white'
                  : 'bg-white text-[#18181B] hover:bg-[#FFF0F6]'
              }`}
            >
              {f.label}
            </button>
          ))}

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filtrar por tipo de contenido"
            className="rounded-full border-[1.6px] border-[#18181B] bg-white px-3 py-1 text-xs font-bold text-[#18181B] outline-none"
          >
            <option value="all">Todos los tipos</option>
            {CONTENT_TYPES.map((ct) => (
              <option key={ct.id} value={ct.id}>
                {ct.emoji} {ct.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-[#52525B]">
          <span>
            <span className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-[#579BFC]" />
            Inicio
          </span>
          <span>
            <span className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-[#FDAB3D]" />
            En proceso
          </span>
          <span>
            <span className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-[#00C875]" />
            Terminado
          </span>
          <span>
            <span className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-[#E2445C]" />
            Atrasada
          </span>
        </div>
      </div>

      {/* MONTH VIEW */}
      {calendarView === 'month' ? (
        <div className="shadow-pop-sm overflow-x-auto rounded-[20px] border-2 border-[#18181B] bg-white">
          <div className="min-w-[760px]">
            <div className="grid grid-cols-7 border-b-2 border-[#18181B] bg-[#FAFAFC]">
              {WEEKDAYS.map((wd) => (
                <div
                  key={wd}
                  className="border-r border-[#E4E4E7] px-2 py-2.5 text-center text-xs font-extrabold tracking-wide text-[#52525B] uppercase last:border-r-0"
                >
                  {wd}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7">
              {Array.from({ length: totalCells }, (_, idx) => {
                const dayNum = idx - firstWeekday + 1;
                const cellDate = new Date(selectedYear, selectedMonth, dayNum);
                const cYear = cellDate.getFullYear();
                const cMonth = cellDate.getMonth();
                const cDay = cellDate.getDate();
                const isInMonth = cMonth === selectedMonth;
                const k = dateKey(cYear, cMonth, cDay);
                const dayItems = tasksByKey.get(k) ?? [];
                const isToday = isSameDate(cYear, cMonth, cDay, today);
                const isSelected = isInMonth && cDay === selectedDay;
                const isDragOver = dragOverKey === k;
                const isRightEdge = (idx + 1) % 7 === 0;
                const isBottomRow = idx >= totalCells - 7;
                const pendingHere = dayItems.filter((t) => t.status !== 'terminado').length;

                return (
                  <div
                    key={idx}
                    onClick={() => {
                      onChangeMonthYear(cYear, cMonth);
                      onSelectDay(cDay);
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (dragOverKey !== k) setDragOverKey(k);
                    }}
                    onDragLeave={() => setDragOverKey((curr) => (curr === k ? null : curr))}
                    onDrop={(e) => handleDropOnDate(e, cYear, cMonth, cDay)}
                    className={`min-h-[118px] cursor-pointer p-1.5 transition-colors ${
                      !isRightEdge ? 'border-r border-[#E4E4E7]' : ''
                    } ${!isBottomRow ? 'border-b border-[#E4E4E7]' : ''} ${
                      isDragOver
                        ? 'bg-[#FFF3B0]'
                        : !isInMonth
                          ? 'bg-[#F4F4F5]/70 opacity-65'
                          : isSelected
                            ? 'bg-[#FFF0F6]'
                            : 'bg-white hover:bg-[#FAFAFC]'
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between gap-1">
                      <div className="flex items-center gap-1">
                        <span
                          className={`tabular-nums inline-flex h-6 min-w-[24px] items-center justify-center rounded-full px-1.5 text-xs font-extrabold ${
                            isToday
                              ? 'bg-[#FF4791] text-white'
                              : isSelected
                                ? 'border border-[#18181B] bg-[#D9F95F] text-[#18181B]'
                                : 'text-[#18181B]'
                          }`}
                        >
                          {cDay}
                        </span>
                        {pendingHere > 0 && isInMonth && (
                          <span className="tabular-nums text-[10px] font-bold text-[#71717A]">
                            {pendingHere} pend.
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onChangeMonthYear(cYear, cMonth);
                          onSelectDay(cDay);
                          onOpenNewTask(undefined, cDay);
                        }}
                        aria-label={`Agregar pendiente el ${cDay}`}
                        className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[#71717A] cursor-pointer hover:bg-[#D9F95F] hover:text-[#18181B]"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>

                    <div className="flex flex-col gap-1">
                      {dayItems.slice(0, 3).map((task) => {
                        const ct = getContentType(task.type);
                        const overdue = isTaskOverdue(task);
                        const badge = overdue
                          ? { bg: '#E2445C', text: '#FFFFFF' }
                          : STATUS_BADGE[task.status];
                        return (
                          <button
                            key={task.id}
                            type="button"
                            draggable
                            onDragStart={(e) => handleDragStart(e, task.id)}
                            onDragEnd={() => {
                              setDraggedId(null);
                              setDragOverKey(null);
                            }}
                            onClick={(e) => {
                              e.stopPropagation();
                              onEditTask(task.id);
                            }}
                            style={{ backgroundColor: badge.bg, color: badge.text }}
                            title={`${task.title} · ${task.startTime || ''}${overdue ? ' (Atrasada)' : ''}`}
                            className={`flex w-full items-center gap-1 rounded-md px-1.5 py-0.5 text-left text-[10px] font-bold cursor-grab active:cursor-grabbing ${
                              task.status === 'terminado' ? 'line-through opacity-75' : ''
                            }`}
                          >
                            <span className="shrink-0">{ct.emoji}</span>
                            <span className="truncate">{task.title}</span>
                          </button>
                        );
                      })}
                      {dayItems.length > 3 && (
                        <span className="px-1 text-[10px] font-extrabold text-[#52525B]">
                          +{dayItems.length - 3} más
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        /* WEEK VIEW */
        <div className="shadow-pop-sm overflow-x-auto rounded-[20px] border-2 border-[#18181B] bg-white">
          <div className="grid min-w-[780px] grid-cols-7 divide-x divide-[#E4E4E7]">
            {weekDates.map((d, i) => {
              const cYear = d.getFullYear();
              const cMonth = d.getMonth();
              const cDay = d.getDate();
              const k = dateKey(cYear, cMonth, cDay);
              const items = tasksByKey.get(k) ?? [];
              const isToday = isSameDate(cYear, cMonth, cDay, today);
              const isSelected =
                cYear === selectedYear && cMonth === selectedMonth && cDay === selectedDay;
              const isDragOver = dragOverKey === k;

              return (
                <div
                  key={k}
                  onClick={() => {
                    onChangeMonthYear(cYear, cMonth);
                    onSelectDay(cDay);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragOverKey !== k) setDragOverKey(k);
                  }}
                  onDragLeave={() => setDragOverKey((curr) => (curr === k ? null : curr))}
                  onDrop={(e) => handleDropOnDate(e, cYear, cMonth, cDay)}
                  className={`flex min-h-[300px] cursor-pointer flex-col p-2 transition-colors ${
                    isDragOver
                      ? 'bg-[#FFF3B0]'
                      : isSelected
                        ? 'bg-[#FFF0F6]'
                        : 'bg-white hover:bg-[#FAFAFC]'
                  }`}
                >
                  <div className="mb-2 flex items-center justify-between border-b border-[#E4E4E7] pb-2">
                    <div>
                      <div className="text-[10px] font-extrabold text-[#71717A] uppercase">
                        {WEEKDAYS[i]}
                      </div>
                      <span
                        className={`tabular-nums mt-0.5 inline-flex h-7 w-7 items-center justify-center rounded-full text-sm font-extrabold ${
                          isToday ? 'bg-[#FF4791] text-white' : 'text-[#18181B]'
                        }`}
                      >
                        {cDay}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onChangeMonthYear(cYear, cMonth);
                        onSelectDay(cDay);
                        onOpenNewTask(undefined, cDay);
                      }}
                      aria-label={`Agregar actividad el ${cDay}`}
                      className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-[#18181B] bg-[#D9F95F] text-[#18181B] cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex flex-1 flex-col gap-1.5">
                    {items.length === 0 ? (
                      <span className="py-4 text-center text-[10px] text-[#A1A1AA]">
                        Sin pendientes
                      </span>
                    ) : (
                      items.map((task) => {
                        const ct = getContentType(task.type);
                        const overdue = isTaskOverdue(task);
                        const badge = overdue
                          ? { bg: '#E2445C', text: '#FFFFFF' }
                          : STATUS_BADGE[task.status];
                        return (
                          <button
                            key={task.id}
                            type="button"
                            draggable
                            onDragStart={(e) => handleDragStart(e, task.id)}
                            onDragEnd={() => {
                              setDraggedId(null);
                              setDragOverKey(null);
                            }}
                            onClick={(e) => {
                              e.stopPropagation();
                              onEditTask(task.id);
                            }}
                            style={{ backgroundColor: badge.bg, color: badge.text }}
                            className={`flex flex-col gap-0.5 rounded-lg p-2 text-left cursor-grab active:cursor-grabbing ${
                              task.status === 'terminado' ? 'line-through opacity-75' : ''
                            }`}
                          >
                            <span className="tabular-nums text-[10px] font-bold opacity-90">
                              {task.startTime || '--:--'} · {ct.emoji}
                            </span>
                            <span className="text-[11px] leading-tight font-extrabold">
                              {task.title}
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Selected Day Pendientes Panel */}
      <div className="shadow-pop-sm mt-5 rounded-[20px] border-2 border-[#18181B] bg-[#FAFAFC] p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-serif-editorial text-xl font-extrabold text-[#18181B]">
              Pendientes del {selectedDay} de {MONTHS[selectedMonth]} {selectedYear}
            </h3>
            <p className="text-xs font-medium text-[#52525B]">
              {selectedDayTasks.length}{' '}
              {selectedDayTasks.length === 1 ? 'actividad' : 'actividades'} en esta fecha
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenNewTask(undefined, selectedDay)}
            className="btn-pop shadow-pop-xs inline-flex items-center gap-1 rounded-full border-[1.8px] border-[#18181B] bg-[#D9F95F] px-3.5 py-1.5 text-xs font-bold text-[#18181B] whitespace-nowrap cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Agendar este día
          </button>
        </div>

        {selectedDayTasks.length === 0 ? (
          <div className="rounded-[14px] border-[1.5px] border-dashed border-[#D4D4D8] bg-white px-4 py-6 text-center text-xs text-[#52525B]">
            No hay pendientes para esta fecha. Haz clic en <strong>Agendar este día</strong> o
            arrastra una tarea desde otro día.
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {selectedDayTasks.map((task) => {
              const ct = getContentType(task.type);
              const overdue = isTaskOverdue(task);
              const isDone = task.status === 'terminado';

              return (
                <div
                  key={task.id}
                  className="shadow-pop-xs flex flex-wrap items-center justify-between gap-3 rounded-xl border-[1.6px] border-[#18181B] bg-white px-3.5 py-2.5"
                >
                  <div className="flex min-w-[220px] flex-1 items-start gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        onMoveStatus(task.id, isDone ? 'inicio' : 'terminado')
                      }
                      aria-label={isDone ? 'Marcar como pendiente' : 'Marcar como terminada'}
                      className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-[1.8px] border-[#18181B] cursor-pointer transition-colors ${
                        isDone ? 'bg-[#00C875] text-white' : 'bg-white hover:bg-[#D9F95F]'
                      }`}
                    >
                      {isDone && <Check className="h-3.5 w-3.5" />}
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-sm font-extrabold text-[#18181B] ${
                            isDone ? 'line-through opacity-60' : ''
                          }`}
                        >
                          {task.title}
                        </span>
                        {overdue && (
                          <span className="inline-flex items-center gap-1 rounded bg-[#E2445C] px-1.5 py-0.5 text-[10px] font-bold text-white">
                            <AlertCircle className="h-3 w-3" />
                            Atrasada
                          </span>
                        )}
                      </div>
                      <div className="tabular-nums mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#52525B]">
                        <span>
                          {ct.emoji} {ct.label}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {task.startTime || '--:--'}
                          {task.endTime ? ` - ${task.endTime}` : ''}
                        </span>
                        {task.notes && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="max-w-[280px] truncate">{task.notes}</span>
                          </>
                        )}
                      </div>
                      {task.platforms.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {task.platforms.map((pid) => {
                            const p = getPlatform(pid);
                            if (!p) return null;
                            const pDone = task.platformsDone.includes(pid);
                            return (
                              <button
                                key={pid}
                                type="button"
                                onClick={() => onTogglePlatformDone(task.id, pid)}
                                className={`inline-flex items-center gap-1 rounded-full border-[1.2px] border-[#18181B] px-2 py-0.5 text-[10px] font-extrabold cursor-pointer ${
                                  pDone ? 'bg-[#D9F95F] line-through' : 'bg-[#FAFAFA]'
                                }`}
                              >
                                {p.emoji} {p.short} {pDone ? '✓' : '○'}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <select
                      value={task.status}
                      onChange={(e) => onMoveStatus(task.id, e.target.value as TaskStatus)}
                      aria-label={`Estado de ${task.title}`}
                      className="rounded-lg border-[1.4px] border-[#18181B] px-2 py-1 text-xs font-extrabold outline-none cursor-pointer"
                      style={{
                        backgroundColor: STATUS_BADGE[task.status].bg,
                        color: STATUS_BADGE[task.status].text,
                      }}
                    >
                      <option value="inicio" className="bg-white text-[#18181B]">
                        Inicio
                      </option>
                      <option value="comienzo" className="bg-white text-[#18181B]">
                        En proceso
                      </option>
                      <option value="terminado" className="bg-white text-[#18181B]">
                        Terminado
                      </option>
                    </select>
                    <button
                      type="button"
                      onClick={() => onEditTask(task.id)}
                      aria-label="Editar actividad"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-[7px] border-[1.2px] border-[#18181B] bg-white cursor-pointer hover:bg-[#FFD6E8]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTask(task.id)}
                      aria-label="Eliminar actividad"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-[7px] border-[1.2px] border-[#18181B] bg-white cursor-pointer hover:bg-[#FECDD3]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
