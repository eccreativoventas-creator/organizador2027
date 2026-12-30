import { useEffect, useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  CONTENT_TYPES,
  type IncomeRecord,
  type IncomeStatus,
  MONTHS,
  formatCurrency,
  getContentType,
} from '../types/planner';

interface IncomeTabProps {
  year: number;
  month: number;
  incomes: IncomeRecord[];
  monthlyGoal: number;
  onAddIncome: (record: Omit<IncomeRecord, 'id'>) => void;
  onToggleStatus: (id: string) => void;
  onDeleteIncome: (id: string) => void;
  onUpdateGoal: (goal: number) => void;
}

export default function IncomeTab({
  year,
  month,
  incomes,
  monthlyGoal,
  onAddIncome,
  onToggleStatus,
  onDeleteIncome,
  onUpdateGoal,
}: IncomeTabProps) {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [status, setStatus] = useState<IncomeStatus>('cobrado');
  const [type, setType] = useState('fotografia');
  const [incMonth, setIncMonth] = useState(month);
  const [goalDraft, setGoalDraft] = useState(String(monthlyGoal));

  useEffect(() => {
    setIncMonth(month);
  }, [month]);

  useEffect(() => {
    setGoalDraft(String(monthlyGoal));
  }, [monthlyGoal]);

  const monthIncomes = incomes.filter((i) => Number(i.year) === year && Number(i.month) === month);
  const annualTotal = incomes
    .filter((i) => Number(i.year) === year)
    .reduce((sum, i) => sum + Number(i.amount), 0);

  const paid = monthIncomes
    .filter((i) => i.status === 'cobrado')
    .reduce((sum, i) => sum + Number(i.amount), 0);
  const pending = monthIncomes
    .filter((i) => i.status === 'pendiente')
    .reduce((sum, i) => sum + Number(i.amount), 0);
  const totalMonth = paid + pending;
  const safeGoal = monthlyGoal > 0 ? monthlyGoal : 1;
  const pct = Math.min(100, Math.round((totalMonth / safeGoal) * 100));

  const typeTotals = CONTENT_TYPES.map((ct) => ({
    ct,
    sum: monthIncomes.filter((i) => i.type === ct.id).reduce((s, i) => s + Number(i.amount), 0),
  })).filter((entry) => entry.sum > 0);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    const parsedAmount = parseFloat(amount);
    if (!trimmed || Number.isNaN(parsedAmount) || parsedAmount < 0) return;
    onAddIncome({
      title: trimmed,
      amount: parsedAmount,
      status,
      type,
      year,
      month: incMonth,
    });
    setTitle('');
    setAmount('');
    setStatus('cobrado');
    setIncMonth(month);
  };

  return (
    <div className="animate-panel-in grid grid-cols-1 items-start gap-5 lg:grid-cols-[350px_1fr]">
      <div className="shadow-pop-sm rounded-[22px] border-2 border-[#18181B] bg-[#FFF0F6] p-5">
        <h2 className="font-serif-editorial mb-3 text-2xl font-extrabold text-[#18181B]">
          💸 Registrar Ingreso
        </h2>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div>
            <label htmlFor="inc-title" className="mb-1 block text-xs font-extrabold text-[#18181B]">
              Proyecto / Cliente
            </label>
            <input
              id="inc-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. Sesión fotos marca skincare"
              required
              className="w-full rounded-xl border-[1.8px] border-[#18181B] bg-[#FAFAFA] px-3 py-2 text-sm text-[#18181B] outline-none focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="inc-amount"
                className="mb-1 block text-xs font-extrabold text-[#18181B]"
              >
                Monto ($)
              </label>
              <input
                id="inc-amount"
                type="number"
                min="0"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="2500"
                required
                className="tabular-nums w-full rounded-xl border-[1.8px] border-[#18181B] bg-[#FAFAFA] px-3 py-2 text-sm text-[#18181B] outline-none focus:bg-white"
              />
            </div>
            <div>
              <label
                htmlFor="inc-status"
                className="mb-1 block text-xs font-extrabold text-[#18181B]"
              >
                Estado
              </label>
              <select
                id="inc-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as IncomeStatus)}
                className="w-full rounded-xl border-[1.8px] border-[#18181B] bg-[#FAFAFA] px-2.5 py-2 text-sm font-medium text-[#18181B] outline-none focus:bg-white"
              >
                <option value="cobrado">✅ Cobrado</option>
                <option value="pendiente">⏳ Por cobrar</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="inc-type" className="mb-1 block text-xs font-extrabold text-[#18181B]">
                Tipo de contenido
              </label>
              <select
                id="inc-type"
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
                htmlFor="inc-month"
                className="mb-1 block text-xs font-extrabold text-[#18181B]"
              >
                Mes
              </label>
              <select
                id="inc-month"
                value={incMonth}
                onChange={(e) => setIncMonth(Number(e.target.value))}
                className="w-full rounded-xl border-[1.8px] border-[#18181B] bg-[#FAFAFA] px-2.5 py-2 text-sm font-medium text-[#18181B] outline-none focus:bg-white"
              >
                {MONTHS.map((m, i) => (
                  <option key={m} value={i}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="btn-pop shadow-pop-sm mt-1 inline-flex w-full items-center justify-center gap-1.5 rounded-full border-[1.8px] border-[#18181B] bg-[#D9F95F] px-4 py-2.5 text-sm font-bold text-[#18181B] whitespace-nowrap cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Guardar Ingreso
          </button>
        </form>

        <hr className="my-4 border-t-[1.5px] border-dashed border-[#18181B]" />

        <div>
          <label htmlFor="monthly-goal" className="mb-1 block text-xs font-extrabold text-[#18181B]">
            🎯 Meta Mensual ($)
          </label>
          <input
            id="monthly-goal"
            type="number"
            min="0"
            value={goalDraft}
            onChange={(e) => setGoalDraft(e.target.value)}
            onBlur={() => onUpdateGoal(parseFloat(goalDraft) || 0)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.currentTarget.blur();
              }
            }}
            className="tabular-nums w-full rounded-xl border-[1.8px] border-[#18181B] bg-white px-3 py-2 text-sm font-bold text-[#18181B] outline-none"
          />
        </div>
      </div>

      <div className="shadow-pop-sm rounded-[22px] border-2 border-[#18181B] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif-editorial text-2xl font-extrabold text-[#18181B]">
              Resumen Financiero — {MONTHS[month]} {year}
            </h2>
            <p className="mt-0.5 text-xs text-[#52525B]">
              Visualiza lo que ganas por fotografía, edición, diseño y más.
            </p>
          </div>
          <div className="tabular-nums shadow-pop-xs inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-[#18181B] bg-[#D9F95F] px-3 py-1 text-xs font-extrabold text-[#18181B] whitespace-nowrap">
            Anual {formatCurrency(annualTotal)}
          </div>
        </div>

        <div className="mt-4 rounded-2xl border-[1.8px] border-[#18181B] bg-[#FAFAFA] px-4 py-3">
          <div className="flex items-center justify-between text-xs font-extrabold text-[#18181B]">
            <span>Progreso hacia tu meta mensual</span>
            <span className="tabular-nums">{pct}%</span>
          </div>
          <div className="my-2 h-[18px] w-full overflow-hidden rounded-full border-[1.8px] border-[#18181B] bg-[#F4F4F5]">
            <div
              className="h-full bg-[linear-gradient(90deg,#FF4791,#D9F95F)] transition-[width] duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="tabular-nums flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#52525B]">
            <span>
              Cobrado: <strong className="text-[#18181B]">{formatCurrency(paid)}</strong>
            </span>
            <span>
              Por cobrar: <strong className="text-[#FF4791]">{formatCurrency(pending)}</strong>
            </span>
            <span>
              Meta: <strong className="text-[#18181B]">{formatCurrency(monthlyGoal)}</strong>
            </span>
          </div>
        </div>

        {typeTotals.length > 0 && (
          <div className="mt-3.5 flex flex-wrap gap-2">
            {typeTotals.map(({ ct, sum }) => (
              <span
                key={ct.id}
                className={`tabular-nums shadow-pop-xs inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-[#18181B] px-3 py-1 text-xs font-bold text-[#18181B] ${ct.bgClass}`}
              >
                {ct.emoji} {ct.label}: {formatCurrency(sum)}
              </span>
            ))}
          </div>
        )}

        <div className="mt-4 flex flex-col gap-2.5">
          {monthIncomes.length === 0 ? (
            <div className="rounded-[14px] border-[1.5px] border-dashed border-[#D4D4D8] px-3 py-6 text-center text-xs text-[#52525B]">
              Aún no has registrado ingresos en {MONTHS[month]}.
            </div>
          ) : (
            monthIncomes.map((inc) => {
              const ct = getContentType(inc.type);
              return (
                <div
                  key={inc.id}
                  className="shadow-pop-xs flex flex-wrap items-center justify-between gap-3 rounded-2xl border-[1.8px] border-[#18181B] bg-white px-4 py-3"
                >
                  <div>
                    <div className="text-[15px] font-extrabold text-[#18181B]">{inc.title}</div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border-[1.5px] border-[#18181B] px-2.5 py-0.5 text-[11px] font-extrabold ${ct.bgClass}`}
                      >
                        {ct.emoji} {ct.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleStatus(inc.id)}
                        className={`rounded-[7px] border-[1.2px] border-[#18181B] px-2 py-0.5 text-[11px] font-extrabold cursor-pointer transition-colors ${
                          inc.status === 'cobrado' ? 'bg-[#D9F95F]' : 'bg-[#FFF3B0]'
                        }`}
                      >
                        {inc.status === 'cobrado' ? '✅ Cobrado' : '⏳ Por cobrar'} · Cambiar
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <strong className="tabular-nums text-lg font-extrabold text-[#18181B]">
                      {formatCurrency(inc.amount)}
                    </strong>
                    <button
                      type="button"
                      onClick={() => onDeleteIncome(inc.id)}
                      aria-label="Eliminar ingreso"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-[7px] border-[1.2px] border-[#18181B] bg-white cursor-pointer hover:bg-[#FECDD3]"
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
  );
}
