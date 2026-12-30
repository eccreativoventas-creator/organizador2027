import { MONTHS, type PlannerTask, type TaskStatus, uid } from '../types/planner';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

export interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

export function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function splitDictatedTasks(raw: string): string[] {
  return raw
    .split(/\b(?:siguiente tarea|nueva tarea|otra tarea)\b|;/i)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function parseVoiceChunk(
  text: string,
  selectedYear: number,
  selectedMonth: number,
  selectedDay: number,
): PlannerTask {
  const lower = text.toLowerCase();

  let type = 'otro';
  if (/\b(foto|fotos|fotograf[ií]a|sesi[oó]n)\b/.test(lower)) type = 'fotografia';
  else if (/\b(edita|editar|edici[oó]n|cortar|montaje)\b/.test(lower)) type = 'edicion';
  else if (/\b(video|reel|reels|tiktok|grabar|grabaci[oó]n)\b/.test(lower)) type = 'video';
  else if (/\b(diseñ|canva|portada|carrusel|gr[aá]fico|flyer)\b/.test(lower)) type = 'diseno';
  else if (/\b(copy|guion|escribir|texto|caption)\b/.test(lower)) type = 'copy';
  else if (/\b(publicar|subir|postear|programar)\b/.test(lower)) type = 'publicacion';

  const platforms: string[] = [];
  if (/\b(instagram|insta|ig)\b/.test(lower)) platforms.push('instagram');
  if (/\b(tiktok|tik tok)\b/.test(lower)) platforms.push('tiktok');
  if (/\b(youtube|shorts|yt)\b/.test(lower)) platforms.push('youtube');
  if (/\b(pinterest|pin)\b/.test(lower)) platforms.push('pinterest');
  if (/\b(facebook|fb)\b/.test(lower)) platforms.push('facebook');
  if (/\b(threads)\b/.test(lower)) platforms.push('threads');

  let status: TaskStatus = 'inicio';
  if (/\b(terminad[ao]|list[ao]|completad[ao])\b/.test(lower)) status = 'terminado';
  else if (/\b(comienzo|en proceso|haciendo|avanzando)\b/.test(lower)) status = 'comienzo';

  let month = selectedMonth;
  MONTHS.forEach((m, idx) => {
    if (lower.includes(m.toLowerCase())) month = idx;
  });

  let startTime = '10:00';
  let endTime = '11:00';
  const hhmm = lower.match(/\b(\d{1,2}):(\d{2})\b/);
  const spokenHour = lower.match(/\b(?:a las|las)?\s*(\d{1,2})\s*(?:de la (mañana|tarde|noche)|am|pm)?\b/);

  if (hhmm) {
    const h = Math.min(23, parseInt(hhmm[1], 10));
    const m = hhmm[2];
    startTime = `${String(h).padStart(2, '0')}:${m}`;
    endTime = `${String(Math.min(23, h + 1)).padStart(2, '0')}:${m}`;
  } else if (
    spokenHour &&
    (lower.includes('mañana') ||
      lower.includes('tarde') ||
      lower.includes('noche') ||
      lower.includes('am') ||
      lower.includes('pm') ||
      lower.includes('a las'))
  ) {
    let h = parseInt(spokenHour[1], 10);
    const period = spokenHour[2] || (lower.includes('pm') ? 'tarde' : '');
    if ((period === 'tarde' || period === 'noche') && h < 12) h += 12;
    if (period === 'mañana' && h === 12) h = 0;
    if (h >= 0 && h <= 23) {
      startTime = `${String(h).padStart(2, '0')}:00`;
      endTime = `${String(Math.min(23, h + 1)).padStart(2, '0')}:00`;
    }
  }

  let day = selectedDay;
  const dayMatch = lower.match(/\b(?:d[ií]a|el)\s+(\d{1,2})\b/);
  if (dayMatch) {
    const parsedDay = parseInt(dayMatch[1], 10);
    if (parsedDay >= 1 && parsedDay <= 31) day = parsedDay;
  }

  return {
    id: uid(),
    title: text.charAt(0).toUpperCase() + text.slice(1),
    type,
    status,
    year: selectedYear,
    month,
    day,
    startTime,
    endTime,
    platforms,
    platformsDone: [],
    notes: 'Creada con dictado por voz 🎙️',
  };
}
