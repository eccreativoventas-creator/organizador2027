import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  AlertCircle,
  Briefcase,
  CalendarDays,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Clock,
  Cloud,
  CloudOff,
  Download,
  FolderOpen,
  Handshake,
  LayoutGrid,
  Loader2,
  LogIn,
  LogOut,
  Menu,
  Mic,
  Plus,
  Table2,
  Upload,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from 'lucide-react';
import {
  FIRESTORE_DATABASE_ID,
  FIREBASE_PROJECT_ID,
  auth,
  googleProvider,
  isQuotaExceededError,
} from './firebase';
import {
  createClientDoc,
  createCollabDoc,
  createIncomeDoc,
  createPreCheckDoc,
  createProjectDoc,
  createResourceDoc,
  createTaskDoc,
  deleteDocById,
  loadOrInitWorkspace,
  migrateStateToCloud,
  resetAllPreChecksCloud,
  sanitizeDocId,
  saveSettingsPatch,
  updateClientDoc,
  updateCollabDoc,
  updateIncomeDoc,
  updatePreCheckDoc,
  updateProjectDoc,
  updateTaskDoc,
} from './services/plannerSync';
import BoardTab from './components/BoardTab';
import CalendarTab from './components/CalendarTab';
import ClientsTab from './components/ClientsTab';
import CollaborationsTab from './components/CollaborationsTab';
import ConfettiCanvas from './components/ConfettiCanvas';
import GeneralBoardTab from './components/GeneralBoardTab';
import IncomeTab from './components/IncomeTab';
import LinksTab from './components/LinksTab';
import PlatformsTab from './components/PlatformsTab';
import PrioritiesTab from './components/PrioritiesTab';
import ProjectsTab from './components/ProjectsTab';
import ScheduleTab from './components/ScheduleTab';
import TaskModal from './components/TaskModal';
import {
  type ClientRecord,
  type CollabRecord,
  type IncomeRecord,
  MONTHS,
  type PlannerState,
  type PlannerTask,
  type ProjectLeadRecord,
  type ResourceItem,
  STORAGE_KEY,
  type TabId,
  type TaskStatus,
  formatCurrency,
  loadInitialState,
  normalizeState,
  uid,
} from './types/planner';
import {
  type SpeechRecognitionInstance,
  getSpeechRecognitionCtor,
  parseVoiceChunk,
  splitDictatedTasks,
} from './utils/voiceParser';

const TABS: { id: TabId; label: string; activeBg: string; icon: LucideIcon }[] = [
  { id: 'board', label: 'Tablero Creativo', activeBg: 'bg-[#FFF0F6]', icon: LayoutGrid },
  { id: 'general', label: 'Tablero General', activeBg: 'bg-[#FFF3B0]', icon: Table2 },
  { id: 'calendar', label: 'Calendario General', activeBg: 'bg-[#E5D4FF]', icon: CalendarDays },
  { id: 'priorities', label: 'Prioridades', activeBg: 'bg-[#FEE2E2]', icon: AlertCircle },
  { id: 'schedule', label: 'Horarios y Días', activeBg: 'bg-[#E7F7FE]', icon: Clock },
  { id: 'platforms', label: 'Plataformas', activeBg: 'bg-[#FFF8D6]', icon: CheckSquare },
  { id: 'clients', label: 'Clientes', activeBg: 'bg-[#E7F7FE]', icon: Users },
  { id: 'collaborations', label: 'Colaboraciones', activeBg: 'bg-[#FFF0F6]', icon: Handshake },
  { id: 'projects', label: 'Proyectos', activeBg: 'bg-[#F4ECFF]', icon: Briefcase },
  { id: 'income', label: 'Ingresos', activeBg: 'bg-[#ECFF9E]', icon: Wallet },
  { id: 'links', label: 'Drive y Enlaces', activeBg: 'bg-[#F4ECFF]', icon: FolderOpen },
];

export default function App() {
  const now = useMemo(() => new Date(), []);
  const [state, setState] = useState<PlannerState>(() => loadInitialState());
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth());
  const [selectedDay, setSelectedDay] = useState(now.getDate());
  const [activeTab, setActiveTab] = useState<TabId>('board');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [voiceDraft, setVoiceDraft] = useState('');
  const [isListening, setIsListening] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [modalPresetTime, setModalPresetTime] = useState<string | undefined>(undefined);
  const [modalPresetDay, setModalPresetDay] = useState<number>(now.getDate());
  const [modalPresetStatus, setModalPresetStatus] = useState<TaskStatus>('inicio');

  const [confettiTrigger, setConfettiTrigger] = useState(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const stickyTimerRef = useRef<number | null>(null);
  const goalTimerRef = useRef<number | null>(null);
  const stateRef = useRef<PlannerState>(state);
  const userRef = useRef<User | null>(null);
  const cloudLoadedRef = useRef(false);

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [cloudLoaded, setCloudLoaded] = useState(false);
  const [syncPhase, setSyncPhase] = useState<'local' | 'loading' | 'saving' | 'saved' | 'error'>('local');
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    cloudLoadedRef.current = cloudLoaded;
  }, [cloudLoaded]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignore stop errors on unmount
        }
      }
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (stickyTimerRef.current) {
        window.clearTimeout(stickyTimerRef.current);
      }
      if (goalTimerRef.current) {
        window.clearTimeout(goalTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setToastMsg(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 2900);
  }, []);

  const runCloudWrite = useCallback(
    (task: (uid: string) => Promise<void>) => {
      const currentUser = userRef.current;
      if (!currentUser || !cloudLoadedRef.current) return;
      setSyncPhase('saving');
      void task(currentUser.uid)
        .then(() => {
          setSyncPhase('saved');
        })
        .catch((err) => {
          setSyncPhase('error');
          if (isQuotaExceededError(err)) {
            showToast(
              `⚠️ Límite diario de base de datos alcanzado. Se reinicia mañana (https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/firestore/databases/${FIRESTORE_DATABASE_ID}/data?openUpgradeDialog=true).`,
            );
          } else {
            showToast('⚠️ No se pudo guardar en la nube. Tu copia local sigue intacta.');
          }
        });
    },
    [showToast],
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setAuthReady(true);
      setUser(nextUser);
      if (!nextUser) {
        setCloudLoaded(false);
        setSyncPhase('local');
        return;
      }

      setSyncPhase('loading');
      void loadOrInitWorkspace(nextUser.uid, stateRef.current)
        .then(({ state: loadedState, migrated }) => {
          setState(loadedState);
          setCloudLoaded(true);
          setSyncPhase('saved');
          showToast(
            migrated
              ? '☁️ Tu progreso actual se guardó en tu cuenta'
              : '☁️ Datos sincronizados desde la nube',
          );
        })
        .catch((err) => {
          setCloudLoaded(false);
          setSyncPhase('error');
          if (isQuotaExceededError(err)) {
            showToast('⚠️ Se alcanzó el límite diario de la base de datos.');
          } else {
            showToast('⚠️ No se pudo cargar tu nube. Verifica tu sesión e intenta de nuevo.');
          }
        });
    });
    return unsubscribe;
  }, [showToast]);

  const handleSignInGoogle = useCallback(async () => {
    if (signingIn) return;
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = typeof err === 'object' && err && 'code' in err ? String((err as { code?: unknown }).code) : '';
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        showToast('⚠️ No se pudo iniciar sesión con Google.');
      }
    } finally {
      setSigningIn(false);
    }
  }, [signingIn, showToast]);

  const handleSignOut = useCallback(async () => {
    try {
      await signOut(auth);
      showToast('Sesión cerrada. Tus datos siguen en este navegador.');
    } catch {
      showToast('⚠️ No se pudo cerrar sesión.');
    }
  }, [showToast]);

  const scheduleStickySave = useCallback(
    (value: string) => {
      if (!userRef.current || !cloudLoadedRef.current) return;
      if (stickyTimerRef.current) window.clearTimeout(stickyTimerRef.current);
      stickyTimerRef.current = window.setTimeout(() => {
        runCloudWrite((ownerUid) => saveSettingsPatch(ownerUid, { stickyNotes: value }));
      }, 1200);
    },
    [runCloudWrite],
  );

  const scheduleGoalSave = useCallback(
    (value: number) => {
      if (!userRef.current || !cloudLoadedRef.current) return;
      if (goalTimerRef.current) window.clearTimeout(goalTimerRef.current);
      goalTimerRef.current = window.setTimeout(() => {
        runCloudWrite((ownerUid) => saveSettingsPatch(ownerUid, { monthlyGoal: value }));
      }, 1200);
    },
    [runCloudWrite],
  );

  const fireConfetti = useCallback(() => {
    setConfettiTrigger((prev) => prev + 1);
  }, []);

  const monthTasks = useMemo(
    () =>
      state.tasks.filter(
        (t) => Number(t.year) === selectedYear && Number(t.month) === selectedMonth,
      ),
    [state.tasks, selectedYear, selectedMonth],
  );

  const kpis = useMemo(() => {
    const safeTasks = Array.isArray(state.tasks) ? state.tasks : [];
    const safeIncomes = Array.isArray(state.incomes) ? state.incomes : [];
    const doneCount = monthTasks.filter((t) => t.status === 'terminado').length;
    const monthIncomes = safeIncomes.filter(
      (i) => Number(i.year) === selectedYear && Number(i.month) === selectedMonth,
    );
    const paid = monthIncomes
      .filter((i) => i.status === 'cobrado')
      .reduce((s, i) => s + Number(i.amount || 0), 0);
    const pending = monthIncomes
      .filter((i) => i.status === 'pendiente')
      .reduce((s, i) => s + Number(i.amount || 0), 0);

    let totalPlatSlots = 0;
    let donePlatSlots = 0;
    monthTasks.forEach((t) => {
      const plats = Array.isArray(t.platforms) ? t.platforms : [];
      const donePlats = Array.isArray(t.platformsDone) ? t.platformsDone : [];
      totalPlatSlots += plats.length;
      donePlatSlots += donePlats.filter((p) => plats.includes(p)).length;
    });
    const platPct = totalPlatSlots ? Math.round((donePlatSlots / totalPlatSlots) * 100) : 0;

    // Weekly summary (Monday - Sunday of current week)
    const todayDate = new Date();
    const todayStart = new Date(
      todayDate.getFullYear(),
      todayDate.getMonth(),
      todayDate.getDate(),
    );
    const mondayOffset = (todayStart.getDay() + 6) % 7;
    const weekStart = new Date(todayStart);
    weekStart.setDate(todayStart.getDate() - mondayOffset);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 7);

    const weekTasks = safeTasks.filter((t) => {
      const dt = new Date(Number(t.year), Number(t.month), Number(t.day)).getTime();
      return dt >= weekStart.getTime() && dt < weekEnd.getTime();
    });
    const weekDone = weekTasks.filter((t) => t.status === 'terminado').length;
    const weekPending = weekTasks.length - weekDone;
    const weekOverdue = safeTasks.filter((t) => {
      if (t.status === 'terminado') return false;
      const dt = new Date(Number(t.year), Number(t.month), Number(t.day)).getTime();
      return dt < todayStart.getTime();
    }).length;
    const weeklyIncomeTarget = Math.max(0, Math.round((Number(state.monthlyGoal) || 0) / 4));
    const weekLabel = `${weekStart.getDate()} ${MONTHS[weekStart.getMonth()].slice(0, 3)} – ${new Date(
      weekEnd.getTime() - 86400000,
    ).getDate()} ${MONTHS[new Date(weekEnd.getTime() - 86400000).getMonth()].slice(0, 3)}`;

    return {
      doneCount,
      totalTasks: monthTasks.length,
      paidIncome: paid,
      totalIncome: paid + pending,
      pendingIncome: pending,
      platPct,
      donePlatSlots,
      totalPlatSlots,
      weekTotal: weekTasks.length,
      weekDone,
      weekPending,
      weekOverdue,
      weekPct: weekTasks.length ? Math.round((weekDone / weekTasks.length) * 100) : 0,
      weeklyIncomeTarget,
      weekLabel,
    };
  }, [monthTasks, state.tasks, state.incomes, state.monthlyGoal, selectedYear, selectedMonth]);

  const startRecognition = useCallback(
    (onUpdate: (text: string) => void, singleUtterance = false) => {
      const Ctor = getSpeechRecognitionCtor();
      if (!Ctor) {
        showToast('⚠️ Tu navegador no soporta dictado por voz. Prueba Google Chrome o Edge.');
        return;
      }

      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignore
        }
      }

      const rec = new Ctor();
      rec.lang = 'es-MX';
      rec.continuous = !singleUtterance;
      rec.interimResults = true;

      let finalTranscript = '';

      rec.onstart = () => {
        setIsListening(true);
      };

      rec.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const piece = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += `${piece} `;
          } else {
            interim += piece;
          }
        }
        onUpdate(`${finalTranscript} ${interim}`.trim());
      };

      rec.onerror = (event) => {
        if (event.error === 'not-allowed') {
          showToast('⚠️ Permiso de micrófono bloqueado. Habilita el micrófono en tu navegador.');
        } else {
          showToast(`⚠️ Error de dictado: ${event.error}`);
        }
      };

      rec.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
      };

      recognitionRef.current = rec;
      try {
        rec.start();
      } catch {
        setIsListening(false);
      }
    },
    [showToast],
  );

  const handleToggleMainDictation = () => {
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      return;
    }
    startRecognition((text) => setVoiceDraft(text), false);
  };

  const handleDictateSticky = () => {
    const base = state.stickyNotes;
    showToast('🎙️ Dictando nota VIP...');
    startRecognition((text) => {
      const combined = `${base ? `${base}\n` : ''}${text}`;
      setState((prev) => ({ ...prev, stickyNotes: combined }));
      scheduleStickySave(combined);
    }, true);
  };

  const handleDictateIntoModalField = (onUpdate: (text: string) => void) => {
    showToast('🎙️ Habla ahora para dictar...');
    startRecognition(onUpdate, true);
  };

  const handleProcessDictatedText = () => {
    const raw = voiceDraft.trim();
    if (!raw) {
      showToast('Escribe o dicta una tarea primero 🎙️');
      return;
    }
    const chunks = splitDictatedTasks(raw);
    if (chunks.length === 0) return;

    const newTasks = chunks.map((chunk) =>
      parseVoiceChunk(chunk, selectedYear, selectedMonth, selectedDay),
    );
    setState((prev) => ({ ...prev, tasks: [...prev.tasks, ...newTasks] }));
    runCloudWrite(async (ownerUid) => {
      for (const task of newTasks) {
        await createTaskDoc(ownerUid, task);
      }
    });
    setVoiceDraft('');
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
    }
    showToast(
      `${chunks.length} ${chunks.length === 1 ? 'tarea agregada' : 'tareas agregadas'} por dictado`,
    );
  };

  const handleSelectMonth = (monthIndex: number) => {
    setSelectedMonth(monthIndex);
    const daysInMonth = new Date(selectedYear, monthIndex + 1, 0).getDate();
    if (selectedDay > daysInMonth) setSelectedDay(1);
  };

  const handleOpenNewTask = (startTime?: string, day?: number, presetStatus: TaskStatus = 'inicio') => {
    setEditingTaskId(null);
    setModalPresetTime(startTime);
    setModalPresetDay(day ?? selectedDay);
    setModalPresetStatus(presetStatus);
    setModalOpen(true);
  };

  const handleEditTask = (taskId: string) => {
    setEditingTaskId(taskId);
    setModalPresetTime(undefined);
    setModalOpen(true);
  };

  const handleSaveTask = (task: PlannerTask, isEdit: boolean) => {
    const safeTask: PlannerTask = { ...task, id: sanitizeDocId(task.id) };
    const nextState: PlannerState = isEdit
      ? {
          ...stateRef.current,
          tasks: stateRef.current.tasks.map((t) => (t.id === safeTask.id ? safeTask : t)),
        }
      : {
          ...stateRef.current,
          tasks: [...stateRef.current.tasks, safeTask],
        };
    stateRef.current = nextState;
    setState(nextState);
    runCloudWrite((ownerUid) =>
      isEdit ? updateTaskDoc(ownerUid, safeTask) : createTaskDoc(ownerUid, safeTask),
    );
    showToast(isEdit ? 'Tarea actualizada' : 'Tarea agregada al planificador');
  };

  const handleMoveTaskStatus = (taskId: string, newStatus: TaskStatus) => {
    const target = stateRef.current.tasks.find((t) => t.id === taskId);
    if (!target) return;
    const celebrate = newStatus === 'terminado' && target.status !== 'terminado';
    const nextPub =
      newStatus === 'terminado'
        ? 'publicado'
        : newStatus === 'comienzo'
          ? target.publicationStatus === 'revision'
            ? 'revision'
            : 'programado'
          : 'pendiente';
    const updatedTask: PlannerTask = { ...target, status: newStatus, publicationStatus: nextPub };
    const nextState: PlannerState = {
      ...stateRef.current,
      tasks: stateRef.current.tasks.map((t) => (t.id === taskId ? updatedTask : t)),
    };
    stateRef.current = nextState;
    setState(nextState);
    runCloudWrite((ownerUid) => updateTaskDoc(ownerUid, updatedTask));
    if (celebrate) {
      fireConfetti();
      showToast('Tarea terminada.');
    }
  };

  const handleUpdateTask = (taskId: string, patch: Partial<PlannerTask>) => {
    const target = stateRef.current.tasks.find((t) => t.id === taskId);
    if (!target) return;
    const updatedTask: PlannerTask = { ...target, ...patch };
    const nextState: PlannerState = {
      ...stateRef.current,
      tasks: stateRef.current.tasks.map((t) => (t.id === taskId ? updatedTask : t)),
    };
    stateRef.current = nextState;
    setState(nextState);
    runCloudWrite((ownerUid) => updateTaskDoc(ownerUid, updatedTask));
  };

  const handleCreateInlineTask = (task: PlannerTask) => {
    const safeTask: PlannerTask = { ...task, id: sanitizeDocId(task.id) };
    const nextState: PlannerState = {
      ...stateRef.current,
      tasks: [...stateRef.current.tasks, safeTask],
    };
    stateRef.current = nextState;
    setState(nextState);
    runCloudWrite((ownerUid) => createTaskDoc(ownerUid, safeTask));
    showToast('Actividad agregada al cronograma');
  };

  const handleMoveTaskDate = (taskId: string, year: number, month: number, day: number) => {
    const target = stateRef.current.tasks.find((t) => t.id === taskId);
    if (!target) return;
    const updatedTask: PlannerTask = { ...target, year, month, day };
    const nextState: PlannerState = {
      ...stateRef.current,
      tasks: stateRef.current.tasks.map((t) => (t.id === taskId ? updatedTask : t)),
    };
    stateRef.current = nextState;
    setState(nextState);
    runCloudWrite((ownerUid) => updateTaskDoc(ownerUid, updatedTask));
    showToast(`📅 Movida al ${day} de ${MONTHS[month]}`);
  };

  const handleDeleteTask = (taskId: string) => {
    const nextState: PlannerState = {
      ...stateRef.current,
      tasks: stateRef.current.tasks.filter((t) => t.id !== taskId),
    };
    stateRef.current = nextState;
    setState(nextState);
    runCloudWrite((ownerUid) => deleteDocById(ownerUid, 'tasks', taskId));
    showToast('🗑️ Tarea eliminada');
  };

  const handleToggleTaskPlatformDone = (taskId: string, platformId: string) => {
    const target = stateRef.current.tasks.find((t) => t.id === taskId);
    if (!target) return;
    const alreadyDone = target.platformsDone.includes(platformId);
    const nextDone = alreadyDone
      ? target.platformsDone.filter((p) => p !== platformId)
      : [...target.platformsDone, platformId];
    const allPublished =
      !alreadyDone &&
      target.platforms.length > 0 &&
      target.platforms.every((p) => nextDone.includes(p));
    const updatedTask: PlannerTask = { ...target, platformsDone: nextDone };
    const nextState: PlannerState = {
      ...stateRef.current,
      tasks: stateRef.current.tasks.map((t) => (t.id === taskId ? updatedTask : t)),
    };
    stateRef.current = nextState;
    setState(nextState);
    runCloudWrite((ownerUid) => updateTaskDoc(ownerUid, updatedTask));
    if (allPublished) {
      fireConfetti();
      showToast('Contenido publicado en todas sus plataformas.');
    }
  };

  const handleToggleTaskPlatformTarget = (taskId: string, platformId: string) => {
    const target = stateRef.current.tasks.find((t) => t.id === taskId);
    if (!target) return;
    const exists = target.platforms.includes(platformId);
    const updatedTask: PlannerTask = exists
      ? {
          ...target,
          platforms: target.platforms.filter((p) => p !== platformId),
          platformsDone: target.platformsDone.filter((p) => p !== platformId),
        }
      : {
          ...target,
          platforms: [...target.platforms, platformId],
        };
    const nextState: PlannerState = {
      ...stateRef.current,
      tasks: stateRef.current.tasks.map((t) => (t.id === taskId ? updatedTask : t)),
    };
    stateRef.current = nextState;
    setState(nextState);
    runCloudWrite((ownerUid) => updateTaskDoc(ownerUid, updatedTask));
  };

  const handleAddPreCheck = (text: string, platform: string) => {
    const newItem = { id: uid(), text, platform, done: false };
    setState((prev) => ({
      ...prev,
      preChecklists: [...prev.preChecklists, newItem],
    }));
    runCloudWrite((ownerUid) => createPreCheckDoc(ownerUid, newItem));
    showToast('✅ Ítem agregado al checklist');
  };

  const handleTogglePreCheck = (id: string) => {
    const target = stateRef.current.preChecklists.find((i) => i.id === id);
    if (!target) return;
    const updatedItem = { ...target, done: !target.done };
    const nextList = stateRef.current.preChecklists.map((item) =>
      item.id === id ? updatedItem : item,
    );
    const allDone = nextList.length > 0 && nextList.every((i) => i.done);
    const nextState: PlannerState = { ...stateRef.current, preChecklists: nextList };
    stateRef.current = nextState;
    setState(nextState);
    runCloudWrite((ownerUid) => updatePreCheckDoc(ownerUid, updatedItem));
    if (allDone) {
      fireConfetti();
      showToast('Todo listo para publicar.');
    }
  };

  const handleDeletePreCheck = (id: string) => {
    setState((prev) => ({
      ...prev,
      preChecklists: prev.preChecklists.filter((item) => item.id !== id),
    }));
    runCloudWrite((ownerUid) => deleteDocById(ownerUid, 'preChecklists', id));
  };

  const handleResetPreChecks = () => {
    const currentItems = stateRef.current.preChecklists;
    setState((prev) => ({
      ...prev,
      preChecklists: prev.preChecklists.map((item) => ({ ...item, done: false })),
    }));
    runCloudWrite((ownerUid) => resetAllPreChecksCloud(ownerUid, currentItems));
    showToast('↻ Checklist pre-publicación reiniciado');
  };

  const handleAddIncome = (record: Omit<IncomeRecord, 'id'>) => {
    const newItem: IncomeRecord = { ...record, id: uid() };
    setState((prev) => ({
      ...prev,
      incomes: [...prev.incomes, newItem],
    }));
    runCloudWrite((ownerUid) => createIncomeDoc(ownerUid, newItem));
    showToast('💸 Ingreso guardado');
  };

  const handleToggleIncomeStatus = (id: string) => {
    const target = stateRef.current.incomes.find((i) => i.id === id);
    if (!target) return;
    const updatedItem: IncomeRecord = {
      ...target,
      status: target.status === 'cobrado' ? 'pendiente' : 'cobrado',
    };
    const nextState: PlannerState = {
      ...stateRef.current,
      incomes: stateRef.current.incomes.map((i) => (i.id === id ? updatedItem : i)),
    };
    stateRef.current = nextState;
    setState(nextState);
    runCloudWrite((ownerUid) => updateIncomeDoc(ownerUid, updatedItem));
  };

  const handleDeleteIncome = (id: string) => {
    setState((prev) => ({
      ...prev,
      incomes: prev.incomes.filter((i) => i.id !== id),
    }));
    runCloudWrite((ownerUid) => deleteDocById(ownerUid, 'incomes', id));
  };

  const handleUpdateGoal = (goal: number) => {
    setState((prev) => ({ ...prev, monthlyGoal: goal }));
    scheduleGoalSave(goal);
  };

  const handleAddResource = (item: Omit<ResourceItem, 'id'>) => {
    const newItem: ResourceItem = { ...item, id: uid() };
    setState((prev) => ({
      ...prev,
      resources: [newItem, ...prev.resources],
    }));
    runCloudWrite((ownerUid) => createResourceDoc(ownerUid, newItem));
    showToast(item.kind === 'drive' ? '📁 Carpeta de Drive guardada' : '🔗 Enlace agregado');
  };

  // Clients CRUD
  const handleAddClient = (client: ClientRecord) => {
    const safeClient: ClientRecord = { ...client, id: sanitizeDocId(client.id) };
    setState((prev) => ({ ...prev, clients: [safeClient, ...prev.clients] }));
    runCloudWrite((ownerUid) => createClientDoc(ownerUid, safeClient));
    showToast('🤝 Cliente agregado');
  };
  const handleUpdateClient = (id: string, patch: Partial<ClientRecord>) => {
    const target = stateRef.current.clients.find((c) => c.id === id);
    if (!target) return;
    const updatedClient: ClientRecord = { ...target, ...patch };
    const nextState: PlannerState = {
      ...stateRef.current,
      clients: stateRef.current.clients.map((c) => (c.id === id ? updatedClient : c)),
    };
    stateRef.current = nextState;
    setState(nextState);
    runCloudWrite((ownerUid) => updateClientDoc(ownerUid, updatedClient));
  };
  const handleDeleteClient = (id: string) => {
    const nextState: PlannerState = {
      ...stateRef.current,
      clients: stateRef.current.clients.filter((c) => c.id !== id),
    };
    stateRef.current = nextState;
    setState(nextState);
    runCloudWrite((ownerUid) => deleteDocById(ownerUid, 'clients', id));
    showToast('🗑️ Cliente eliminado');
  };

  // Collaborations CRUD
  const handleAddCollab = (item: CollabRecord) => {
    const safeCollab: CollabRecord = { ...item, id: sanitizeDocId(item.id) };
    const nextState: PlannerState = {
      ...stateRef.current,
      collaborations: [safeCollab, ...stateRef.current.collaborations],
    };
    stateRef.current = nextState;
    setState(nextState);
    runCloudWrite((ownerUid) => createCollabDoc(ownerUid, safeCollab));
    showToast('Colaboración agregada');
  };
  const handleUpdateCollab = (id: string, patch: Partial<CollabRecord>) => {
    const target = stateRef.current.collaborations.find((c) => c.id === id);
    if (!target) return;
    const updatedCollab: CollabRecord = { ...target, ...patch };
    const nextState: PlannerState = {
      ...stateRef.current,
      collaborations: stateRef.current.collaborations.map((c) => (c.id === id ? updatedCollab : c)),
    };
    stateRef.current = nextState;
    setState(nextState);
    runCloudWrite((ownerUid) => updateCollabDoc(ownerUid, updatedCollab));
  };
  const handleDeleteCollab = (id: string) => {
    const nextState: PlannerState = {
      ...stateRef.current,
      collaborations: stateRef.current.collaborations.filter((c) => c.id !== id),
    };
    stateRef.current = nextState;
    setState(nextState);
    runCloudWrite((ownerUid) => deleteDocById(ownerUid, 'collaborations', id));
    showToast('🗑️ Colaboración eliminada');
  };

  // Projects CRUD + 1-click conversion
  const handleAddProject = (project: ProjectLeadRecord) => {
    const safeProject: ProjectLeadRecord = { ...project, id: sanitizeDocId(project.id) };
    const nextState: PlannerState = {
      ...stateRef.current,
      projects: [safeProject, ...stateRef.current.projects],
    };
    stateRef.current = nextState;
    setState(nextState);
    runCloudWrite((ownerUid) => createProjectDoc(ownerUid, safeProject));
    showToast('Proyecto agregado');
  };
  const handleUpdateProject = (id: string, patch: Partial<ProjectLeadRecord>) => {
    const target = stateRef.current.projects.find((p) => p.id === id);
    if (!target) return;
    const updatedProject: ProjectLeadRecord = { ...target, ...patch };
    const nextState: PlannerState = {
      ...stateRef.current,
      projects: stateRef.current.projects.map((p) => (p.id === id ? updatedProject : p)),
    };
    stateRef.current = nextState;
    setState(nextState);
    runCloudWrite((ownerUid) => updateProjectDoc(ownerUid, updatedProject));
  };
  const handleDeleteProject = (id: string) => {
    setState((prev) => ({ ...prev, projects: prev.projects.filter((p) => p.id !== id) }));
    runCloudWrite((ownerUid) => deleteDocById(ownerUid, 'projects', id));
    showToast('🗑️ Proyecto eliminado');
  };
  const handleConvertProject = (project: ProjectLeadRecord) => {
    if (project.stage === 'futura_colaboracion') {
      const newCollab: CollabRecord = {
        id: uid(),
        brand: project.title,
        type: project.estimatedValue > 0 ? 'pagada' : 'intercambio',
        platform: 'instagram',
        deliverables: 'Por definir',
        amount: project.estimatedValue,
        status: 'negociacion',
        dueDate: project.targetDate,
        contact: project.contact,
        notes: project.notes,
      };
      setState((prev) => ({
        ...prev,
        collaborations: [newCollab, ...prev.collaborations],
        projects: prev.projects.filter((p) => p.id !== project.id),
      }));
      runCloudWrite(async (ownerUid) => {
        await createCollabDoc(ownerUid, newCollab);
        await deleteDocById(ownerUid, 'projects', project.id);
      });
      fireConfetti();
      showToast('Convertido a Colaboración');
    } else {
      const newClient: ClientRecord = {
        id: uid(),
        name: project.contact || project.title,
        brand: project.title,
        service: 'Por definir',
        contact: project.contact,
        budget: project.estimatedValue,
        status: 'activo',
        nextDate: project.targetDate,
        notes: project.notes,
      };
      setState((prev) => ({
        ...prev,
        clients: [newClient, ...prev.clients],
        projects: prev.projects.filter((p) => p.id !== project.id),
      }));
      runCloudWrite(async (ownerUid) => {
        await createClientDoc(ownerUid, newClient);
        await deleteDocById(ownerUid, 'projects', project.id);
      });
      fireConfetti();
      showToast('🤝 Convertido a Cliente activo');
    }
  };

  const handleDeleteResource = (id: string) => {
    setState((prev) => ({
      ...prev,
      resources: prev.resources.filter((r) => r.id !== id),
    }));
    runCloudWrite((ownerUid) => deleteDocById(ownerUid, 'resources', id));
  };

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `planificador-creativo-${selectedYear}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('💾 Respaldo descargado');
  };

  const handleImportBackup = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = normalizeState(JSON.parse(String(reader.result)));
        if (parsed) {
          setState(parsed);
          runCloudWrite((ownerUid) => migrateStateToCloud(ownerUid, parsed));
          showToast(
            userRef.current
              ? '📂 Respaldo restaurado y guardado en la nube'
              : '📂 Respaldo restaurado',
          );
        } else {
          showToast('⚠️ El archivo no tiene el formato correcto.');
        }
      } catch {
        showToast('⚠️ Error al leer el archivo JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const editingTask = useMemo(
    () => (editingTaskId ? state.tasks.find((t) => t.id === editingTaskId) ?? null : null),
    [editingTaskId, state.tasks],
  );

  const highPriorityCount = state.tasks.filter(
    (t) => t.status !== 'terminado' && t.priority === 'alta',
  ).length;

  const tabCounts: Record<TabId, string> = {
    board: `${monthTasks.length}`,
    general: `${state.tasks.length}`,
    calendar: `${monthTasks.length}`,
    priorities: `${highPriorityCount}`,
    schedule: `${monthTasks.filter((t) => Number(t.day) === selectedDay).length}`,
    platforms: `${kpis.platPct}%`,
    clients: `${state.clients.filter((c) => c.status === 'activo').length}`,
    collaborations: `${state.collaborations.length}`,
    projects: `${state.projects.length}`,
    income: formatCurrency(kpis.totalIncome),
    links: `${state.resources.length}`,
  };

  const handleSelectTab = (tabId: TabId) => {
    setActiveTab(tabId);
    setMobileSidebarOpen(false);
  };

  const handleShiftMonth = (delta: number) => {
    const dt = new Date(selectedYear, selectedMonth + delta, 1);
    setSelectedYear(dt.getFullYear());
    const daysInNext = new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate();
    setSelectedMonth(dt.getMonth());
    if (selectedDay > daysInNext) setSelectedDay(1);
  };

  const renderSidebarNav = () => (
    <div className="flex h-full flex-col justify-between gap-4 p-3 lg:p-4">
      <div>
        <div className="mb-3 flex items-center justify-between gap-1 rounded-2xl border-[1.6px] border-[#18181B] bg-[#FFF3B0] px-2 py-1.5">
          <button
            type="button"
            onClick={() => handleShiftMonth(-1)}
            aria-label="Mes anterior"
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full cursor-pointer hover:bg-white/70"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <span className="truncate text-xs font-extrabold text-[#18181B]">
            {MONTHS[selectedMonth]} {selectedYear}
          </span>
          <button
            type="button"
            onClick={() => handleShiftMonth(1)}
            aria-label="Mes siguiente"
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full cursor-pointer hover:bg-white/70"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mb-2 flex items-center justify-between px-1">
          <span className="text-[11px] font-extrabold tracking-wide text-[#52525B] uppercase">
            Apartados
          </span>
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(false)}
            aria-label="Cerrar menú lateral"
            className="inline-flex h-7 w-7 items-center justify-center rounded-full border-[1.5px] border-[#18181B] bg-white text-[#18181B] cursor-pointer sm:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav aria-label="Secciones del planificador" className="flex flex-col gap-1.5">
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectTab(tab.id)}
                className={`flex w-full items-center justify-between gap-2 rounded-2xl border-2 px-2.5 py-2 text-left text-[12.5px] font-extrabold whitespace-nowrap cursor-pointer transition-all duration-150 lg:px-3 lg:text-[13px] ${
                  active
                    ? `${tab.activeBg} shadow-pop-xs -translate-x-px -translate-y-px border-[#18181B] text-[#18181B]`
                    : 'border-transparent bg-transparent text-[#18181B] hover:border-[#18181B]/30 hover:bg-white'
                }`}
              >
                <span className="inline-flex min-w-0 items-center gap-2 truncate">
                  <Icon className="h-4 w-4 shrink-0 text-[#18181B]" />
                  <span className="truncate">{tab.label}</span>
                </span>
                <span
                  className={`tabular-nums shrink-0 rounded-full border-[1.2px] px-2 py-0.5 text-[11px] font-bold ${
                    active
                      ? 'border-[#18181B] bg-white text-[#18181B]'
                      : 'border-[#D4D4D8] bg-[#F4F4F5] text-[#52525B]'
                  }`}
                >
                  {tabCounts[tab.id]}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="flex flex-col gap-3">
        <button
          type="button"
          onClick={() => {
            setMobileSidebarOpen(false);
            handleOpenNewTask();
          }}
          className="btn-pop shadow-pop-sm inline-flex w-full items-center justify-center gap-1.5 rounded-full border-[1.8px] border-[#18181B] bg-[#FF4791] px-4 py-2.5 text-xs font-bold text-white whitespace-nowrap cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Nueva Tarea
        </button>

        <div className="rounded-2xl border-[1.6px] border-[#18181B] bg-white p-3">
          <div className="text-[11px] font-extrabold text-[#52525B]">
            Resumen · {MONTHS[selectedMonth]}
          </div>
          <div className="mt-2 flex flex-col gap-1.5 text-xs font-bold text-[#18181B]">
            <div className="flex items-center justify-between">
              <span className="text-[#52525B]">Terminadas</span>
              <span className="tabular-nums">
                {kpis.doneCount}/{kpis.totalTasks}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#52525B]">Por cobrar</span>
              <span className="tabular-nums text-[#FF4791]">
                {formatCurrency(kpis.pendingIncome)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#52525B]">Plataformas</span>
              <span className="tabular-nums">{kpis.platPct}%</span>
            </div>
          </div>
        </div>

        {/* Account & Cloud Save Box */}
        <div className="rounded-2xl border-[1.6px] border-[#18181B] bg-[#FFF8D6] p-3">
          {!authReady ? (
            <div className="flex items-center gap-2 text-xs font-bold text-[#52525B]">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Conectando...
            </div>
          ) : user ? (
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName ?? 'Usuario'}
                    className="h-7 w-7 shrink-0 rounded-full border border-[#18181B] object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#18181B] bg-[#D9F95F] text-[11px] font-extrabold text-[#18181B]">
                    {(user.displayName || user.email || 'U').slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-extrabold text-[#18181B]">
                    {user.displayName || 'Mi cuenta'}
                  </div>
                  <div className="flex items-center gap-1 text-[11px] font-bold text-[#52525B]">
                    {syncPhase === 'loading' || syncPhase === 'saving' ? (
                      <>
                        <Loader2 className="h-3 w-3 animate-spin text-[#FF4791]" />
                        <span>{syncPhase === 'loading' ? 'Cargando...' : 'Guardando...'}</span>
                      </>
                    ) : syncPhase === 'error' ? (
                      <>
                        <CloudOff className="h-3 w-3 text-[#E2445C]" />
                        <span className="text-[#E2445C]">Error de nube</span>
                      </>
                    ) : (
                      <>
                        <Cloud className="h-3 w-3 text-[#00A85F]" />
                        <span>Guardado</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border-[1.4px] border-[#18181B] bg-white px-3 py-1.5 text-[11px] font-extrabold text-[#18181B] cursor-pointer hover:bg-[#FFF0F6]"
              >
                <LogOut className="h-3 w-3" />
                Cerrar sesión
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <p className="text-[11px] font-bold leading-snug text-[#18181B]">
                Inicia sesión con Google para guardar todo en la nube.
              </p>
              <button
                type="button"
                onClick={handleSignInGoogle}
                disabled={signingIn}
                className="btn-pop shadow-pop-xs inline-flex w-full items-center justify-center gap-1.5 rounded-full border-[1.6px] border-[#18181B] bg-white px-3 py-1.5 text-xs font-extrabold text-[#18181B] cursor-pointer disabled:opacity-60"
              >
                {signingIn ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <LogIn className="h-3.5 w-3.5" />
                )}
                Conectar Google
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen px-2.5 py-3 sm:p-4">
      <ConfettiCanvas trigger={confettiTrigger} />

      <div className="shadow-shell mx-auto max-w-[1440px] overflow-hidden rounded-[26px] border-2 border-[#18181B] bg-white/90 backdrop-blur-md">
        {/* Retro Window Topbar */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#18181B] bg-[#FF4791] px-4 py-3 text-white sm:px-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Abrir apartados"
              className="shadow-pop-xs inline-flex h-8 w-8 items-center justify-center rounded-lg border-[1.8px] border-[#18181B] bg-white text-[#18181B] cursor-pointer sm:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="text-sm font-extrabold tracking-tight whitespace-nowrap sm:text-[15px]">
              Content Estudio
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {user ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border-[1.6px] border-[#18181B] bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#18181B] whitespace-nowrap">
                {syncPhase === 'loading' || syncPhase === 'saving' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#FF4791]" />
                ) : syncPhase === 'error' ? (
                  <CloudOff className="h-3.5 w-3.5 text-[#E2445C]" />
                ) : (
                  <Cloud className="h-3.5 w-3.5 text-[#00A85F]" />
                )}
                <span>
                  {syncPhase === 'loading'
                    ? 'Cargando...'
                    : syncPhase === 'saving'
                      ? 'Guardando...'
                      : syncPhase === 'error'
                        ? 'Error'
                        : 'Guardado en nube'}
                </span>
              </span>
            ) : (
              <button
                type="button"
                onClick={handleSignInGoogle}
                disabled={!authReady || signingIn}
                className="btn-pop shadow-pop-sm inline-flex items-center gap-1.5 rounded-full border-[1.8px] border-[#18181B] bg-[#FFF3B0] px-3 py-1.5 text-xs font-bold text-[#18181B] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                {signingIn ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <LogIn className="h-3.5 w-3.5" />
                )}
                Guardar en la nube
              </button>
            )}
            <button
              type="button"
              onClick={() => handleOpenNewTask()}
              className="btn-pop shadow-pop-sm inline-flex items-center gap-1.5 rounded-full border-[1.8px] border-[#18181B] bg-[#D9F95F] px-3 py-1.5 text-xs font-bold text-[#18181B] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Nueva Tarea
            </button>
            <button
              type="button"
              onClick={handleExportBackup}
              className="btn-pop shadow-pop-sm inline-flex items-center gap-1.5 rounded-full border-[1.8px] border-[#18181B] bg-white px-3 py-1.5 text-xs font-bold text-[#18181B] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Respaldar
            </button>
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="btn-pop shadow-pop-sm inline-flex items-center gap-1.5 rounded-full border-[1.8px] border-[#18181B] bg-white px-3 py-1.5 text-xs font-bold text-[#18181B] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              Importar
            </button>
            <input
              ref={importInputRef}
              type="file"
              accept=".json"
              onChange={handleImportBackup}
              className="hidden"
            />
          </div>
        </header>

        {/* Editorial Hero Header + Weekly Summary */}
        <section className="bg-hero-grid grid grid-cols-1 items-center gap-5 border-b-2 border-[#18181B] px-4 py-5 sm:px-7 xl:grid-cols-[1.1fr_1.2fr]">
          <div>
            <h1 className="font-serif-editorial text-balance text-[clamp(1.85rem,3vw,2.65rem)] leading-[1.06] font-extrabold text-[#18181B]">
              the <span className="inline-block rounded-[10px] bg-[#FFD6E8] px-2.5">content</span>
              <br />
              creator{' '}
              <span className="inline-block rounded-[10px] bg-[#D9F95F] px-2.5">planner.</span>
            </h1>
            <p className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold text-[#52525B] sm:text-sm">
              <span>{MONTHS[selectedMonth]} {selectedYear}</span>
              <span aria-hidden="true">·</span>
              <span>Semana: {kpis.weekLabel}</span>
              <span aria-hidden="true">·</span>
              <span>Ingresos y Drive</span>
            </p>
          </div>

          <div className="flex flex-col gap-2.5">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {/* Weekly Tasks Summary Card */}
              <div className="shadow-pop-sm rounded-[18px] border-[1.8px] border-[#18181B] bg-[#FFF0F6] px-4 py-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold tracking-wide text-[#52525B] uppercase">
                    Tareas esta semana
                  </span>
                  <span className="tabular-nums text-[11px] font-extrabold text-[#18181B]">
                    {kpis.weekPct}%
                  </span>
                </div>
                <div className="tabular-nums mt-0.5 text-2xl font-extrabold text-[#18181B]">
                  {kpis.weekDone}/{kpis.weekTotal}
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full border border-[#18181B] bg-white">
                  <div
                    className="h-full bg-[#FF4791] transition-all duration-300"
                    style={{ width: `${kpis.weekPct}%` }}
                  />
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-2 text-[11px] font-bold text-[#52525B]">
                  <span className="tabular-nums">{kpis.weekPending} pendientes</span>
                  {kpis.weekOverdue > 0 && (
                    <span className="tabular-nums text-[#E2445C]">
                      · {kpis.weekOverdue} atrasadas
                    </span>
                  )}
                </div>
              </div>

              {/* Weekly / Monthly Income Summary Card */}
              <div className="shadow-pop-sm rounded-[18px] border-[1.8px] border-[#18181B] bg-[#ECFF9E] px-4 py-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold tracking-wide text-[#52525B] uppercase">
                    Resumen de ingresos
                  </span>
                  <span className="tabular-nums text-[11px] font-bold text-[#52525B]">
                    Meta sem. {formatCurrency(kpis.weeklyIncomeTarget)}
                  </span>
                </div>
                <div className="tabular-nums mt-0.5 text-2xl font-extrabold text-[#18181B]">
                  {formatCurrency(kpis.totalIncome)}
                </div>
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-[#18181B]">
                  <span className="tabular-nums text-[#047857]">
                    Cobrado: {formatCurrency(kpis.paidIncome)}
                  </span>
                  <span className="tabular-nums text-[#BE123C]">
                    Por cobrar: {formatCurrency(kpis.pendingIncome)}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="flex items-center justify-between rounded-2xl border-[1.6px] border-[#18181B] bg-white px-3.5 py-2 text-xs font-bold">
                <span className="text-[#52525B]">Tareas del mes</span>
                <span className="tabular-nums font-extrabold text-[#18181B]">
                  {kpis.doneCount}/{kpis.totalTasks}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-2xl border-[1.6px] border-[#18181B] bg-[#E7F7FE] px-3.5 py-2 text-xs font-bold">
                <span className="text-[#52525B]">Publicadas</span>
                <span className="tabular-nums font-extrabold text-[#18181B]">
                  {kpis.platPct}% ({kpis.donePlatSlots}/{kpis.totalPlatSlots})
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Voice Dictation Studio Bar */}
        <section className="bg-voice-bar flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#18181B] px-4 py-3.5 sm:px-7">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleToggleMainDictation}
              className={`shadow-pop-sm inline-flex shrink-0 items-center gap-2 rounded-full border-2 border-[#18181B] px-4 py-2.5 text-sm font-extrabold text-white whitespace-nowrap cursor-pointer transition-colors ${
                isListening ? 'mic-listening bg-[#EF4444]' : 'bg-[#FF4791] hover:bg-[#e5367e]'
              }`}
            >
              <Mic className="h-4 w-4" />
              <span>{isListening ? 'Escuchando... (Parar)' : 'Dictar Tareas'}</span>
            </button>

            <div className="flex min-w-[240px] flex-1 flex-wrap items-center gap-2">
              <input
                type="text"
                value={voiceDraft}
                onChange={(e) => setVoiceDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleProcessDictatedText();
                }}
                placeholder='Ej. "Editar fotos para Instagram y TikTok a las 4 de la tarde"...'
                className="min-w-[200px] flex-1 rounded-[14px] border-[1.8px] border-[#18181B] bg-white px-3.5 py-2 text-sm font-medium text-[#18181B] outline-none"
              />
              <button
                type="button"
                onClick={handleProcessDictatedText}
                className="btn-pop shadow-pop-sm inline-flex items-center gap-1.5 rounded-full border-[1.8px] border-[#18181B] bg-[#D9F95F] px-4 py-2 text-sm font-bold text-[#18181B] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Crear Tareas
              </button>
            </div>
          </div>

          <p className="text-xs font-semibold text-[#52525B]">
            Detecta tipo, plataformas, hora, mes y estado automáticamente.
          </p>
        </section>

        {/* Main Layout: Left Sidebar + Workspace */}
        <div className="flex min-h-[70vh]">
          {/* Always-visible Left Sidebar (sm+) */}
          <aside className="hidden w-[224px] shrink-0 border-r-2 border-[#18181B] bg-[#FAFAFC] sm:block lg:w-[252px]">
            <div className="sticky top-0">{renderSidebarNav()}</div>
          </aside>

          {/* Mobile Sidebar Drawer (< sm) */}
          {mobileSidebarOpen && (
            <div
              className="fixed inset-0 z-[900] flex sm:hidden"
              role="dialog"
              aria-modal="true"
              aria-label="Apartados del planificador"
            >
              <div
                onClick={() => setMobileSidebarOpen(false)}
                className="fixed inset-0 bg-[#18181B]/50 backdrop-blur-[2px]"
              />
              <aside className="animate-panel-in relative z-10 h-full w-[275px] max-w-[85vw] overflow-y-auto border-r-2 border-[#18181B] bg-[#FAFAFC] shadow-[6px_0_0_#18181B]">
                {renderSidebarNav()}
              </aside>
            </div>
          )}

          {/* Right Workspace Column */}
          <main className="min-w-0 flex-1 bg-white/70 px-4 pt-6 pb-8 sm:px-7">
            {activeTab === 'board' && (
            <BoardTab
              monthTasks={monthTasks}
              stickyNotes={state.stickyNotes}
              onStickyChange={(value) => {
                setState((prev) => ({ ...prev, stickyNotes: value }));
                scheduleStickySave(value);
              }}
              onDictateSticky={handleDictateSticky}
              onMoveStatus={handleMoveTaskStatus}
              onTogglePlatformDone={handleToggleTaskPlatformDone}
              onOpenNewTask={(presetStatus) => handleOpenNewTask(undefined, undefined, presetStatus)}
              onEditTask={handleEditTask}
              onDeleteTask={handleDeleteTask}
            />
          )}

          {activeTab === 'general' && (
            <GeneralBoardTab
              allTasks={state.tasks}
              selectedYear={selectedYear}
              selectedMonth={selectedMonth}
              onUpdateTask={handleUpdateTask}
              onCreateInlineTask={handleCreateInlineTask}
              onMoveStatus={handleMoveTaskStatus}
              onOpenNewTask={() => handleOpenNewTask()}
              onEditTask={handleEditTask}
              onDeleteTask={handleDeleteTask}
            />
          )}

          {activeTab === 'calendar' && (
            <CalendarTab
              allTasks={state.tasks}
              selectedYear={selectedYear}
              selectedMonth={selectedMonth}
              selectedDay={selectedDay}
              onChangeMonthYear={(y, m) => {
                setSelectedYear(y);
                handleSelectMonth(m);
              }}
              onSelectDay={setSelectedDay}
              onMoveTaskDate={handleMoveTaskDate}
              onMoveStatus={handleMoveTaskStatus}
              onTogglePlatformDone={handleToggleTaskPlatformDone}
              onOpenNewTask={handleOpenNewTask}
              onEditTask={handleEditTask}
              onDeleteTask={handleDeleteTask}
            />
          )}

          {activeTab === 'schedule' && (
            <ScheduleTab
              year={selectedYear}
              month={selectedMonth}
              selectedDay={selectedDay}
              monthTasks={monthTasks}
              onSelectDay={setSelectedDay}
              onOpenScheduleModal={handleOpenNewTask}
              onEditTask={handleEditTask}
            />
          )}

          {activeTab === 'platforms' && (
            <PlatformsTab
              year={selectedYear}
              month={selectedMonth}
              monthTasks={monthTasks}
              preChecklists={state.preChecklists}
              onOpenNewTask={() => handleOpenNewTask()}
              onToggleTaskPlatformDone={handleToggleTaskPlatformDone}
              onToggleTaskPlatformTarget={handleToggleTaskPlatformTarget}
              onAddPreCheck={handleAddPreCheck}
              onTogglePreCheck={handleTogglePreCheck}
              onDeletePreCheck={handleDeletePreCheck}
              onResetPreChecks={handleResetPreChecks}
            />
          )}

          {activeTab === 'priorities' && (
            <PrioritiesTab
              allTasks={state.tasks}
              projects={state.projects}
              collaborations={state.collaborations}
              onUpdateTask={handleUpdateTask}
              onMoveStatus={handleMoveTaskStatus}
              onEditTask={handleEditTask}
              onOpenNewTask={() => handleOpenNewTask()}
              onGoToSection={(section) => handleSelectTab(section)}
            />
          )}

          {activeTab === 'clients' && (
            <ClientsTab
              clients={state.clients}
              onAddClient={handleAddClient}
              onUpdateClient={handleUpdateClient}
              onDeleteClient={handleDeleteClient}
            />
          )}

          {activeTab === 'collaborations' && (
            <CollaborationsTab
              collaborations={state.collaborations}
              onAddCollab={handleAddCollab}
              onUpdateCollab={handleUpdateCollab}
              onDeleteCollab={handleDeleteCollab}
            />
          )}

          {activeTab === 'projects' && (
            <ProjectsTab
              projects={state.projects}
              onAddProject={handleAddProject}
              onUpdateProject={handleUpdateProject}
              onDeleteProject={handleDeleteProject}
              onConvertProject={handleConvertProject}
            />
          )}

          {activeTab === 'income' && (
            <IncomeTab
              year={selectedYear}
              month={selectedMonth}
              incomes={state.incomes}
              monthlyGoal={state.monthlyGoal}
              onAddIncome={handleAddIncome}
              onToggleStatus={handleToggleIncomeStatus}
              onDeleteIncome={handleDeleteIncome}
              onUpdateGoal={handleUpdateGoal}
            />
          )}

          {activeTab === 'links' && (
            <LinksTab
              resources={state.resources}
              onAddResource={handleAddResource}
              onDeleteResource={handleDeleteResource}
            />
          )}
          </main>
        </div>
      </div>

      {/* Task Modal */}
      <TaskModal
        isOpen={modalOpen}
        editingTask={editingTask}
        selectedYear={selectedYear}
        selectedMonth={selectedMonth}
        presetDay={modalPresetDay}
        presetStartTime={modalPresetTime}
        presetStatus={modalPresetStatus}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveTask}
        onDictateIntoField={handleDictateIntoModalField}
      />

      {/* Toast Notification */}
      <div
        role="status"
        aria-live="polite"
        className={`shadow-pop-toast pointer-events-none fixed right-5 bottom-5 z-[2000] rounded-full border-2 border-[#D9F95F] bg-[#18181B] px-4 py-2.5 text-sm font-bold text-white transition-all duration-200 ${
          toastMsg ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
        }`}
      >
        {toastMsg}
      </div>
    </div>
  );
}
