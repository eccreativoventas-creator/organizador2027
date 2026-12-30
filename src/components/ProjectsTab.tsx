import { useState, type DragEvent, type FormEvent } from 'react';
import { ArrowUpRight, Plus, Trash2 } from 'lucide-react';
import {
  type PriorityLevel,
  type ProjectLeadRecord,
  type ProjectStage,
  formatCurrency,
  uid,
} from '../types/planner';

interface ProjectsTabProps {
  projects: ProjectLeadRecord[];
  onAddProject: (project: ProjectLeadRecord) => void;
  onUpdateProject: (id: string, patch: Partial<ProjectLeadRecord>) => void;
  onDeleteProject: (id: string) => void;
  onConvertProject: (project: ProjectLeadRecord) => void;
}

const COLUMNS: { stage: ProjectStage; label: string; headerBg: string; emptyText: string }[] = [
  {
    stage: 'futuro_cliente',
    label: 'Futuros clientes',
    headerBg: 'bg-[#BCE7FA]',
    emptyText: 'Agrega marcas que planeas cerrar como clientes.',
  },
  {
    stage: 'prospecto',
    label: 'Prospectos',
    headerBg: 'bg-[#FFF3B0]',
    emptyText: 'Anota contactos en conversación o cotización.',
  },
  {
    stage: 'futura_colaboracion',
    label: 'Futuras colaboraciones',
    headerBg: 'bg-[#FFD6E8]',
    emptyText: 'Guarda ideas o marcas para futuras campañas.',
  },
];

const PRIORITY_STYLE: Record<PriorityLevel, { label: string; bg: string; text: string }> = {
  alta: { label: 'Alta', bg: '#E2445C', text: '#FFFFFF' },
  media: { label: 'Media', bg: '#FDAB3D', text: '#18181B' },
  baja: { label: 'Baja', bg: '#00C875', text: '#FFFFFF' },
};

export default function ProjectsTab({
  projects,
  onAddProject,
  onUpdateProject,
  onDeleteProject,
  onConvertProject,
}: ProjectsTabProps) {
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [stage, setStage] = useState<ProjectStage>('futuro_cliente');
  const [priority, setPriority] = useState<PriorityLevel>('media');
  const [estimatedValue, setEstimatedValue] = useState('');
  const [contact, setContact] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [notes, setNotes] = useState('');
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<ProjectStage | null>(null);

  const totalPipeline = projects.reduce((sum, p) => sum + Number(p.estimatedValue || 0), 0);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddProject({
      id: uid(),
      title: title.trim(),
      stage,
      priority,
      estimatedValue: parseFloat(estimatedValue) || 0,
      contact: contact.trim(),
      targetDate,
      notes: notes.trim(),
    });
    setTitle('');
    setEstimatedValue('');
    setContact('');
    setTargetDate('');
    setNotes('');
    setShowForm(false);
  };

  const handleDragStart = (e: DragEvent<HTMLElement>, id: string) => {
    setDraggedId(id);
    e.dataTransfer.setData('text/plain', id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDrop = (e: DragEvent<HTMLElement>, targetStage: ProjectStage) => {
    e.preventDefault();
    const id = draggedId || e.dataTransfer.getData('text/plain');
    setDragOverStage(null);
    setDraggedId(null);
    if (id) onUpdateProject(id, { stage: targetStage });
  };

  return (
    <div className="animate-panel-in">
      {/* Header */}
      <div className="shadow-pop-sm mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[20px] border-2 border-[#18181B] bg-[#F4ECFF] px-5 py-4">
        <div>
          <h2 className="font-serif-editorial text-2xl font-extrabold text-[#18181B]">
            Proyectos &{' '}
            <span className="inline-block rounded-[10px] bg-white px-2.5">Oportunidades</span>
          </h2>
          <p className="mt-1 text-sm font-medium text-[#52525B]">
            Organiza futuros clientes, prospectos y futuras colaboraciones. Potencial estimado:{' '}
            <strong className="tabular-nums text-[#18181B]">
              {formatCurrency(totalPipeline)}
            </strong>
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="btn-pop shadow-pop-sm inline-flex items-center gap-1.5 rounded-full border-[1.8px] border-[#18181B] bg-[#FF4791] px-4 py-2 text-sm font-bold text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Nuevo Proyecto
        </button>
      </div>

      {/* Add Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="shadow-pop-sm mb-5 grid grid-cols-1 gap-3 rounded-[20px] border-2 border-[#18181B] bg-[#FFF8D6] p-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Proyecto o marca *"
            required
            className="rounded-xl border-[1.6px] border-[#18181B] bg-white px-3 py-2 text-xs font-medium outline-none"
          />
          <select
            value={stage}
            onChange={(e) => setStage(e.target.value as ProjectStage)}
            aria-label="Categoría del proyecto"
            className="rounded-xl border-[1.6px] border-[#18181B] bg-white px-3 py-2 text-xs font-bold outline-none"
          >
            {COLUMNS.map((c) => (
              <option key={c.stage} value={c.stage}>
                {c.label}
              </option>
            ))}
          </select>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as PriorityLevel)}
            aria-label="Prioridad"
            className="rounded-xl border-[1.6px] border-[#18181B] bg-white px-3 py-2 text-xs font-bold outline-none"
          >
            <option value="alta">Prioridad Alta</option>
            <option value="media">Prioridad Media</option>
            <option value="baja">Prioridad Baja</option>
          </select>
          <input
            type="number"
            min="0"
            value={estimatedValue}
            onChange={(e) => setEstimatedValue(e.target.value)}
            placeholder="Valor estimado ($)"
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
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            aria-label="Fecha objetivo"
            className="tabular-nums rounded-xl border-[1.6px] border-[#18181B] bg-white px-3 py-2 text-xs font-medium outline-none"
          />
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Siguiente paso o notas"
            className="rounded-xl border-[1.6px] border-[#18181B] bg-white px-3 py-2 text-xs font-medium outline-none sm:col-span-2"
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
              Guardar Proyecto
            </button>
          </div>
        </form>
      )}

      {/* Always-Horizontal 3-Column Board */}
      <div className="overflow-x-auto pb-2">
        <div className="grid min-w-[700px] grid-cols-3 items-stretch gap-3.5">
          {COLUMNS.map((col) => {
            const colItems = projects.filter((p) => p.stage === col.stage);
            const isOver = dragOverStage === col.stage;
            const colValue = colItems.reduce((sum, p) => sum + Number(p.estimatedValue || 0), 0);

            return (
              <section
                key={col.stage}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragOverStage !== col.stage) setDragOverStage(col.stage);
                }}
                onDragLeave={() =>
                  setDragOverStage((curr) => (curr === col.stage ? null : curr))
                }
                onDrop={(e) => handleDrop(e, col.stage)}
                className={`shadow-pop-sm flex min-h-[340px] flex-col rounded-[22px] border-2 border-[#18181B] p-3 transition-colors ${
                  isOver ? 'border-dashed bg-[#FFF3B0]/70' : 'bg-white'
                }`}
              >
                <div
                  className={`mb-3 flex items-center justify-between gap-2 rounded-[14px] border-[1.5px] border-[#18181B] px-3 py-2 text-xs font-extrabold text-[#18181B] sm:text-sm ${col.headerBg}`}
                >
                  <span className="truncate">{col.label}</span>
                  <span className="tabular-nums shrink-0 rounded-full border-[1.5px] border-[#18181B] bg-white px-2 py-0.5 text-[11px] font-extrabold">
                    {colItems.length}
                  </span>
                </div>

                {colValue > 0 && (
                  <div className="tabular-nums mb-2 px-1 text-[11px] font-bold text-[#52525B]">
                    Estimado: {formatCurrency(colValue)}
                  </div>
                )}

                <div className="flex flex-1 flex-col gap-2.5">
                  {colItems.length === 0 ? (
                    <div className="flex flex-1 items-center justify-center rounded-[14px] border-[1.5px] border-dashed border-[#D4D4D8] px-3 py-6 text-center text-xs text-[#71717A]">
                      {col.emptyText}
                    </div>
                  ) : (
                    colItems.map((proj) => {
                      const pStyle = PRIORITY_STYLE[proj.priority];
                      const isDragging = draggedId === proj.id;
                      const convertLabel =
                        proj.stage === 'futura_colaboracion'
                          ? 'A Colaboración'
                          : 'A Cliente';

                      return (
                        <article
                          key={proj.id}
                          draggable
                          onDragStart={(e) => handleDragStart(e, proj.id)}
                          onDragEnd={() => {
                            setDraggedId(null);
                            setDragOverStage(null);
                          }}
                          className={`shadow-pop-xs cursor-grab rounded-2xl border-[1.8px] border-[#18181B] bg-white p-3 transition-transform duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 active:cursor-grabbing ${
                            isDragging ? 'rotate-1 opacity-55' : ''
                          }`}
                        >
                          <div className="mb-1.5 flex items-center justify-between gap-1.5">
                            <select
                              value={proj.priority}
                              onChange={(e) =>
                                onUpdateProject(proj.id, {
                                  priority: e.target.value as PriorityLevel,
                                })
                              }
                              aria-label={`Prioridad de ${proj.title}`}
                              className="rounded-md px-2 py-0.5 text-[10px] font-extrabold outline-none cursor-pointer"
                              style={{ backgroundColor: pStyle.bg, color: pStyle.text }}
                            >
                              <option value="alta" className="bg-white text-[#18181B]">
                                Alta
                              </option>
                              <option value="media" className="bg-white text-[#18181B]">
                                Media
                              </option>
                              <option value="baja" className="bg-white text-[#18181B]">
                                Baja
                              </option>
                            </select>
                            {proj.estimatedValue > 0 && (
                              <span className="tabular-nums text-[11px] font-extrabold text-[#18181B]">
                                {formatCurrency(proj.estimatedValue)}
                              </span>
                            )}
                          </div>

                          <h3 className="text-sm leading-snug font-extrabold text-[#18181B]">
                            {proj.title}
                          </h3>

                          {(proj.contact || proj.targetDate) && (
                            <div className="tabular-nums mt-1 text-[11px] font-medium text-[#52525B]">
                              {proj.contact}
                              {proj.contact && proj.targetDate ? ' · ' : ''}
                              {proj.targetDate}
                            </div>
                          )}

                          {proj.notes && (
                            <p className="mt-1 text-xs leading-relaxed text-[#52525B]">
                              {proj.notes}
                            </p>
                          )}

                          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5 border-t border-dashed border-[#D4D4D8] pt-2">
                            <button
                              type="button"
                              onClick={() => onConvertProject(proj)}
                              className="btn-pop shadow-pop-xs inline-flex items-center gap-1 rounded-full border-[1.4px] border-[#18181B] bg-[#D9F95F] px-2.5 py-0.5 text-[10px] font-extrabold text-[#18181B] whitespace-nowrap cursor-pointer"
                            >
                              {convertLabel}
                              <ArrowUpRight className="h-3 w-3" />
                            </button>

                            <button
                              type="button"
                              onClick={() => onDeleteProject(proj.id)}
                              aria-label={`Eliminar ${proj.title}`}
                              className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[#18181B] bg-white text-[#18181B] cursor-pointer hover:bg-[#FECDD3]"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setStage(col.stage);
                    setShowForm(true);
                  }}
                  className="mt-3 inline-flex w-full items-center justify-center gap-1 rounded-xl border-[1.4px] border-dashed border-[#A1A1AA] py-1.5 text-xs font-bold text-[#52525B] cursor-pointer hover:border-[#18181B] hover:bg-[#FAFAFA] hover:text-[#18181B]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Agregar aquí
                </button>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
