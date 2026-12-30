import { useState, type FormEvent } from 'react';
import { ExternalLink, Plus, Trash2 } from 'lucide-react';
import {
  CONTENT_LINK_TAGS,
  DRIVE_TAGS,
  type ResourceItem,
  type ResourceKind,
  sanitizeUrl,
} from '../types/planner';

interface LinksTabProps {
  resources: ResourceItem[];
  onAddResource: (item: Omit<ResourceItem, 'id'>) => void;
  onDeleteResource: (id: string) => void;
}

export default function LinksTab({ resources, onAddResource, onDeleteResource }: LinksTabProps) {
  const [driveName, setDriveName] = useState('');
  const [driveTag, setDriveTag] = useState<string>(DRIVE_TAGS[0]);
  const [driveUrl, setDriveUrl] = useState('');

  const [linkName, setLinkName] = useState('');
  const [linkTag, setLinkTag] = useState<string>(CONTENT_LINK_TAGS[0]);
  const [linkUrl, setLinkUrl] = useState('');

  const drives = resources.filter((r) => r.kind === 'drive');
  const contents = resources.filter((r) => r.kind === 'content');

  const handleAdd = (e: FormEvent, kind: ResourceKind) => {
    e.preventDefault();
    if (kind === 'drive') {
      const cleanName = driveName.trim();
      const cleanUrl = sanitizeUrl(driveUrl);
      if (!cleanName || !cleanUrl) return;
      onAddResource({ kind, name: cleanName, tag: driveTag, url: cleanUrl });
      setDriveName('');
      setDriveUrl('');
    } else {
      const cleanName = linkName.trim();
      const cleanUrl = sanitizeUrl(linkUrl);
      if (!cleanName || !cleanUrl) return;
      onAddResource({ kind, name: cleanName, tag: linkTag, url: cleanUrl });
      setLinkName('');
      setLinkUrl('');
    }
  };

  const renderCard = (r: ResourceItem, iconBg: string) => {
    const emoji = r.tag.split(' ')[0] || '🔗';
    return (
      <div
        key={r.id}
        className="shadow-pop-sm flex items-center justify-between gap-2.5 rounded-2xl border-[1.8px] border-[#18181B] bg-white px-3.5 py-2.5 transition-transform duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5"
      >
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-[#18181B] text-lg ${iconBg}`}
          >
            {emoji}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-extrabold text-[#18181B]">{r.name}</div>
            <div className="truncate text-xs text-[#52525B]">
              {r.tag} · {r.url}
            </div>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <a
            href={r.url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-pop shadow-pop-xs inline-flex items-center gap-1 rounded-full border-[1.6px] border-[#18181B] bg-[#D9F95F] px-3 py-1 text-xs font-bold text-[#18181B] no-underline whitespace-nowrap"
          >
            Abrir
            <ExternalLink className="h-3 w-3" />
          </a>
          <button
            type="button"
            onClick={() => onDeleteResource(r.id)}
            aria-label="Eliminar enlace"
            className="inline-flex h-7 w-7 items-center justify-center rounded-[7px] border-[1.2px] border-[#18181B] bg-white cursor-pointer hover:bg-[#FECDD3]"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="animate-panel-in grid grid-cols-1 gap-5 lg:grid-cols-2">
      <div className="shadow-pop-sm rounded-[22px] border-2 border-[#18181B] bg-[#E7F7FE] p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-serif-editorial text-2xl font-extrabold text-[#18181B]">
            📁 Carpetas de Drive
          </h2>
          <span className="text-xs font-bold text-[#52525B]">Acceso directo</span>
        </div>

        <form onSubmit={(e) => handleAdd(e, 'drive')} className="mb-4 flex flex-col gap-2">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input
              type="text"
              value={driveName}
              onChange={(e) => setDriveName(e.target.value)}
              placeholder="Nombre (ej. Fotos RAW)"
              required
              className="w-full rounded-xl border-[1.8px] border-[#18181B] bg-white px-3 py-2 text-sm text-[#18181B] outline-none"
            />
            <select
              value={driveTag}
              onChange={(e) => setDriveTag(e.target.value)}
              aria-label="Categoría de carpeta"
              className="w-full rounded-xl border-[1.8px] border-[#18181B] bg-white px-2.5 py-2 text-sm font-medium text-[#18181B] outline-none"
            >
              {DRIVE_TAGS.map((tag) => (
                <option key={tag} value={tag}>
                  {tag}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-2">
            <input
              type="url"
              value={driveUrl}
              onChange={(e) => setDriveUrl(e.target.value)}
              placeholder="https://drive.google.com/drive/folders/..."
              required
              className="min-w-0 flex-1 rounded-xl border-[1.8px] border-[#18181B] bg-white px-3 py-2 text-sm text-[#18181B] outline-none"
            />
            <button
              type="submit"
              className="btn-pop shadow-pop-sm inline-flex items-center gap-1 rounded-full border-[1.8px] border-[#18181B] bg-[#D9F95F] px-4 py-2 text-sm font-bold text-[#18181B] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Agregar
            </button>
          </div>
        </form>

        <div className="flex flex-col gap-2.5">
          {drives.length === 0 ? (
            <div className="rounded-[14px] border-[1.5px] border-dashed border-[#A1A1AA] bg-white/70 px-3 py-6 text-center text-xs text-[#52525B]">
              Agrega tus carpetas de Google Drive arriba.
            </div>
          ) : (
            drives.map((r) => renderCard(r, 'bg-[#BCE7FA]'))
          )}
        </div>
      </div>

      <div className="shadow-pop-sm rounded-[22px] border-2 border-[#18181B] bg-[#FFF0F6] p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-serif-editorial text-2xl font-extrabold text-[#18181B]">
            🔗 Enlaces de Contenido
          </h2>
          <span className="text-xs font-bold text-[#52525B]">Inspiración & Creación</span>
        </div>

        <form onSubmit={(e) => handleAdd(e, 'content')} className="mb-4 flex flex-col gap-2">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input
              type="text"
              value={linkName}
              onChange={(e) => setLinkName(e.target.value)}
              placeholder="Título (ej. Plantilla Canva)"
              required
              className="w-full rounded-xl border-[1.8px] border-[#18181B] bg-white px-3 py-2 text-sm text-[#18181B] outline-none"
            />
            <select
              value={linkTag}
              onChange={(e) => setLinkTag(e.target.value)}
              aria-label="Categoría de enlace"
              className="w-full rounded-xl border-[1.8px] border-[#18181B] bg-white px-2.5 py-2 text-sm font-medium text-[#18181B] outline-none"
            >
              {CONTENT_LINK_TAGS.map((tag) => (
                <option key={tag} value={tag}>
                  {tag}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-2">
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://..."
              required
              className="min-w-0 flex-1 rounded-xl border-[1.8px] border-[#18181B] bg-white px-3 py-2 text-sm text-[#18181B] outline-none"
            />
            <button
              type="submit"
              className="btn-pop shadow-pop-sm inline-flex items-center gap-1 rounded-full border-[1.8px] border-[#18181B] bg-[#FF4791] px-4 py-2 text-sm font-bold text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Agregar
            </button>
          </div>
        </form>

        <div className="flex flex-col gap-2.5">
          {contents.length === 0 ? (
            <div className="rounded-[14px] border-[1.5px] border-dashed border-[#A1A1AA] bg-white/70 px-3 py-6 text-center text-xs text-[#52525B]">
              Agrega enlaces de Canva, audios o inspiración arriba.
            </div>
          ) : (
            contents.map((r) => renderCard(r, 'bg-[#FFD6E8]'))
          )}
        </div>
      </div>
    </div>
  );
}
