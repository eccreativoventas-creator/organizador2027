import { useMemo, useState, type FormEvent } from 'react';
import { Plus, Search, Trash2 } from 'lucide-react';
import {
  type ClientRecord,
  type ClientStatus,
  formatCurrency,
  uid,
} from '../types/planner';

interface ClientsTabProps {
  clients: ClientRecord[];
  onAddClient: (client: ClientRecord) => void;
  onUpdateClient: (id: string, patch: Partial<ClientRecord>) => void;
  onDeleteClient: (id: string) => void;
}

const CLIENT_STATUS_OPTIONS: { id: ClientStatus; label: string; bg: string; text: string }[] = [
  { id: 'activo', label: 'Activo', bg: '#00C875', text: '#FFFFFF' },
  { id: 'pausa', label: 'En pausa', bg: '#FDAB3D', text: '#18181B' },
  { id: 'finalizado', label: 'Finalizado', bg: '#9CA3AF', text: '#FFFFFF' },
];

export default function ClientsTab({
  clients,
  onAddClient,
  onUpdateClient,
  onDeleteClient,
}: ClientsTabProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ClientStatus>('all');
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [service, setService] = useState('');
  const [contact, setContact] = useState('');
  const [budget, setBudget] = useState('');
  const [status, setStatus] = useState<ClientStatus>('activo');
  const [nextDate, setNextDate] = useState('');
  const [notes, setNotes] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients
      .filter((c) => statusFilter === 'all' || c.status === statusFilter)
      .filter((c) => {
        if (!q) return true;
        return (
          c.name.toLowerCase().includes(q) ||
          c.brand.toLowerCase().includes(q) ||
          c.service.toLowerCase().includes(q) ||
          c.contact.toLowerCase().includes(q)
        );
      });
  }, [clients, search, statusFilter]);

  const activeCount = clients.filter((c) => c.status === 'activo').length;
  const activeBudget = clients
    .filter((c) => c.status === 'activo')
    .reduce((sum, c) => sum + Number(c.budget || 0), 0);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!brand.trim() && !name.trim()) return;
    onAddClient({
      id: uid(),
      name: name.trim() || brand.trim(),
      brand: brand.trim() || name.trim(),
      service: service.trim(),
      contact: contact.trim(),
      budget: parseFloat(budget) || 0,
      status,
      nextDate,
      notes: notes.trim(),
    });
    setName('');
    setBrand('');
    setService('');
    setContact('');
    setBudget('');
    setStatus('activo');
    setNextDate('');
    setNotes('');
    setShowForm(false);
  };

  return (
    <div className="animate-panel-in">
      {/* Header */}
      <div className="shadow-pop-sm mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[20px] border-2 border-[#18181B] bg-[#E7F7FE] px-5 py-4">
        <div>
          <h2 className="font-serif-editorial text-2xl font-extrabold text-[#18181B]">
            Directorio de{' '}
            <span className="inline-block rounded-[10px] bg-[#D9F95F] px-2.5">Clientes</span>
          </h2>
          <p className="mt-1 text-sm font-medium text-[#52525B]">
            Lleva el control de tus clientes activos, servicios, presupuestos y próximas entregas.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="btn-pop shadow-pop-sm inline-flex items-center gap-1.5 rounded-full border-[1.8px] border-[#18181B] bg-[#FF4791] px-4 py-2 text-sm font-bold text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Nuevo Cliente
        </button>
      </div>

      {/* KPIs */}
      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="shadow-pop-xs rounded-[16px] border-[1.8px] border-[#18181B] bg-white px-4 py-3">
          <div className="text-[11px] font-bold text-[#52525B]">Total clientes</div>
          <div className="tabular-nums text-2xl font-extrabold text-[#18181B]">
            {clients.length}
          </div>
        </div>
        <div className="shadow-pop-xs rounded-[16px] border-[1.8px] border-[#18181B] bg-[#ECFF9E] px-4 py-3">
          <div className="text-[11px] font-bold text-[#52525B]">Clientes activos</div>
          <div className="tabular-nums text-2xl font-extrabold text-[#18181B]">{activeCount}</div>
        </div>
        <div className="shadow-pop-xs rounded-[16px] border-[1.8px] border-[#18181B] bg-[#FFF0F6] px-4 py-3">
          <div className="text-[11px] font-bold text-[#52525B]">Valor cartera activa</div>
          <div className="tabular-nums text-2xl font-extrabold text-[#18181B]">
            {formatCurrency(activeBudget)}
          </div>
        </div>
      </div>

      {/* New Client Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="shadow-pop-sm mb-5 grid grid-cols-1 gap-3 rounded-[20px] border-2 border-[#18181B] bg-[#FFF0F6] p-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <input
            type="text"
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            placeholder="Marca / Empresa *"
            required
            className="rounded-xl border-[1.6px] border-[#18181B] bg-white px-3 py-2 text-xs font-medium outline-none"
          />
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nombre de contacto"
            className="rounded-xl border-[1.6px] border-[#18181B] bg-white px-3 py-2 text-xs font-medium outline-none"
          />
          <input
            type="text"
            value={service}
            onChange={(e) => setService(e.target.value)}
            placeholder="Servicio / Paquete"
            className="rounded-xl border-[1.6px] border-[#18181B] bg-white px-3 py-2 text-xs font-medium outline-none"
          />
          <input
            type="text"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder="Email, WhatsApp o @IG"
            className="rounded-xl border-[1.6px] border-[#18181B] bg-white px-3 py-2 text-xs font-medium outline-none"
          />
          <input
            type="number"
            min="0"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            placeholder="Presupuesto ($)"
            className="tabular-nums rounded-xl border-[1.6px] border-[#18181B] bg-white px-3 py-2 text-xs font-medium outline-none"
          />
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as ClientStatus)}
            aria-label="Estado del cliente"
            className="rounded-xl border-[1.6px] border-[#18181B] bg-white px-3 py-2 text-xs font-bold outline-none"
          >
            {CLIENT_STATUS_OPTIONS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={nextDate}
            onChange={(e) => setNextDate(e.target.value)}
            aria-label="Próxima entrega"
            className="tabular-nums rounded-xl border-[1.6px] border-[#18181B] bg-white px-3 py-2 text-xs font-medium outline-none"
          />
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Notas rápidas"
            className="rounded-xl border-[1.6px] border-[#18181B] bg-white px-3 py-2 text-xs font-medium outline-none"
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
              Guardar Cliente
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
            placeholder="Buscar cliente o marca..."
            aria-label="Buscar cliente"
            className="w-full rounded-lg border-[1.6px] border-[#D4D4D8] bg-white py-1.5 pr-3 pl-8 text-xs font-medium outline-none focus:border-[#18181B]"
          />
        </div>
        {(['all', 'activo', 'pausa', 'finalizado'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`rounded-lg border-[1.5px] px-3 py-1 text-xs font-bold whitespace-nowrap cursor-pointer ${
              statusFilter === st
                ? 'border-[#18181B] bg-[#18181B] text-white'
                : 'border-[#D4D4D8] bg-white text-[#18181B]'
            }`}
          >
            {st === 'all'
              ? 'Todos'
              : CLIENT_STATUS_OPTIONS.find((o) => o.id === st)?.label ?? st}
          </button>
        ))}
      </div>

      {/* Horizontal Table */}
      <div className="shadow-pop-sm overflow-x-auto rounded-[20px] border-2 border-[#18181B] bg-white">
        <table className="w-full min-w-[880px] border-collapse text-left">
          <thead>
            <tr className="border-b-2 border-[#18181B] bg-[#FAFAFC] text-[11px] font-extrabold text-[#52525B] uppercase">
              <th className="px-4 py-3">Marca / Cliente</th>
              <th className="px-3 py-3">Servicio</th>
              <th className="px-3 py-3">Contacto</th>
              <th className="px-3 py-3 text-right">Presupuesto</th>
              <th className="w-[130px] px-2 py-3 text-center">Estado</th>
              <th className="w-[140px] px-3 py-3 text-center">Próx. entrega</th>
              <th className="px-3 py-3 text-center">Acción</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E4E7]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-xs text-[#52525B]">
                  No hay clientes registrados con este filtro. Haz clic en{' '}
                  <strong>Nuevo Cliente</strong> para agregar uno.
                </td>
              </tr>
            ) : (
              filtered.map((client) => {
                const stMeta =
                  CLIENT_STATUS_OPTIONS.find((o) => o.id === client.status) ??
                  CLIENT_STATUS_OPTIONS[0];
                return (
                  <tr key={client.id} className="hover:bg-[#FAFAFA]">
                    <td className="px-4 py-2.5">
                      <div className="text-sm font-extrabold text-[#18181B]">{client.brand}</div>
                      <div className="text-xs text-[#52525B]">{client.name}</div>
                      {client.notes && (
                        <div className="max-w-[240px] truncate text-[11px] text-[#71717A]">
                          {client.notes}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-xs font-semibold text-[#18181B]">
                      {client.service || '—'}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-[#52525B]">
                      {client.contact || '—'}
                    </td>
                    <td className="tabular-nums px-3 py-2.5 text-right text-sm font-extrabold text-[#18181B]">
                      {formatCurrency(client.budget)}
                    </td>
                    <td className="p-0">
                      <select
                        value={client.status}
                        onChange={(e) =>
                          onUpdateClient(client.id, { status: e.target.value as ClientStatus })
                        }
                        aria-label={`Estado de ${client.brand}`}
                        className="h-11 w-full cursor-pointer text-center text-xs font-bold outline-none"
                        style={{ backgroundColor: stMeta.bg, color: stMeta.text }}
                      >
                        {CLIENT_STATUS_OPTIONS.map((o) => (
                          <option key={o.id} value={o.id} className="bg-white text-[#18181B]">
                            {o.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-2 py-2 text-center">
                      <input
                        type="date"
                        value={client.nextDate}
                        onChange={(e) =>
                          onUpdateClient(client.id, { nextDate: e.target.value })
                        }
                        aria-label={`Próxima entrega de ${client.brand}`}
                        className="tabular-nums rounded border border-transparent bg-transparent px-1 py-0.5 text-xs font-semibold text-[#18181B] outline-none hover:border-[#D4D4D8] cursor-pointer"
                      />
                    </td>
                    <td className="px-2 py-2 text-center">
                      <button
                        type="button"
                        onClick={() => onDeleteClient(client.id)}
                        aria-label={`Eliminar ${client.brand}`}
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
