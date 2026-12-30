import { useMemo, useState, type FormEvent } from 'react';
import { Plus, Search, Trash2 } from 'lucide-react';
import {
  type CollabRecord,
  type CollabStatus,
  type CollabType,
  PLATFORMS,
  formatCurrency,
  getPlatform,
  uid,
} from '../types/planner';

interface CollaborationsTabProps {
  collaborations: CollabRecord[];
  onAddCollab: (item: CollabRecord) => void;
  onUpdateCollab: (id: string, patch: Partial<CollabRecord>) => void;
  onDeleteCollab: (id: string) => void;
}

const COLLAB_STATUS_OPTIONS: { id: CollabStatus; label: string; bg: string; text: string }[] = [
  { id: 'negociacion', label: 'Negociación', bg: '#A25DDC', text: '#FFFFFF' },
  { id: 'confirmada', label: 'Confirmada', bg: '#579BFC', text: '#FFFFFF' },
  { id: 'en_produccion', label: 'En producción', bg: '#FDAB3D', text: '#18181B' },
  { id: 'publicada', label: 'Publicada', bg: '#00C875', text: '#FFFFFF' },
  { id: 'cancelada', label: 'Cancelada', bg: '#9CA3AF', text: '#FFFFFF' },
];

const COLLAB_TYPE_OPTIONS: { id: CollabType; label: string; bg: string; text: string }[] = [
  { id: 'pagada', label: 'Pagada', bg: '#00C875', text: '#FFFFFF' },
  { id: 'intercambio', label: 'Intercambio / PR', bg: '#FF4791', text: '#FFFFFF' },
  { id: 'ugc', label: 'UGC', bg: '#0EA5E9', text: '#FFFFFF' },
  { id: 'embajadora', label: 'Embajadora', bg: '#7C3AED', text: '#FFFFFF' },
];

export default function CollaborationsTab({
  collaborations,
  onAddCollab,
  onUpdateCollab,
  onDeleteCollab,
}: CollaborationsTabProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | CollabStatus>('all');
  const [showForm, setShowForm] = useState(false);

  const [brand, setBrand] = useState('');
  const [type, setType] = useState<CollabType>('pagada');
  const [platform, setPlatform] = useState('instagram');
  const [deliverables, setDeliverables] = useState('');
  const [amount, setAmount] = useState('');
  const [status, setStatus] = useState<CollabStatus>('negociacion');
  const [dueDate, setDueDate] = useState('');
  const [contact, setContact] = useState('');
  const [notes, setNotes] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return collaborations
      .filter((c) => statusFilter === 'all' || c.status === statusFilter)
      .filter((c) => {
        if (!q) return true;
        return (
          c.brand.toLowerCase().includes(q) ||
          c.deliverables.toLowerCase().includes(q) ||
          c.contact.toLowerCase().includes(q)
        );
      });
  }, [collaborations, search, statusFilter]);

  const activeCollabs = collaborations.filter(
    (c) => c.status === 'confirmada' || c.status === 'en_produccion',
  ).length;
  const totalValue = collaborations
    .filter((c) => c.status !== 'cancelada')
    .reduce((sum, c) => sum + Number(c.amount || 0), 0);
  const publishedCount = collaborations.filter((c) => c.status === 'publicada').length;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!brand.trim()) return;
    onAddCollab({
      id: uid(),
      brand: brand.trim(),
      type,
      platform,
      deliverables: deliverables.trim(),
      amount: parseFloat(amount) || 0,
      status,
      dueDate,
      contact: contact.trim(),
      notes: notes.trim(),
    });
    setBrand('');
    setType('pagada');
    setPlatform('instagram');
    setDeliverables('');
    setAmount('');
    setStatus('negociacion');
    setDueDate('');
    setContact('');
    setNotes('');
    setShowForm(false);
  };

  return (
    <div className="animate-panel-in">
      {/* Header */}
      <div className="shadow-pop-sm mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[20px] border-2 border-[#18181B] bg-[#FFF0F6] px-5 py-4">
        <div>
          <h2 className="font-serif-editorial text-2xl font-extrabold text-[#18181B]">
            Colaboraciones con{' '}
            <span className="inline-block rounded-[10px] bg-[#FFD6E8] px-2.5">Marcas</span>
          </h2>
          <p className="mt-1 text-sm font-medium text-[#52525B]">
            Gestiona campañas pagadas, intercambios PR, contenido UGC y entregables con fecha.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="btn-pop shadow-pop-sm inline-flex items-center gap-1.5 rounded-full border-[1.8px] border-[#18181B] bg-[#FF4791] px-4 py-2 text-sm font-bold text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Nueva Colaboración
        </button>
      </div>

      {/* KPIs */}
      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="shadow-pop-xs rounded-[16px] border-[1.8px] border-[#18181B] bg-[#FFF3B0] px-4 py-3">
          <div className="text-[11px] font-bold text-[#52525B]">Confirmadas / Producción</div>
          <div className="tabular-nums text-2xl font-extrabold text-[#18181B]">{activeCollabs}</div>
        </div>
        <div className="shadow-pop-xs rounded-[16px] border-[1.8px] border-[#18181B] bg-[#ECFF9E] px-4 py-3">
          <div className="text-[11px] font-bold text-[#52525B]">Valor total campañas</div>
          <div className="tabular-nums text-2xl font-extrabold text-[#18181B]">
            {formatCurrency(totalValue)}
          </div>
        </div>
        <div className="shadow-pop-xs rounded-[16px] border-[1.8px] border-[#18181B] bg-[#E7F7FE] px-4 py-3">
          <div className="text-[11px] font-bold text-[#52525B]">Publicadas</div>
          <div className="tabular-nums text-2xl font-extrabold text-[#18181B]">
            {publishedCount}
          </div>
        </div>
      </div>

      {/* Add Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="shadow-pop-sm mb-5 grid grid-cols-1 gap-3 rounded-[20px] border-2 border-[#18181B] bg-[#E7F7FE] p-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <input
            type="text"
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            placeholder="Marca / Agencia *"
            required
            className="rounded-xl border-[1.6px] border-[#18181B] bg-white px-3 py-2 text-xs font-medium outline-none"
          />
          <select
            value={type}
            onChange={(e) => setType(e.target.value as CollabType)}
            aria-label="Tipo de colaboración"
            className="rounded-xl border-[1.6px] border-[#18181B] bg-white px-3 py-2 text-xs font-bold outline-none"
          >
            {COLLAB_TYPE_OPTIONS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            aria-label="Plataforma principal"
            className="rounded-xl border-[1.6px] border-[#18181B] bg-white px-3 py-2 text-xs font-bold outline-none"
          >
            {PLATFORMS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.emoji} {p.label}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={deliverables}
            onChange={(e) => setDeliverables(e.target.value)}
            placeholder="Entregables (ej. 1 Reel + 3 Stories)"
            className="rounded-xl border-[1.6px] border-[#18181B] bg-white px-3 py-2 text-xs font-medium outline-none"
          />
          <input
            type="number"
            min="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Pago ($) · 0 si es intercambio"
            className="tabular-nums rounded-xl border-[1.6px] border-[#18181B] bg-white px-3 py-2 text-xs font-medium outline-none"
          />
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as CollabStatus)}
            aria-label="Estado de la colaboración"
            className="rounded-xl border-[1.6px] border-[#18181B] bg-white px-3 py-2 text-xs font-bold outline-none"
          >
            {COLLAB_STATUS_OPTIONS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            aria-label="Fecha límite"
            className="tabular-nums rounded-xl border-[1.6px] border-[#18181B] bg-white px-3 py-2 text-xs font-medium outline-none"
          />
          <input
            type="text"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder="Contacto (@IG / Email)"
            className="rounded-xl border-[1.6px] border-[#18181B] bg-white px-3 py-2 text-xs font-medium outline-none"
          />
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Notas o requisitos del brief"
            className="rounded-xl border-[1.6px] border-[#18181B] bg-white px-3 py-2 text-xs font-medium outline-none sm:col-span-2 lg:col-span-4"
          />
          <div className="flex justify-end gap-2 sm:col-span-2 lg:col-span-4">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-full border-[1.6px] border-[#18181B] bg-white px-4 py-1.5 text-xs font-bold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn-pop shadow-pop-xs rounded-full border-[1.6px] border-[#18181B] bg-[#D9F95F] px-4 py-1.5 text-xs font-bold cursor-pointer"
            >
              Guardar Colaboración
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative flex min-w-[210px] flex-1 items-center sm:max-w-[280px]">
          <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#71717A]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar marca o entregable..."
            aria-label="Buscar colaboración"
            className="w-full rounded-lg border-[1.6px] border-[#D4D4D8] bg-white py-1.5 pr-3 pl-8 text-xs font-medium outline-none focus:border-[#18181B]"
          />
        </div>
        <button
          type="button"
          onClick={() => setStatusFilter('all')}
          className={`rounded-lg border-[1.5px] px-3 py-1 text-xs font-bold whitespace-nowrap cursor-pointer ${
            statusFilter === 'all'
              ? 'border-[#18181B] bg-[#18181B] text-white'
              : 'border-[#D4D4D8] bg-white text-[#18181B]'
          }`}
        >
          Todas
        </button>
        {COLLAB_STATUS_OPTIONS.map((o) => (
          <button
            key={o.id}
            type="button"
            onClick={() => setStatusFilter(o.id)}
            className={`rounded-lg border-[1.5px] px-3 py-1 text-xs font-bold whitespace-nowrap cursor-pointer ${
              statusFilter === o.id
                ? 'border-[#18181B] bg-[#18181B] text-white'
                : 'border-[#D4D4D8] bg-white text-[#18181B]'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>

      {/* Horizontal Table */}
      <div className="shadow-pop-sm overflow-x-auto rounded-[20px] border-2 border-[#18181B] bg-white">
        <table className="w-full min-w-[920px] border-collapse text-left">
          <thead>
            <tr className="border-b-2 border-[#18181B] bg-[#FAFAFC] text-[11px] font-extrabold text-[#52525B] uppercase">
              <th className="px-4 py-3">Marca</th>
              <th className="w-[130px] px-2 py-3 text-center">Tipo</th>
              <th className="w-[120px] px-2 py-3 text-center">Canal</th>
              <th className="px-3 py-3">Entregables</th>
              <th className="px-3 py-3 text-right">Pago</th>
              <th className="w-[130px] px-2 py-3 text-center">Estado</th>
              <th className="w-[135px] px-2 py-3 text-center">Fecha</th>
              <th className="px-2 py-3 text-center">Acción</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E4E7]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-xs text-[#52525B]">
                  No hay colaboraciones con este filtro. Haz clic en{' '}
                  <strong>Nueva Colaboración</strong> para agregar una.
                </td>
              </tr>
            ) : (
              filtered.map((col) => {
                const tMeta =
                  COLLAB_TYPE_OPTIONS.find((o) => o.id === col.type) ?? COLLAB_TYPE_OPTIONS[0];
                const sMeta =
                  COLLAB_STATUS_OPTIONS.find((o) => o.id === col.status) ??
                  COLLAB_STATUS_OPTIONS[0];
                const plat = getPlatform(col.platform);

                return (
                  <tr key={col.id} className="hover:bg-[#FAFAFA]">
                    <td className="px-4 py-2.5">
                      <div className="text-sm font-extrabold text-[#18181B]">{col.brand}</div>
                      {col.contact && (
                        <div className="text-xs text-[#52525B]">{col.contact}</div>
                      )}
                      {col.notes && (
                        <div className="max-w-[220px] truncate text-[11px] text-[#71717A]">
                          {col.notes}
                        </div>
                      )}
                    </td>
                    <td className="p-0">
                      <select
                        value={col.type}
                        onChange={(e) =>
                          onUpdateCollab(col.id, { type: e.target.value as CollabType })
                        }
                        aria-label={`Tipo de ${col.brand}`}
                        className="h-11 w-full cursor-pointer text-center text-xs font-bold outline-none"
                        style={{ backgroundColor: tMeta.bg, color: tMeta.text }}
                      >
                        {COLLAB_TYPE_OPTIONS.map((o) => (
                          <option key={o.id} value={o.id} className="bg-white text-[#18181B]">
                            {o.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="p-0 pl-[2px]">
                      <select
                        value={col.platform}
                        onChange={(e) =>
                          onUpdateCollab(col.id, { platform: e.target.value })
                        }
                        aria-label={`Canal de ${col.brand}`}
                        className="h-11 w-full cursor-pointer text-center text-xs font-bold outline-none"
                        style={{
                          backgroundColor: plat ? plat.solidBg : '#9CA3AF',
                          color: plat ? plat.solidText : '#FFFFFF',
                        }}
                      >
                        {PLATFORMS.map((p) => (
                          <option key={p.id} value={p.id} className="bg-white text-[#18181B]">
                            {p.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-2.5 text-xs font-semibold text-[#18181B]">
                      {col.deliverables || '—'}
                    </td>
                    <td className="tabular-nums px-3 py-2.5 text-right text-sm font-extrabold text-[#18181B]">
                      {col.amount > 0 ? formatCurrency(col.amount) : 'PR'}
                    </td>
                    <td className="p-0">
                      <select
                        value={col.status}
                        onChange={(e) =>
                          onUpdateCollab(col.id, { status: e.target.value as CollabStatus })
                        }
                        aria-label={`Estado de ${col.brand}`}
                        className="h-11 w-full cursor-pointer text-center text-xs font-bold outline-none"
                        style={{ backgroundColor: sMeta.bg, color: sMeta.text }}
                      >
                        {COLLAB_STATUS_OPTIONS.map((o) => (
                          <option key={o.id} value={o.id} className="bg-white text-[#18181B]">
                            {o.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-2 py-2 text-center">
                      <input
                        type="date"
                        value={col.dueDate}
                        onChange={(e) => onUpdateCollab(col.id, { dueDate: e.target.value })}
                        aria-label={`Fecha de ${col.brand}`}
                        className="tabular-nums rounded border border-transparent bg-transparent px-1 py-0.5 text-xs font-semibold text-[#18181B] outline-none hover:border-[#D4D4D8] cursor-pointer"
                      />
                    </td>
                    <td className="px-2 py-2 text-center">
                      <button
                        type="button"
                        onClick={() => onDeleteCollab(col.id)}
                        aria-label={`Eliminar ${col.brand}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#18181B] bg-white text-[#18181B] cursor-pointer hover:bg-[#FECDD3]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
