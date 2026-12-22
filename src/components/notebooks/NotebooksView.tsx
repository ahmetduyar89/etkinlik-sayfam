// src/components/notebooks/NotebooksView.tsx
// "Defterlerim" ekranı: klasörleme mantığıyla defter ve beyaz tahta yönetimi.
// Üstte ayrı bir şeritte "+ Yeni" menüsü (Not Defteri · Beyaz Tahta · Klasör),
// altında içinde bulunulan klasörün içeriği listelenir.
import React from 'react';
import {
    AlertTriangle,
    ArrowLeft,
    ArrowUpDown,
    BookOpen,
    ChevronDown,
    ChevronRight,
    Eye,
    Folder,
    FolderInput,
    FolderPlus,
    Home,
    LayoutGrid,
    Link2,
    List,
    MonitorPlay,
    MoreHorizontal,
    NotebookPen,
    PencilLine,
    Plus,
    Presentation,
    Search,
    Star,
    Trash2,
    X,
    FileText,
    Loader2,
} from 'lucide-react';
import { useFirestore } from '../../lib/firebase';
import {
    savePdfToDB,
    getPdfDocument,
    uploadPdfToCloud,
    deletePdfFromDB,
    deletePdfFromCloud,
    clearPdfDocCache,
} from '../../lib/pdfStorage';
import { pageDims, pdfBoxFromPoints } from '../../constants/pageSizes';
import { paperBackground } from './paper';
import { cn } from '../../utils/cn';
import { copyText } from '../../utils/clipboard';
import { Modal } from '../common/Modal';
import { useToast } from '../common/useToast';
import { useConfirm } from '../common/useConfirm';
import { usePrompt } from '../common/usePrompt';
import { NotebookEditor } from './NotebookEditor';
import { deleteNotebookPages } from './notebookContent';
import { ActivityPicker } from './ActivityPicker';
import { ActivityFolderDialog } from './ActivityFolderDialog';
import { activityFolderIds, isInFolder } from './activityFolders';
import { firestoreErrorMessage } from './errors';
import { ActivityPreviewModal } from '../activities/ActivityPreviewModal';
import { formatGradeLevel } from '../../constants/education';
import { DEFAULT_GEOMETRI_FOLDERS, GEOMETRI_10_ACTIVITIES } from '../../constants/activities-10-geometri';
import type { Activity, DriveFolder, Notebook, NotebookKind, PaperStyle } from '../../types';

type MoveTarget =
    | { kind: 'folder'; id: string; name: string }
    | { kind: 'notebook'; id: string; name: string };

const FOLDER_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#0ea5e9'];

function formatDate(value?: string): string {
    if (!value) return '—';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('tr-TR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    }) + ' ' + d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
}

type FilterMode = 'all' | 'notebook' | 'whiteboard' | 'pdf' | 'favorites';
type SortMode = 'recent' | 'created' | 'name';

const FILTERS: ReadonlyArray<{ id: FilterMode; label: string }> = [
    { id: 'all', label: 'Tümü' },
    { id: 'notebook', label: 'Defterler' },
    { id: 'whiteboard', label: 'Beyaz tahtalar' },
    { id: 'pdf', label: 'PDF' },
    { id: 'favorites', label: 'Favoriler' },
];

const LIST_ROW =
    'grid grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[minmax(0,1fr)_130px_90px_150px_84px] items-center gap-4 px-4 py-2.5 border-b border-outline-variant/70 last:border-b-0 first:rounded-t-[20px] last:rounded-b-[20px] hover:bg-surface-container-low cursor-pointer transition-colors focus-visible:outline-none focus-visible:bg-primary/[0.05]';

function readPref<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
    try {
        const v = localStorage.getItem(key) as T | null;
        return v && allowed.includes(v) ? v : fallback;
    } catch {
        return fallback;
    }
}

function writePref(key: string, value: string) {
    try {
        localStorage.setItem(key, value);
    } catch {
        /* isteğe bağlı */
    }
}

/** "Az önce", "3 sa önce", "Dün", "12 Ara" gibi kısa göreli tarih. */
function relativeDate(value?: string): string {
    if (!value) return '—';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '—';
    const diff = Date.now() - d.getTime();
    const min = Math.floor(diff / 60000);
    if (min < 1) return 'Az önce';
    if (min < 60) return `${min} dk önce`;
    const hours = Math.floor(min / 60);
    const today = new Date();
    const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
    if (d.getTime() >= startOfToday) return `${hours} sa önce`;
    if (d.getTime() >= startOfToday - 86400000) return 'Dün';
    const days = Math.ceil((startOfToday - d.getTime()) / 86400000);
    if (days < 7) return `${days} gün önce`;
    return d.toLocaleDateString('tr-TR', {
        day: 'numeric',
        month: 'short',
        ...(d.getFullYear() !== today.getFullYear() ? { year: 'numeric' as const } : {}),
    });
}

function kindLabel(n: Notebook): string {
    if (n.pdf_id) return 'PDF';
    return n.kind === 'whiteboard' ? 'Beyaz tahta' : 'Defter';
}

function KindDot({ notebook: n }: { notebook: Notebook }) {
    return (
        <span
            aria-hidden="true"
            className={cn(
                'w-2 h-2 rounded-full flex-shrink-0',
                n.pdf_id ? 'bg-rose-500' : n.kind === 'whiteboard' ? 'bg-emerald-500' : 'bg-primary'
            )}
        />
    );
}

function folderCountLabel(c: { folders: number; notebooks: number; activities: number }, short = false): string {
    const parts = [
        c.folders > 0 && `${c.folders} klasör`,
        (c.notebooks > 0 || short) && `${c.notebooks} defter`,
        c.activities > 0 && `${c.activities} etkinlik`,
    ].filter(Boolean);
    return parts.length ? parts.join(' · ') : 'Boş';
}

function activityMeta(a: Activity): string {
    return [
        'Etkinlik',
        a.subject,
        a.grade_level ? formatGradeLevel(a.grade_level) : '',
        activityFolderIds(a).length > 1 ? `${activityFolderIds(a).length} klasörde` : '',
    ]
        .filter(Boolean)
        .join(' · ');
}

/**
 * Defterin kapağı: sayfa oranında, kendi kağıt deseni ve zemin rengiyle
 * çizilmiş küçük bir yaprak. Defterlerde solda cilt şeridi, PDF'lerde
 * belge simgesi bulunur; böylece türler bir bakışta ayırt edilir.
 */
function NotebookCover({ notebook: n, small = false }: { notebook: Notebook; small?: boolean }) {
    const dims = n.pdf_box ?? pageDims(n.page_size) ?? { w: 4, h: 3 };
    const portrait = dims.h >= dims.w;
    const bg = n.bg_color || '#ffffff';
    const paper: PaperStyle = n.paper || (n.kind === 'whiteboard' ? 'blank' : 'grid');
    const sheet: React.CSSProperties = {
        aspectRatio: `${dims.w} / ${dims.h}`,
        ...(portrait ? { height: '100%', maxWidth: '100%' } : { width: '100%', maxHeight: '100%' }),
    };

    if (n.pdf_id) {
        return (
            <div
                style={sheet}
                className={cn(
                    'relative bg-white overflow-hidden ring-1 ring-black/[0.06]',
                    small ? 'rounded-[3px]' : 'rounded-[6px] shadow-[0_1px_2px_rgba(15,23,42,0.08),0_10px_24px_-10px_rgba(15,23,42,0.35)]'
                )}
            >
                {!small && (
                    <div className="absolute inset-x-[14%] top-[16%] space-y-[7%]">
                        <div className="h-[5px] w-3/5 rounded-full bg-slate-300" />
                        {[100, 92, 96, 70, 88, 94, 60].map((w, i) => (
                            <div key={i} className="h-[3px] rounded-full bg-slate-200" style={{ width: `${w}%` }} />
                        ))}
                    </div>
                )}
                <span
                    className={cn(
                        'absolute font-bold text-white bg-rose-500',
                        small ? 'inset-x-0 bottom-0 text-[6px] text-center leading-[9px]' : 'left-2 bottom-2 text-[10px] px-1.5 py-0.5 rounded-md tracking-wide'
                    )}
                >
                    PDF
                </span>
            </div>
        );
    }

    const isNotebook = n.kind !== 'whiteboard';
    return (
        <div
            style={{ ...sheet, ...paperBackground(paper, bg, { scale: small ? 0.18 : 0.42, tx: 0, ty: 0 }) }}
            className={cn(
                'relative overflow-hidden ring-1 ring-black/[0.06]',
                small
                    ? 'rounded-[3px]'
                    : isNotebook
                    ? 'rounded-r-[7px] rounded-l-[3px] shadow-[0_1px_2px_rgba(15,23,42,0.08),0_10px_24px_-10px_rgba(15,23,42,0.35)]'
                    : 'rounded-[6px] shadow-[0_1px_2px_rgba(15,23,42,0.08),0_10px_24px_-10px_rgba(15,23,42,0.35)]'
            )}
        >
            {isNotebook && (
                <span
                    aria-hidden="true"
                    className={cn('absolute inset-y-0 left-0 bg-primary/85', small ? 'w-[3px]' : 'w-[7px]')}
                />
            )}
            {!isNotebook && !small && (
                <Presentation className="absolute right-2 bottom-2 w-4 h-4 text-emerald-600/70" />
            )}
        </div>
    );
}

function EmptyState({
    kind,
    onClearSearch,
    onShowAll,
    onCreate,
    onImportPdf,
    onCreateFolder,
}: {
    kind: 'search' | 'favorites' | 'filter' | 'folder';
    onClearSearch: () => void;
    onShowAll: () => void;
    onCreate: (kind: NotebookKind) => void;
    onImportPdf: () => void;
    onCreateFolder: () => void;
}) {
    const copy = {
        search: { icon: <Search className="w-6 h-6" />, title: 'Sonuç bulunamadı', text: 'Farklı bir kelimeyle aramayı deneyin.' },
        favorites: {
            icon: <Star className="w-6 h-6" />,
            title: 'Henüz favori yok',
            text: 'Sık kullandığınız defterlerin yıldızına dokunun; burada toplansın.',
        },
        filter: { icon: <List className="w-6 h-6" />, title: 'Bu türde öğe yok', text: 'Bu klasörde seçtiğiniz türde bir şey bulunmuyor.' },
        folder: {
            icon: <NotebookPen className="w-6 h-6" />,
            title: 'Bu klasör henüz boş',
            text: 'İlk defterinizi oluşturun ya da bir PDF açıp üzerine yazmaya başlayın.',
        },
    }[kind];

    return (
        <div className="py-16 px-6 rounded-[24px] border border-dashed border-outline-variant bg-white/60 flex flex-col items-center text-center">
            <span className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-4">
                {copy.icon}
            </span>
            <h3 className="text-[17px] font-bold font-headline-md text-on-surface m-0">{copy.title}</h3>
            <p className="text-[13.5px] text-on-surface-variant mt-1.5 max-w-sm">{copy.text}</p>
            <div className="flex flex-wrap justify-center gap-2 mt-6">
                {kind === 'search' && (
                    <button type="button" onClick={onClearSearch} className={EMPTY_BTN}>
                        <X className="w-4 h-4" /> Aramayı temizle
                    </button>
                )}
                {(kind === 'favorites' || kind === 'filter') && (
                    <button type="button" onClick={onShowAll} className={EMPTY_BTN}>
                        Tümünü göster
                    </button>
                )}
                {kind === 'folder' && (
                    <>
                        <button type="button" onClick={() => onCreate('notebook')} className={cn(EMPTY_BTN, 'bg-primary text-white border-primary hover:brightness-105')}>
                            <NotebookPen className="w-4 h-4" /> Not defteri
                        </button>
                        <button type="button" onClick={() => onCreate('whiteboard')} className={EMPTY_BTN}>
                            <Presentation className="w-4 h-4 text-emerald-600" /> Beyaz tahta
                        </button>
                        <button type="button" onClick={onImportPdf} className={EMPTY_BTN}>
                            <FileText className="w-4 h-4 text-rose-600" /> PDF aç
                        </button>
                        <button type="button" onClick={onCreateFolder} className={EMPTY_BTN}>
                            <FolderPlus className="w-4 h-4 text-on-surface-variant" /> Klasör
                        </button>
                    </>
                )}
            </div>
        </div>
    );
}

const EMPTY_BTN =
    'inline-flex items-center gap-2 h-10 px-4 rounded-full border border-outline-variant bg-white text-[13.5px] font-semibold text-on-surface hover:border-on-surface-variant/40 transition-all';

export function NotebooksView() {
    const foldersHandler = useFirestore<DriveFolder>('folders');
    const notebooksHandler = useFirestore<Notebook>('notebooks');
    const activitiesHandler = useFirestore<Activity>('activities');
    const toast = useToast();
    const confirm = useConfirm();
    const prompt = usePrompt();

    const [folders, setFolders] = React.useState<DriveFolder[]>([]);
    const [notebooks, setNotebooks] = React.useState<Notebook[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    const [loadError, setLoadError] = React.useState<string | null>(null);

    const [currentFolderId, setCurrentFolderId] = React.useState<string | null>(null);
    const [search, setSearch] = React.useState('');
    const [viewMode, setViewModeState] = React.useState<'list' | 'grid'>(() =>
        readPref('notebooks_view', ['list', 'grid'] as const, 'grid')
    );
    const setViewMode = (v: 'list' | 'grid') => {
        setViewModeState(v);
        writePref('notebooks_view', v);
    };
    const [sort, setSortState] = React.useState<SortMode>(() =>
        readPref<SortMode>('notebooks_sort', ['recent', 'created', 'name'], 'recent')
    );
    const setSort = (v: SortMode) => {
        setSortState(v);
        writePref('notebooks_sort', v);
    };
    const [filter, setFilter] = React.useState<FilterMode>('all');
    const [isNewMenuOpen, setIsNewMenuOpen] = React.useState(false);
    const [openMenuId, setOpenMenuId] = React.useState<string | null>(null);
    const [moveTarget, setMoveTarget] = React.useState<MoveTarget | null>(null);
    const [openNotebookId, setOpenNotebookId] = React.useState<string | null>(null);
    const [activities, setActivities] = React.useState<Activity[]>([]);
    const [previewActivityId, setPreviewActivityId] = React.useState<string | null>(null);
    const [isPickerOpen, setIsPickerOpen] = React.useState(false);
    const [folderEditActivityId, setFolderEditActivityId] = React.useState<string | null>(null);
    const [isImportingPdf, setIsImportingPdf] = React.useState(false);
    const pdfInputRef = React.useRef<HTMLInputElement>(null);

    React.useEffect(() => {
        const unsub = foldersHandler.sync(
            (data) => {
                const list = data && data.length > 0 ? [...data] : [];
                // Maarif modeli Geometrik Şekiller klasörlerini ekle
                for (const df of DEFAULT_GEOMETRI_FOLDERS) {
                    if (!list.some((f) => f.id === df.id || (f.name === df.name && f.parent_id === df.parent_id))) {
                        list.push(df);
                    }
                }
                setFolders(list);
            },
            (e) => setLoadError(firestoreErrorMessage(e, 'Klasörler yüklenemedi.'))
        );
        return () => unsub();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    React.useEffect(() => {
        const unsub = notebooksHandler.sync(
            (data) => {
                setNotebooks(data || []);
                setIsLoading(false);
            },
            (e) => {
                setLoadError(firestoreErrorMessage(e, 'Defterler yüklenemedi.'));
                setIsLoading(false);
            }
        );
        return () => unsub();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    React.useEffect(() => {
        const unsub = activitiesHandler.sync((data) => {
            const list = data && data.length > 0 ? [...data] : [];
            for (const ga of GEOMETRI_10_ACTIVITIES) {
                if (!list.some((a) => a.id === ga.id || a.title === ga.title)) {
                    list.push(ga);
                }
            }
            setActivities(list);
        });
        return () => unsub();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Menüleri dışarı tıklamada kapat
    React.useEffect(() => {
        const close = () => {
            setIsNewMenuOpen(false);
            setOpenMenuId(null);
        };
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') close();
        };
        window.addEventListener('click', close);
        window.addEventListener('keydown', onKey);
        return () => {
            window.removeEventListener('click', close);
            window.removeEventListener('keydown', onKey);
        };
    }, []);

    const folderById = React.useMemo(() => {
        const m = new Map<string, DriveFolder>();
        folders.forEach((f) => m.set(f.id, f));
        return m;
    }, [folders]);

    /** Kök klasörden mevcut klasöre kadar olan yol. */
    const breadcrumb = React.useMemo(() => {
        const path: DriveFolder[] = [];
        let id = currentFolderId;
        const guard = new Set<string>();
        while (id && !guard.has(id)) {
            guard.add(id);
            const f = folderById.get(id);
            if (!f) break;
            path.unshift(f);
            id = f.parent_id;
        }
        return path;
    }, [currentFolderId, folderById]);

    const needle = search.trim().toLocaleLowerCase('tr');

    const visibleFolders = React.useMemo(() => {
        const list = needle
            ? folders.filter((f) => f.name.toLocaleLowerCase('tr').includes(needle))
            : folders.filter((f) => (f.parent_id ?? null) === currentFolderId);
        return [...list].sort((a, b) => a.name.localeCompare(b.name, 'tr'));
    }, [folders, currentFolderId, needle]);

    const visibleNotebooks = React.useMemo(() => {
        const list = needle
            ? notebooks.filter((n) => n.title.toLocaleLowerCase('tr').includes(needle))
            : notebooks.filter((n) => (n.parent_id ?? null) === currentFolderId);
        return [...list].sort((a, b) => {
            if (sort === 'name') return a.title.localeCompare(b.title, 'tr', { numeric: true });
            if (sort === 'created') return (b.created_at || '').localeCompare(a.created_at || '');
            return (b.updated_at || b.created_at || '').localeCompare(a.updated_at || a.created_at || '');
        });
    }, [notebooks, currentFolderId, needle, sort]);

    /** Tür filtresi uygulanmış defterler (sayım filtresiz listeden yapılır). */
    const filteredNotebooks = React.useMemo(() => {
        switch (filter) {
            case 'notebook':
                return visibleNotebooks.filter((n) => !n.pdf_id && n.kind !== 'whiteboard');
            case 'whiteboard':
                return visibleNotebooks.filter((n) => !n.pdf_id && n.kind === 'whiteboard');
            case 'pdf':
                return visibleNotebooks.filter((n) => !!n.pdf_id);
            case 'favorites':
                return visibleNotebooks.filter((n) => n.favorite);
            default:
                return visibleNotebooks;
        }
    }, [visibleNotebooks, filter]);

    /** Arama sonuçlarında öğenin bulunduğu klasör yolu. */
    const folderPath = React.useCallback(
        (id: string | null | undefined): string => {
            const names: string[] = [];
            const guard = new Set<string>();
            let cur = id ?? null;
            while (cur && !guard.has(cur)) {
                guard.add(cur);
                const f = folderById.get(cur);
                if (!f) break;
                names.unshift(f.name);
                cur = f.parent_id;
            }
            return names.length ? names.join(' › ') : 'Defterlerim';
        },
        [folderById]
    );

    /**
     * Etkinlikler yalnızca eklendikleri klasörün içinde görünür; ana klasörde
     * listelenmezler (hepsi zaten "İçerikler" sekmesinde duruyor).
     */
    const visibleActivities = React.useMemo(() => {
        const folderName = currentFolderId ? folderById.get(currentFolderId)?.name : undefined;
        const filed = activities.filter(
            (a) => activityFolderIds(a).length > 0 || (currentFolderId && isInFolder(a, currentFolderId, folderName))
        );
        const list = needle
            ? filed.filter((a) => a.title.toLocaleLowerCase('tr').includes(needle))
            : currentFolderId
            ? filed.filter((a) => isInFolder(a, currentFolderId, folderName))
            : [];
        return [...list].sort((a, b) => a.title.localeCompare(b.title, 'tr'));
    }, [activities, currentFolderId, needle, folderById]);

    const countsFor = React.useCallback(
        (folderId: string) => {
            const fName = folderById.get(folderId)?.name;
            return {
                folders: folders.filter((f) => f.parent_id === folderId).length,
                notebooks: notebooks.filter((n) => n.parent_id === folderId).length,
                activities: activities.filter((a) => isInFolder(a, folderId, fName)).length,
            };
        },
        [folders, notebooks, activities, folderById]
    );

    // ── Oluşturma ────────────────────────────────────────────────────
    const createFolder = async () => {
        const name = await prompt({
            title: 'Yeni klasör',
            message: 'Örn. 8. Sınıf Fen Bilimleri',
            placeholder: 'Klasör adı',
            confirmLabel: 'Oluştur',
        });
        if (!name?.trim()) return;
        try {
            await foldersHandler.add({
                name: name.trim(),
                parent_id: currentFolderId,
                color: FOLDER_COLORS[folders.length % FOLDER_COLORS.length],
            });
            toast.success('Klasör oluşturuldu.');
        } catch (e) {
            toast.error(firestoreErrorMessage(e, 'Klasör oluşturulamadı.'));
        }
    };

    const createNotebook = async (kind: NotebookKind) => {
        const isWb = kind === 'whiteboard';
        try {
            const ref = await notebooksHandler.add({
                title: isWb ? 'Adsız beyaz tahta' : 'Adsız defter',
                kind,
                parent_id: currentFolderId,
                paper: isWb ? 'blank' : 'grid',
                // Yeni defterler A4 yatay başlar: hem çıktıya hem tahtanın
                // oranına yakın. Eski defterler sınırsız kalır.
                page_size: 'a4l',
                bg_color: '#ffffff',
                page_count: 1,
                updated_at: new Date().toISOString(),
            });
            setOpenNotebookId(ref.id);
        } catch (e) {
            toast.error(
                firestoreErrorMessage(
                    e,
                    isWb ? 'Beyaz tahta oluşturulamadı.' : 'Defter oluşturulamadı.'
                )
            );
        }
    };

    const handleImportPdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        e.target.value = '';

        try {
            setIsImportingPdf(true);
            toast.info('PDF işleniyor ve sayfalar oluşturuluyor…');
            const buffer = await file.arrayBuffer();
            const pdfId = 'pdf_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);

            // IndexedDB'ye yerel olarak kaydet (sıfır Firestore kotası)
            await savePdfToDB(pdfId, file.name, buffer.slice(0));

            // Sayfa sayısını ve ilk sayfanın ölçüsünü algıla
            const doc = await getPdfDocument(pdfId, buffer.slice(0));
            const numPages = doc.numPages || 1;
            // Sayfa kutusu PDF'in kendi punto ölçüsünden bir kez hesaplanır;
            // böylece defter hangi ekranda açılırsa açılsın aynı boyutta durur.
            const firstPage = await doc.getPage(1);
            const pt = firstPage.getViewport({ scale: 1 });
            const pdf_box = pdfBoxFromPoints(pt.width, pt.height);
            const pdf_page_map = Array.from({ length: numPages }, (_, i) => i + 1);

            // Bulut dosyası hazır olmadan başka cihazlarda eksik bir defter oluşturma.
            const { url, path, size } = await uploadPdfToCloud(pdfId, file.name, file);

            // GoodNotes tarzı defteri oluştur
            const ref = await notebooksHandler.add({
                title: file.name.replace(/\.pdf$/i, ''),
                kind: 'notebook',
                parent_id: currentFolderId,
                paper: 'grid',
                bg_color: '#ffffff',
                page_count: numPages,
                pdf_id: pdfId,
                pdf_name: file.name,
                pdf_total_pages: numPages,
                pdf_box,
                pdf_page_map,
                pdf_url: url,
                pdf_storage_path: path,
                pdf_size: size,
                updated_at: new Date().toISOString(),
            });

            toast.success(`"${file.name}" buluta kaydedildi; tüm cihazlarda hazır (${numPages} sayfa).`);
            setOpenNotebookId(ref.id);
        } catch (err) {
            toast.error('PDF açılırken hata oluştu: ' + (err instanceof Error && err.message ? err.message : 'Bilinmeyen hata'));
        } finally {
            setIsImportingPdf(false);
        }
    };

    // ── Yeniden adlandır / taşı / sil ────────────────────────────────
    const renameFolder = async (f: DriveFolder) => {
        const name = await prompt({
            title: 'Klasörü yeniden adlandır',
            defaultValue: f.name,
            placeholder: 'Klasör adı',
            confirmLabel: 'Kaydet',
        });
        if (!name?.trim()) return;
        try {
            await foldersHandler.update(f.id, { name: name.trim() });
        } catch {
            toast.error('Klasör güncellenemedi.');
        }
    };

    const renameNotebook = async (n: Notebook) => {
        const title = await prompt({
            title: 'Yeniden adlandır',
            defaultValue: n.title,
            placeholder: 'Defter adı',
            confirmLabel: 'Kaydet',
        });
        if (!title?.trim()) return;
        try {
            await notebooksHandler.update(n.id, { title: title.trim() });
        } catch {
            toast.error('Defter güncellenemedi.');
        }
    };

    const toggleFavorite = async (n: Notebook) => {
        try {
            await notebooksHandler.update(n.id, { favorite: !n.favorite });
        } catch {
            toast.error('Defter güncellenemedi.');
        }
    };

    /** Bir klasörün altındaki tüm klasör ve defterleri toplar. */
    const collectDescendants = React.useCallback(
        (rootId: string) => {
            const folderIds: string[] = [];
            const queue = [rootId];
            while (queue.length) {
                const id = queue.shift()!;
                folderIds.push(id);
                folders.forEach((f) => {
                    if (f.parent_id === id && !folderIds.includes(f.id)) queue.push(f.id);
                });
            }
            const notebookIds = notebooks
                .filter((n) => n.parent_id && folderIds.includes(n.parent_id))
                .map((n) => n.id);
            const activityIds = activities
                .filter((a) => activityFolderIds(a).some((id) => folderIds.includes(id)))
                .map((a) => a.id);
            return { folderIds, notebookIds, activityIds };
        },
        [folders, notebooks, activities]
    );

    const deleteFolder = async (f: DriveFolder) => {
        const { folderIds, notebookIds, activityIds } = collectDescendants(f.id);
        const ok = await confirm({
            title: 'Klasörü sil?',
            message:
                notebookIds.length > 0 || folderIds.length > 1 || activityIds.length > 0
                    ? `"${f.name}" ve içindeki ${folderIds.length - 1} klasör, ${notebookIds.length} defter kalıcı olarak silinecek.` +
                      (activityIds.length
                          ? ` İçindeki ${activityIds.length} etkinlik silinmez, yalnızca klasörden çıkarılır.`
                          : '')
                    : `"${f.name}" kalıcı olarak silinecek.`,
            confirmLabel: 'Sil',
            cancelLabel: 'Vazgeç',
            variant: 'danger',
        });
        if (!ok) return;
        try {
            await Promise.all(
                notebookIds.map(async (id) => {
                    const nb = notebooks.find((item) => item.id === id);
                    await notebooksHandler.remove(id);
                    await deleteNotebookPages(id);
                    if (nb?.pdf_id) {
                        clearPdfDocCache(nb.pdf_id);
                        await deletePdfFromDB(nb.pdf_id);
                    }
                    if (nb?.pdf_storage_path) {
                        await deletePdfFromCloud(nb.pdf_storage_path);
                    }
                })
            );
            // Etkinlikler İçerikler sekmesinde kalmalı; yalnızca silinen
            // klasörlerin bağı kopar, diğer klasörlerdeki üyelik korunur.
            await Promise.all(
                activityIds.map((id) => {
                    const act = activities.find((a) => a.id === id);
                    if (!act) return Promise.resolve();
                    const kept = activityFolderIds(act).filter((fid) => !folderIds.includes(fid));
                    return activitiesHandler.update(id, { folder_ids: kept, folder_id: null });
                })
            );
            await Promise.all(folderIds.map((id) => foldersHandler.remove(id)));
            if (folderIds.includes(currentFolderId || '')) setCurrentFolderId(f.parent_id);
            toast.success('Klasör silindi.');
        } catch {
            toast.error('Klasör silinemedi.');
        }
    };

    const deleteNotebook = async (n: Notebook) => {
        const ok = await confirm({
            title: 'Defteri sil?',
            message: `"${n.title}" ve içindeki tüm sayfalar kalıcı olarak silinecek.`,
            confirmLabel: 'Sil',
            cancelLabel: 'Vazgeç',
            variant: 'danger',
        });
        if (!ok) return;
        try {
            await notebooksHandler.remove(n.id);
            await deleteNotebookPages(n.id);
            if (n.pdf_id) {
                clearPdfDocCache(n.pdf_id);
                await deletePdfFromDB(n.pdf_id);
            }
            if (n.pdf_storage_path) {
                await deletePdfFromCloud(n.pdf_storage_path);
            }
            toast.success('Defter silindi.');
        } catch {
            toast.error('Defter silinemedi.');
        }
    };

    const addActivitiesToFolder = async (ids: string[]) => {
        if (!currentFolderId) return;
        try {
            await Promise.all(
                ids.map((id) => {
                    const act = activities.find((a) => a.id === id);
                    const next = new Set(act ? activityFolderIds(act) : []);
                    next.add(currentFolderId);
                    return activitiesHandler.update(id, {
                        folder_ids: Array.from(next),
                        folder_id: null,
                    });
                })
            );
            setIsPickerOpen(false);
            toast.success(
                ids.length > 1 ? `${ids.length} etkinlik klasöre eklendi.` : 'Etkinlik klasöre eklendi.'
            );
        } catch (e) {
            toast.error(firestoreErrorMessage(e, 'Etkinlik eklenemedi.'));
        }
    };

    /** Etkinliği yalnızca bulunulan klasörden çıkarır; diğer klasörler kalır. */
    const removeActivityFromFolder = async (a: Activity) => {
        if (!currentFolderId) return;
        const kept = activityFolderIds(a).filter((id) => id !== currentFolderId);
        try {
            await activitiesHandler.update(a.id, { folder_ids: kept, folder_id: null });
            toast.success(
                kept.length
                    ? `Etkinlik bu klasörden çıkarıldı. Hâlâ ${kept.length} klasörde duruyor.`
                    : 'Etkinlik klasörden çıkarıldı. İçerikler sekmesinde duruyor.'
            );
        } catch (e) {
            toast.error(firestoreErrorMessage(e, 'Etkinlik çıkarılamadı.'));
        }
    };

    const saveActivityFolders = async (activityId: string, ids: string[]) => {
        try {
            await activitiesHandler.update(activityId, { folder_ids: ids, folder_id: null });
            setFolderEditActivityId(null);
            toast.success(
                ids.length
                    ? `Etkinlik ${ids.length} klasörde görünüyor.`
                    : 'Etkinlik tüm klasörlerden çıkarıldı.'
            );
        } catch (e) {
            toast.error(firestoreErrorMessage(e, 'Klasörler kaydedilemedi.'));
        }
    };

    const handleCopyActivityLink = async (a: Activity) => {
        const link = `${window.location.origin}${window.location.pathname}?view=student&id=${a.id}`;
        if (await copyText(link)) {
            toast.success('Öğrenci giriş linki kopyalandı.');
        } else {
            toast.error('Tarayıcı panoya erişemedi.');
        }
    };

    /** Taşıma hedefi olarak seçilemeyecek klasörler (kendisi ve alt klasörleri). */
    const blockedForMove = React.useMemo(() => {
        if (moveTarget?.kind !== 'folder') return new Set<string>();
        return new Set(collectDescendants(moveTarget.id).folderIds);
    }, [moveTarget, collectDescendants]);

    const moveOptions = React.useMemo(() => {
        const out: Array<{ id: string | null; label: string; depth: number }> = [
            { id: null, label: 'Defterlerim (ana klasör)', depth: 0 },
        ];
        const walk = (parent: string | null, depth: number) => {
            folders
                .filter((f) => (f.parent_id ?? null) === parent)
                .sort((a, b) => a.name.localeCompare(b.name, 'tr'))
                .forEach((f) => {
                    out.push({ id: f.id, label: f.name, depth });
                    walk(f.id, depth + 1);
                });
        };
        walk(null, 1);
        return out;
    }, [folders]);

    const applyMove = async (destination: string | null) => {
        if (!moveTarget) return;
        try {
            if (moveTarget.kind === 'folder') {
                await foldersHandler.update(moveTarget.id, { parent_id: destination });
            } else {
                await notebooksHandler.update(moveTarget.id, { parent_id: destination });
            }
            toast.success('Taşındı.');
        } catch (e) {
            toast.error(firestoreErrorMessage(e, 'Taşıma başarısız.'));
        } finally {
            setMoveTarget(null);
        }
    };

    const openNotebook = notebooks.find((n) => n.id === openNotebookId) || null;
    const previewActivity = activities.find((a) => a.id === previewActivityId) || null;
    const currentFolder = currentFolderId ? folderById.get(currentFolderId) : undefined;
    const folderOptions = React.useMemo(() => {
        const out: Array<{ id: string; label: string; depth: number }> = [];
        const walk = (parent: string | null, depth: number) => {
            folders
                .filter((f) => (f.parent_id ?? null) === parent)
                .sort((a, b) => a.name.localeCompare(b.name, 'tr'))
                .forEach((f) => {
                    out.push({ id: f.id, label: f.name, depth });
                    walk(f.id, depth + 1);
                });
        };
        walk(null, 0);
        return out;
    }, [folders]);

    const folderEditActivity =
        activities.find((a) => a.id === folderEditActivityId) || null;

    const activityIdsHere = React.useMemo(
        () => new Set(activities.filter((a) => isInFolder(a, currentFolderId)).map((a) => a.id)),
        [activities, currentFolderId]
    );

    // ── Parçalar ─────────────────────────────────────────────────────
    const RowMenu = ({ id, children }: { id: string; children: React.ReactNode }) => {
        const btnRef = React.useRef<HTMLButtonElement>(null);
        const isOpen = openMenuId === id;
        // Sayfanın altına yakın satırlarda menü yukarı doğru açılır.
        const [dropUp, setDropUp] = React.useState(false);

        const toggle = () => {
            if (isOpen) {
                setOpenMenuId(null);
                return;
            }
            const rect = btnRef.current?.getBoundingClientRect();
            setDropUp(!!rect && rect.bottom + 220 > window.innerHeight);
            setOpenMenuId(id);
        };

        return (
            <div
                className={cn('relative flex-shrink-0', isOpen && 'z-40')}
                onClick={(e) => e.stopPropagation()}
                onKeyDown={(e) => e.stopPropagation()}
            >
                <button
                    ref={btnRef}
                    type="button"
                    onClick={toggle}
                    aria-label="Seçenekler"
                    aria-haspopup="menu"
                    aria-expanded={isOpen}
                    className={cn(
                        'w-9 h-9 inline-flex items-center justify-center rounded-full text-on-surface-variant transition-colors',
                        'hover:bg-surface-container-highest hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
                        isOpen && 'bg-surface-container-highest text-on-surface'
                    )}
                >
                    <MoreHorizontal className="w-[18px] h-[18px]" />
                </button>
                {isOpen && (
                    <div
                        role="menu"
                        className={cn(
                            'absolute right-0 z-40 min-w-[200px] bg-white border border-outline-variant/80 rounded-2xl shadow-[0_16px_40px_rgba(15,23,42,0.14)] p-1.5',
                            dropUp ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
                        )}
                    >
                        {children}
                    </div>
                )}
            </div>
        );
    };

    const MenuAction = ({
        icon,
        label,
        onClick,
        danger,
    }: {
        icon: React.ReactNode;
        label: string;
        onClick: () => void;
        danger?: boolean;
    }) => (
        <button
            type="button"
            role="menuitem"
            onClick={() => {
                setOpenMenuId(null);
                onClick();
            }}
            className={cn(
                'w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13.5px] font-medium transition-colors text-left',
                danger ? 'text-red-600 hover:bg-red-50' : 'text-on-surface hover:bg-surface-container-high'
            )}
        >
            {icon} {label}
        </button>
    );

    const MenuDivider = () => <div className="my-1 h-px bg-outline-variant/70" role="separator" />;

    /** Kart ve satırları klavyeyle de açılabilir yapar. */
    const activate = (open: () => void) => ({
        role: 'button' as const,
        tabIndex: 0,
        onClick: open,
        onKeyDown: (e: React.KeyboardEvent) => {
            if (e.target !== e.currentTarget) return;
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                open();
            }
        },
    });

    const enterFolder = (id: string) => {
        setSearch('');
        setCurrentFolderId(id);
    };

    const folderMenu = (f: DriveFolder) => (
        <RowMenu id={f.id}>
            <MenuAction icon={<PencilLine className="w-4 h-4" />} label="Yeniden adlandır" onClick={() => renameFolder(f)} />
            <MenuAction icon={<FolderInput className="w-4 h-4" />} label="Taşı" onClick={() => setMoveTarget({ kind: 'folder', id: f.id, name: f.name })} />
            <MenuDivider />
            <MenuAction icon={<Trash2 className="w-4 h-4" />} label="Sil" danger onClick={() => deleteFolder(f)} />
        </RowMenu>
    );

    const notebookMenu = (n: Notebook) => (
        <RowMenu id={n.id}>
            <MenuAction icon={<BookOpen className="w-4 h-4" />} label="Aç" onClick={() => setOpenNotebookId(n.id)} />
            <MenuAction
                icon={<Star className="w-4 h-4" />}
                label={n.favorite ? 'Favorilerden çıkar' : 'Favorilere ekle'}
                onClick={() => void toggleFavorite(n)}
            />
            <MenuAction icon={<PencilLine className="w-4 h-4" />} label="Yeniden adlandır" onClick={() => renameNotebook(n)} />
            <MenuAction icon={<FolderInput className="w-4 h-4" />} label="Taşı" onClick={() => setMoveTarget({ kind: 'notebook', id: n.id, name: n.title })} />
            <MenuDivider />
            <MenuAction icon={<Trash2 className="w-4 h-4" />} label="Sil" danger onClick={() => deleteNotebook(n)} />
        </RowMenu>
    );

    const activityMenu = (a: Activity) => (
        <RowMenu id={a.id}>
            <MenuAction icon={<Eye className="w-4 h-4" />} label="Aç / önizle" onClick={() => setPreviewActivityId(a.id)} />
            <MenuAction icon={<Link2 className="w-4 h-4" />} label="Öğrenci linkini kopyala" onClick={() => handleCopyActivityLink(a)} />
            <MenuAction icon={<FolderInput className="w-4 h-4" />} label="Klasörlerini düzenle" onClick={() => setFolderEditActivityId(a.id)} />
            <MenuDivider />
            <MenuAction icon={<Trash2 className="w-4 h-4" />} label="Klasörden çıkar" danger onClick={() => removeActivityFromFolder(a)} />
        </RowMenu>
    );

    const FavoriteButton = ({ n, className }: { n: Notebook; className?: string }) => (
        <button
            type="button"
            onClick={(e) => {
                e.stopPropagation();
                void toggleFavorite(n);
            }}
            onKeyDown={(e) => e.stopPropagation()}
            aria-label={n.favorite ? 'Favorilerden çıkar' : 'Favorilere ekle'}
            aria-pressed={!!n.favorite}
            className={cn(
                'w-8 h-8 inline-flex items-center justify-center rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60',
                n.favorite
                    ? 'text-amber-500 opacity-100'
                    : 'text-on-surface-variant/70 hover:text-amber-500 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100',
                className
            )}
        >
            <Star className="w-[17px] h-[17px]" fill={n.favorite ? 'currentColor' : 'none'} />
        </button>
    );

    const SectionTitle = ({ label, count }: { label: string; count: number }) => (
        <div className="flex items-center gap-2 mb-3">
            <h2 className="text-[12px] font-bold uppercase tracking-[0.08em] text-on-surface-variant m-0">{label}</h2>
            <span className="text-[11px] font-semibold text-on-surface-variant/80 bg-surface-container-high rounded-full px-2 py-0.5">
                {count}
            </span>
        </div>
    );

    const showFolders = filter === 'all' && visibleFolders.length > 0;
    const showActivities = filter === 'all' && visibleActivities.length > 0;
    const showNewCard = !needle && (filter === 'all' || filter === 'notebook');
    const isEmpty = !showFolders && !showActivities && filteredNotebooks.length === 0;

    const pageTitle = needle
        ? `“${search.trim()}” araması`
        : breadcrumb.length
        ? breadcrumb[breadcrumb.length - 1].name
        : 'Defterlerim';

    const summary = [
        visibleFolders.length > 0 && `${visibleFolders.length} klasör`,
        `${visibleNotebooks.length} defter`,
        visibleActivities.length > 0 && `${visibleActivities.length} etkinlik`,
    ]
        .filter(Boolean)
        .join(' · ');

    return (
        <div className="flex-1 min-w-0 w-full max-w-[1440px] mx-auto px-4 sm:px-8 pt-6 pb-24">
            {/* ── Başlık ─────────────────────────────────────────────── */}
            <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 mb-6">
                <div className="min-w-0">
                    <nav className="flex items-center gap-0.5 min-w-0 mb-1.5 -ml-2" aria-label="Klasör yolu">
                        <button
                            type="button"
                            onClick={() => {
                                setSearch('');
                                setCurrentFolderId(null);
                            }}
                            className={cn(
                                'inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-[13px] font-semibold transition-colors',
                                currentFolderId === null && !needle
                                    ? 'text-primary'
                                    : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
                            )}
                        >
                            <Home className="w-3.5 h-3.5" /> Defterlerim
                        </button>
                        {breadcrumb.map((f) => (
                            <React.Fragment key={f.id}>
                                <ChevronRight className="w-3.5 h-3.5 text-on-surface-variant/50 flex-shrink-0" />
                                <button
                                    type="button"
                                    onClick={() => enterFolder(f.id)}
                                    className="px-2 py-1 rounded-lg text-[13px] font-semibold truncate max-w-[180px] text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
                                >
                                    {f.name}
                                </button>
                            </React.Fragment>
                        ))}
                    </nav>
                    <div className="flex items-center gap-3 min-w-0">
                        {currentFolderId && !needle && (
                            <button
                                type="button"
                                onClick={() => setCurrentFolderId(currentFolder?.parent_id ?? null)}
                                aria-label="Üst klasöre dön"
                                className="w-9 h-9 flex-shrink-0 inline-flex items-center justify-center rounded-full border border-outline-variant bg-white text-on-surface-variant hover:text-on-surface hover:border-on-surface-variant/40 transition-colors"
                            >
                                <ArrowLeft className="w-4 h-4" />
                            </button>
                        )}
                        <h1 className="text-[26px] sm:text-[30px] leading-tight font-bold tracking-[-0.02em] font-headline-md text-on-surface m-0 truncate">
                            {pageTitle}
                        </h1>
                    </div>
                    {!isLoading && <p className="text-[13.5px] text-on-surface-variant mt-1">{summary}</p>}
                </div>

                <div className="flex items-center gap-2.5 w-full sm:w-auto">
                <div className="flex items-center gap-2">
                    <label className="relative inline-flex items-center h-9 bg-white border border-outline-variant rounded-full pl-3 pr-2 text-[13px] font-semibold text-on-surface-variant hover:border-on-surface-variant/40 transition-colors">
                        <ArrowUpDown className="w-3.5 h-3.5 mr-1.5 flex-shrink-0" />
                        <span className="sr-only">Sırala</span>
                        <select
                            value={sort}
                            onChange={(e) => setSort(e.target.value as SortMode)}
                            className="appearance-none bg-transparent bg-none border-0 shadow-none py-0 pl-0 pr-5 h-full text-[13px] font-semibold leading-none outline-none focus:outline-none focus:ring-0 cursor-pointer text-on-surface"
                        >
                            <option value="recent">Son düzenlenen</option>
                            <option value="created">Oluşturulma</option>
                            <option value="name">Ada göre (A–Z)</option>
                        </select>
                        <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 pointer-events-none" />
                    </label>

                    <div className="flex bg-surface-container-high rounded-full p-[3px]" role="group" aria-label="Görünüm">
                        {(
                            [
                                { id: 'grid', label: 'Kart görünümü', icon: <LayoutGrid className="w-4 h-4" /> },
                                { id: 'list', label: 'Liste görünümü', icon: <List className="w-4 h-4" /> },
                            ] as const
                        ).map((v) => (
                            <button
                                key={v.id}
                                type="button"
                                onClick={() => setViewMode(v.id)}
                                aria-label={v.label}
                                aria-pressed={viewMode === v.id}
                                className={cn(
                                    'w-[34px] h-[30px] inline-flex items-center justify-center rounded-full transition-all',
                                    viewMode === v.id ? 'bg-white text-on-surface shadow-sm' : 'text-on-surface-variant hover:text-on-surface'
                                )}
                            >
                                {v.icon}
                            </button>
                        ))}
                    </div>
                </div>
                {/* + Yeni */}
                <div className="relative ml-auto" onClick={(e) => e.stopPropagation()}>
                    <button
                        type="button"
                        onClick={() => setIsNewMenuOpen((v) => !v)}
                        aria-haspopup="menu"
                        aria-expanded={isNewMenuOpen}
                        className="inline-flex items-center gap-2 h-11 bg-primary text-white pl-4 pr-5 rounded-full text-[14px] font-semibold shadow-[0_6px_16px_rgba(99,102,241,0.32)] hover:brightness-105 active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
                    >
                        <Plus className="w-[18px] h-[18px]" /> Yeni
                    </button>

                    {isNewMenuOpen && (
                        <div
                            role="menu"
                            className="responsive-popover absolute right-0 top-full mt-2 z-40 w-[360px] max-w-[calc(100vw-2rem)] bg-white border border-outline-variant/80 rounded-[22px] shadow-[0_24px_56px_rgba(15,23,42,0.18)] p-2"
                        >
                            {[
                                {
                                    key: 'notebook',
                                    icon: <NotebookPen className="w-5 h-5" />,
                                    tone: 'bg-indigo-50 text-primary',
                                    title: 'Not defteri',
                                    desc: 'Kareli, çizgili veya düz sayfalar',
                                    run: () => void createNotebook('notebook'),
                                },
                                {
                                    key: 'whiteboard',
                                    icon: <Presentation className="w-5 h-5" />,
                                    tone: 'bg-emerald-50 text-emerald-600',
                                    title: 'Beyaz tahta',
                                    desc: 'Derste anlatım için geniş alan',
                                    run: () => void createNotebook('whiteboard'),
                                },
                                {
                                    key: 'pdf',
                                    icon: isImportingPdf ? <Loader2 className="w-5 h-5 animate-spin" /> : <FileText className="w-5 h-5" />,
                                    tone: 'bg-rose-50 text-rose-600',
                                    title: 'PDF içe aktar',
                                    desc: 'Kitap veya testi açıp üzerine yazın',
                                    run: () => pdfInputRef.current?.click(),
                                },
                            ].map((item) => (
                                <button
                                    key={item.key}
                                    type="button"
                                    role="menuitem"
                                    disabled={item.key === 'pdf' && isImportingPdf}
                                    onClick={() => {
                                        setIsNewMenuOpen(false);
                                        item.run();
                                    }}
                                    className="w-full flex items-center gap-3 p-2.5 rounded-2xl hover:bg-surface-container-high text-left transition-colors"
                                >
                                    <span className={cn('w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0', item.tone)}>
                                        {item.icon}
                                    </span>
                                    <span className="min-w-0">
                                        <span className="block text-[14px] font-semibold text-on-surface">{item.title}</span>
                                        <span className="block text-[12px] text-on-surface-variant">{item.desc}</span>
                                    </span>
                                </button>
                            ))}

                            <div className="my-1.5 h-px bg-outline-variant/70" />

                            <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                    setIsNewMenuOpen(false);
                                    void createFolder();
                                }}
                                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-surface-container-high text-[13.5px] font-semibold text-on-surface transition-colors"
                            >
                                <FolderPlus className="w-[18px] h-[18px] text-on-surface-variant" /> Yeni klasör
                            </button>
                            <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                    setIsNewMenuOpen(false);
                                    setIsPickerOpen(true);
                                }}
                                disabled={!currentFolderId}
                                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-surface-container-high disabled:opacity-45 disabled:hover:bg-transparent text-[13.5px] font-semibold text-on-surface transition-colors text-left"
                            >
                                <MonitorPlay className="w-[18px] h-[18px] text-on-surface-variant" />
                                <span className="flex-1">Etkinlik ekle</span>
                                {!currentFolderId && (
                                    <span className="text-[11px] font-medium text-on-surface-variant">Önce bir klasöre girin</span>
                                )}
                            </button>
                            <p className="text-[11.5px] text-on-surface-variant px-3 pt-1.5 pb-1 leading-relaxed">
                                Yeni öğeler bulunduğunuz klasörde oluşturulur.
                            </p>
                        </div>
                    )}
                    <input
                        ref={pdfInputRef}
                        type="file"
                        accept="application/pdf"
                        onChange={handleImportPdf}
                        className="hidden"
                    />
                </div>
                </div>
            </header>

            {/* ── Araç çubuğu: arama · filtre · sıralama · görünüm ─── */}
            <div className="flex flex-wrap items-center gap-2.5 mb-7">
                <label className="flex items-center gap-2.5 h-10 bg-white border border-outline-variant rounded-full px-3.5 w-full sm:w-[260px] focus-within:border-primary/60 focus-within:ring-4 focus-within:ring-primary/10 transition-all">
                    <Search className="w-4 h-4 text-on-surface-variant flex-shrink-0" />
                    <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Escape') setSearch('');
                        }}
                        placeholder="Tüm defterlerde ara…"
                        aria-label="Defter veya klasör ara"
                        className="flex-1 bg-transparent border-0 p-0 shadow-none outline-none focus:outline-none focus:ring-0 text-[13.5px] text-on-surface placeholder-on-surface-variant min-w-0"
                    />
                    {search && (
                        <button
                            type="button"
                            onClick={() => setSearch('')}
                            aria-label="Aramayı temizle"
                            className="w-6 h-6 -mr-1 inline-flex items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container-high"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    )}
                </label>

                <div className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] max-w-full" role="group" aria-label="Türe göre süz">
                    {FILTERS.map((f) => (
                        <button
                            key={f.id}
                            type="button"
                            onClick={() => setFilter(f.id)}
                            aria-pressed={filter === f.id}
                            className={cn(
                                'h-9 px-3.5 flex-shrink-0 rounded-full text-[13px] font-semibold whitespace-nowrap inline-flex items-center gap-1.5 border transition-colors',
                                filter === f.id
                                    ? 'bg-on-surface text-white border-on-surface'
                                    : 'bg-white text-on-surface-variant border-outline-variant hover:text-on-surface hover:border-on-surface-variant/40'
                            )}
                        >
                            {f.id === 'favorites' && <Star className="w-3.5 h-3.5" fill={filter === f.id ? 'currentColor' : 'none'} />}
                            {f.label}
                        </button>
                    ))}
                </div>

            </div>

            {loadError && (
                <div className="mb-6 flex items-start gap-3 px-4 py-3 rounded-2xl bg-red-50 border border-red-200 text-[13px] text-red-700" role="alert">
                    <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    {loadError}
                </div>
            )}

            {isLoading ? (
                <div className="grid gap-x-5 gap-y-7 [grid-template-columns:repeat(auto-fill,minmax(180px,1fr))]" aria-busy="true" aria-label="Yükleniyor">
                    {Array.from({ length: 8 }, (_, i) => (
                        <div key={i} className="animate-pulse">
                            <div className="h-[176px] rounded-2xl bg-surface-container-high" />
                            <div className="h-3.5 w-3/4 rounded-full bg-surface-container-high mt-3" />
                            <div className="h-3 w-1/2 rounded-full bg-surface-container-high mt-2" />
                        </div>
                    ))}
                </div>
            ) : isEmpty ? (
                <EmptyState
                    kind={needle ? 'search' : filter === 'favorites' ? 'favorites' : filter !== 'all' ? 'filter' : 'folder'}
                    onClearSearch={() => setSearch('')}
                    onShowAll={() => setFilter('all')}
                    onCreate={(k) => void createNotebook(k)}
                    onImportPdf={() => pdfInputRef.current?.click()}
                    onCreateFolder={() => void createFolder()}
                />
            ) : viewMode === 'grid' ? (
                <div className="space-y-9">
                    {showFolders && (
                        <section>
                            <SectionTitle label="Klasörler" count={visibleFolders.length} />
                            <div className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(230px,1fr))]">
                                {visibleFolders.map((f) => {
                                    const c = countsFor(f.id);
                                    const color = f.color || '#3b82f6';
                                    return (
                                        <div
                                            key={f.id}
                                            {...activate(() => enterFolder(f.id))}
                                            className="group flex items-center gap-3 bg-white border border-outline-variant rounded-2xl pl-3 pr-1.5 py-2.5 cursor-pointer hover:border-on-surface-variant/30 hover:shadow-[0_6px_18px_rgba(15,23,42,0.07)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 transition-all"
                                        >
                                            <span
                                                className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
                                                style={{ backgroundColor: `${color}1a`, color }}
                                            >
                                                <Folder className="w-[22px] h-[22px]" fill={color} fillOpacity={0.9} />
                                            </span>
                                            <div className="min-w-0 flex-1">
                                                <p className="text-[14px] font-semibold text-on-surface truncate">{f.name}</p>
                                                <p className="text-[12px] text-on-surface-variant truncate">
                                                    {folderCountLabel(c)}
                                                </p>
                                            </div>
                                            {folderMenu(f)}
                                        </div>
                                    );
                                })}
                            </div>
                        </section>
                    )}

                    {(filteredNotebooks.length > 0 || showNewCard) && (
                        <section>
                            <SectionTitle
                                label={filter === 'favorites' ? 'Favoriler' : 'Defterler'}
                                count={filteredNotebooks.length}
                            />
                            <div className="grid gap-x-5 gap-y-7 [grid-template-columns:repeat(auto-fill,minmax(180px,1fr))]">
                                {showNewCard && (
                                    <button
                                        type="button"
                                        onClick={() => void createNotebook('notebook')}
                                        className="group flex flex-col text-left focus-visible:outline-none"
                                    >
                                        <span className="h-[176px] w-full rounded-2xl border-2 border-dashed border-outline-variant flex flex-col items-center justify-center gap-2 text-on-surface-variant group-hover:border-primary/50 group-hover:text-primary group-hover:bg-primary/[0.03] group-focus-visible:ring-2 group-focus-visible:ring-primary/40 transition-colors">
                                            <span className="w-11 h-11 rounded-full bg-surface-container-high group-hover:bg-primary/10 flex items-center justify-center transition-colors">
                                                <Plus className="w-5 h-5" />
                                            </span>
                                            <span className="text-[13px] font-semibold">Yeni defter</span>
                                        </span>
                                    </button>
                                )}
                                {filteredNotebooks.map((n) => (
                                    <div
                                        key={n.id}
                                        {...activate(() => setOpenNotebookId(n.id))}
                                        aria-label={`${n.title} defterini aç`}
                                        className="group flex flex-col cursor-pointer rounded-2xl focus-visible:outline-none"
                                    >
                                        <div className="relative h-[176px] rounded-2xl bg-surface-container-high/80 flex items-center justify-center p-5 transition-colors group-hover:bg-primary/[0.06] group-focus-visible:ring-2 group-focus-visible:ring-primary/50">
                                            <NotebookCover notebook={n} />
                                            <FavoriteButton n={n} className="absolute top-2 right-2 bg-white/90 shadow-sm" />
                                        </div>
                                        <div className="flex items-start gap-1 pt-2.5 pl-1">
                                            <div className="min-w-0 flex-1">
                                                <p className="text-[14px] font-semibold text-on-surface truncate" title={n.title}>
                                                    {n.title}
                                                </p>
                                                <p className="text-[12px] text-on-surface-variant flex items-center gap-1.5 min-w-0">
                                                    <KindDot notebook={n} />
                                                    <span className="truncate" title={formatDate(n.updated_at || n.created_at)}>
                                                        {relativeDate(n.updated_at || n.created_at)} · {n.page_count || 1} sf.
                                                    </span>
                                                </p>
                                                {needle && (
                                                    <p className="text-[11.5px] text-on-surface-variant/80 truncate flex items-center gap-1 mt-0.5">
                                                        <Folder className="w-3 h-3" /> {folderPath(n.parent_id)}
                                                    </p>
                                                )}
                                            </div>
                                            <div className="-mt-1">{notebookMenu(n)}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}

                    {showActivities && (
                        <section>
                            <SectionTitle label="Etkinlikler" count={visibleActivities.length} />
                            <div className="grid gap-x-5 gap-y-7 [grid-template-columns:repeat(auto-fill,minmax(200px,1fr))]">
                                {visibleActivities.map((a) => (
                                    <div
                                        key={a.id}
                                        {...activate(() => setPreviewActivityId(a.id))}
                                        className="group flex flex-col cursor-pointer rounded-2xl focus-visible:outline-none"
                                    >
                                        <div
                                            className="h-[140px] rounded-2xl flex items-center justify-center overflow-hidden bg-orange-50 bg-cover bg-center ring-1 ring-inset ring-black/5 group-hover:shadow-[0_8px_22px_rgba(15,23,42,0.12)] group-focus-visible:ring-2 group-focus-visible:ring-primary/50 transition-shadow"
                                            style={a.image_url ? { backgroundImage: `url(${a.image_url})` } : undefined}
                                        >
                                            {!a.image_url && <MonitorPlay className="w-8 h-8 text-orange-500" />}
                                        </div>
                                        <div className="flex items-start gap-1 pt-2.5 pl-1">
                                            <div className="min-w-0 flex-1">
                                                <p className="text-[14px] font-semibold text-on-surface truncate">{a.title}</p>
                                                <p className="text-[12px] text-on-surface-variant truncate">{activityMeta(a)}</p>
                                            </div>
                                            <div className="-mt-1">{activityMenu(a)}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}
                </div>
            ) : (
                <div className="bg-white border border-outline-variant rounded-[20px] overflow-visible">
                    <div className="hidden md:grid grid-cols-[minmax(0,1fr)_130px_90px_150px_84px] items-center gap-4 px-4 h-10 border-b border-outline-variant text-[11.5px] font-bold uppercase tracking-[0.06em] text-on-surface-variant">
                        <span className="pl-[52px]">Ad</span>
                        <span>Tür</span>
                        <span>Sayfa</span>
                        <span>Son değişiklik</span>
                        <span />
                    </div>
                    {showFolders &&
                        visibleFolders.map((f) => {
                            const color = f.color || '#3b82f6';
                            return (
                                <div
                                    key={f.id}
                                    {...activate(() => enterFolder(f.id))}
                                    className={cn(LIST_ROW, 'group')}
                                >
                                    <div className="flex items-center gap-3 min-w-0">
                                        <span
                                            className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                                            style={{ backgroundColor: `${color}1a`, color }}
                                        >
                                            <Folder className="w-5 h-5" fill={color} fillOpacity={0.9} />
                                        </span>
                                        <div className="min-w-0">
                                            <p className="text-[14px] font-semibold text-on-surface truncate">{f.name}</p>
                                            <p className="text-[12px] text-on-surface-variant truncate md:hidden">
                                                {folderCountLabel(countsFor(f.id))}
                                            </p>
                                        </div>
                                    </div>
                                    <span className="hidden md:block text-[13px] text-on-surface-variant">Klasör</span>
                                    <span className="hidden md:block text-[13px] text-on-surface-variant truncate">
                                        {folderCountLabel(countsFor(f.id), true)}
                                    </span>
                                    <span className="hidden md:block text-[13px] text-on-surface-variant" title={formatDate(f.created_at)}>
                                        {relativeDate(f.created_at)}
                                    </span>
                                    <div className="flex justify-end">{folderMenu(f)}</div>
                                </div>
                            );
                        })}
                    {filteredNotebooks.map((n) => (
                        <div
                            key={n.id}
                            {...activate(() => setOpenNotebookId(n.id))}
                            className={cn(LIST_ROW, 'group')}
                        >
                            <div className="flex items-center gap-3 min-w-0">
                                <span className="w-10 h-10 rounded-xl bg-surface-container-high flex items-center justify-center flex-shrink-0 p-1.5">
                                    <NotebookCover notebook={n} small />
                                </span>
                                <div className="min-w-0">
                                    <p className="text-[14px] font-semibold text-on-surface truncate">{n.title}</p>
                                    <p className="text-[12px] text-on-surface-variant truncate md:hidden">
                                        {kindLabel(n)} · {n.page_count || 1} sf. · {relativeDate(n.updated_at || n.created_at)}
                                    </p>
                                    {needle && (
                                        <p className="text-[11.5px] text-on-surface-variant/80 truncate hidden md:flex items-center gap-1">
                                            <Folder className="w-3 h-3" /> {folderPath(n.parent_id)}
                                        </p>
                                    )}
                                </div>
                            </div>
                            <span className="hidden md:flex items-center gap-1.5 text-[13px] text-on-surface-variant">
                                <KindDot notebook={n} /> {kindLabel(n)}
                            </span>
                            <span className="hidden md:block text-[13px] text-on-surface-variant">{n.page_count || 1}</span>
                            <span className="hidden md:block text-[13px] text-on-surface-variant" title={formatDate(n.updated_at || n.created_at)}>
                                {relativeDate(n.updated_at || n.created_at)}
                            </span>
                            <div className="flex items-center justify-end">
                                <FavoriteButton n={n} />
                                {notebookMenu(n)}
                            </div>
                        </div>
                    ))}
                    {showActivities &&
                        visibleActivities.map((a) => (
                            <div
                                key={a.id}
                                {...activate(() => setPreviewActivityId(a.id))}
                                className={cn(LIST_ROW, 'group')}
                            >
                                <div className="flex items-center gap-3 min-w-0">
                                    <span
                                        className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 bg-orange-50 text-orange-500 bg-cover bg-center"
                                        style={a.image_url ? { backgroundImage: `url(${a.image_url})` } : undefined}
                                    >
                                        {!a.image_url && <MonitorPlay className="w-[18px] h-[18px]" />}
                                    </span>
                                    <div className="min-w-0">
                                        <p className="text-[14px] font-semibold text-on-surface truncate">{a.title}</p>
                                        <p className="text-[12px] text-on-surface-variant truncate">{activityMeta(a)}</p>
                                    </div>
                                </div>
                                <span className="hidden md:block text-[13px] text-on-surface-variant">Etkinlik</span>
                                <span className="hidden md:block text-[13px] text-on-surface-variant">—</span>
                                <span className="hidden md:block text-[13px] text-on-surface-variant">—</span>
                                <div className="flex justify-end">{activityMenu(a)}</div>
                            </div>
                        ))}
                </div>
            )}

            {/* Taşıma penceresi */}
            <Modal
                isOpen={!!moveTarget}
                onClose={() => setMoveTarget(null)}
                title={moveTarget ? `"${moveTarget.name}" taşı` : 'Taşı'}
            >
                <div className="flex flex-col gap-1 max-h-[50vh] overflow-y-auto">
                    {moveOptions.map((opt) => {
                        const disabled = opt.id !== null && blockedForMove.has(opt.id);
                        return (
                            <button
                                key={opt.id ?? 'root'}
                                disabled={disabled}
                                onClick={() => applyMove(opt.id)}
                                style={{ paddingLeft: 12 + opt.depth * 16 }}
                                className={cn(
                                    'flex items-center gap-2.5 pr-3 py-2.5 rounded-xl text-[13.5px] font-medium text-left transition-colors',
                                    disabled
                                        ? 'opacity-35 cursor-not-allowed'
                                        : 'hover:bg-surface-container-high text-on-surface'
                                )}
                            >
                                {opt.id === null ? (
                                    <Home className="w-4 h-4 text-on-surface-variant" />
                                ) : (
                                    <Folder className="w-4 h-4 text-blue-500" fill="#3b82f6" />
                                )}
                                {opt.label}
                            </button>
                        );
                    })}
                </div>
            </Modal>

            {/* Etkinlik seçici */}
            <ActivityPicker
                isOpen={isPickerOpen && !!currentFolderId}
                onClose={() => setIsPickerOpen(false)}
                activities={activities}
                folderName={currentFolder?.name || 'Klasör'}
                existingIds={activityIdsHere}
                onAdd={addActivitiesToFolder}
            />

            {/* Etkinliğin klasörleri */}
            {folderEditActivity && (
                <ActivityFolderDialog
                    isOpen
                    onClose={() => setFolderEditActivityId(null)}
                    activityTitle={folderEditActivity.title}
                    folders={folderOptions}
                    selectedIds={activityFolderIds(folderEditActivity)}
                    onSave={(ids) => saveActivityFolders(folderEditActivity.id, ids)}
                />
            )}

            {/* Etkinlik önizleme */}
            {previewActivity && (
                <ActivityPreviewModal
                    activity={previewActivity}
                    onClose={() => setPreviewActivityId(null)}
                />
            )}

            {/* Editör */}
            {openNotebook && (
                <NotebookEditor
                    key={openNotebook.id}
                    notebook={openNotebook}
                    onClose={() => setOpenNotebookId(null)}
                    onMetaChange={(patch) => {
                        return notebooksHandler.update(openNotebook.id, patch).catch((err) => {
                            toast.error('Defter bilgileri kaydedilemedi. Lütfen tekrar deneyin.');
                            throw err;
                        });
                    }}
                />
            )}
        </div>
    );
}
