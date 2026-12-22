// src/App.tsx — İÇERİK MERKEZİ: Ünite Rafı + Ders Modu
// ─────────────────────────────────────────────────────────────────────
// Bu dosya, mevcut App.tsx'in TÜM MANTIĞINI korur (Firebase sync, filtreler,
// önizleme, ekleme/düzenleme/silme, link/HTML kopyalama, öğrenci görünümü) ve
// düzeni "İçerik Merkezi — Ünite Rafı + Ders Modu" tasarımına çevirir:
//   • Üst başlık = <Navbar/> (marka + sekmeler + Ctrl+K arama + Ders Modu)
//   • Sol kütüphane ağacı: Tüm İçerikler · Son kullanılanlar · Sınıf → Ünite ·
//     Branşlar · İçerik Türü · Etiketler
//   • Breadcrumb + koyu "Devam eden ders" şeridi + tür çipleri/sıralama
//   • Ünite başlıklı raflar (gruplanmış ızgara) + Son kullanılanlar
// ─────────────────────────────────────────────────────────────────────
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Home, X } from 'lucide-react';
import { useFirestore, watchDocById } from './lib/firebase';
import { useDebounce } from './hooks/useDebounce';
import { useFullscreen } from './hooks/useFullscreen';
import { useRecentActivities } from './hooks/useRecentActivities';
import { Navbar, type MainView } from './components/common/Navbar';
import { Modal } from './components/common/Modal';
import { useToast } from './components/common/useToast';
import { useConfirm } from './components/common/useConfirm';
import { ActivityCard } from './components/activities/ActivityCard';
import { ActivityQrModal } from './components/activities/ActivityQrModal';
import { ResultsModal } from './components/activities/ResultsModal';
import { ActivityForm, type ActivityFormValues } from './components/activities/ActivityForm';
import { ActivityPreviewModal } from './components/activities/ActivityPreviewModal';
import { StudentPortal } from './components/student/StudentPortal';
import { NotebooksView } from './components/notebooks/NotebooksView';
import { ActivityFolderDialog } from './components/notebooks/ActivityFolderDialog';
import { activityFolderIds } from './components/notebooks/activityFolders';
import { LibraryTree } from './components/content/LibraryTree';
import { LessonModeBar } from './components/content/LessonModeBar';
import { NotebookViewer } from './components/notebooks/NotebookViewer';
import { copyText } from './utils/clipboard';
import { ContentFilterBar, type SortBy } from './components/content/ContentFilterBar';
import { RecentActivities } from './components/content/RecentActivities';
import { formatGradeLevel } from './constants/education';
import { subjectColor } from './constants/appearance';
import { GEOMETRI_10_ACTIVITIES, DEFAULT_GEOMETRI_FOLDERS } from './constants/activities-10-geometri';
import { DNA_GENETICS_ACTIVITY } from './constants/activities-8-dna';
import type { Activity, DriveFolder, Unit } from './types';

const LESSON_MODE_KEY = 'icerik-merkezi:lesson-mode';
/** Bir sayfada gösterilecek raf (ünite) sayısı. */
const SHELVES_PER_PAGE = 6;

// Firebase boşken gösterilecek yedek (mock) veri — orijinal tam liste korundu.
const MOCK_ACTIVITIES: Activity[] = [
    {
        id: 'mock1',
        title: 'Kuantum Alanları',
        description: 'Elektronların gizemli dünyasını interaktif simülasyonla deneyimleyin.',
        category: 'Simülasyon',
        subject: 'Fizik',
        grade_level: '12',
        unit: 'Modern Fizik',
        tags: 'kuantum, fizik, atom',
        is_test: false,
        image_url: '/images/quantum_glow.png',
    },
    {
        id: 'mock2',
        title: 'Genetik Temeller',
        description: 'DNA sarmalı ve kalıtımın mekanizmalarını derinlemesine inceleyin.',
        category: 'Ders Notları',
        subject: 'Biyoloji',
        grade_level: '10',
        unit: 'Kalıtım',
        tags: 'dna, genetik, biyoloji',
        is_test: false,
        image_url: '/images/dna_helix.png',
    },
    {
        id: 'mock3',
        title: 'Mars Kolonisi',
        description: 'Kızıl gezegende sürdürülebilir bir yaşam alanı inşa etme simülasyonu.',
        category: 'Simülasyon',
        subject: 'Fen Bilimleri',
        grade_level: '9',
        unit: 'Güneş Sistemi',
        tags: 'mars, uzay, koloni',
        is_test: false,
    },
    {
        id: 'mock4',
        title: 'Asit-Baz Dengesi',
        description: 'Etkileşimli titrasyon deneyi.',
        category: 'Laboratuvar',
        subject: 'Kimya',
        grade_level: '11',
        unit: 'Asitler ve Bazlar',
        tags: 'kimya, asit, baz',
        is_test: false,
    },
    {
        id: 'mock5',
        title: 'Haftalık Test',
        description: 'Fizik ve Kimya üzerine haftalık değerlendirme testi.',
        category: 'Test',
        subject: 'Fizik',
        grade_level: '11',
        unit: 'Asitler ve Bazlar',
        tags: 'fizik, kimya, test',
        is_test: true,
    },
    {
        id: 'mock6',
        title: 'Küresel Isınma Haritası',
        description: 'Son 50 yıldaki iklim değişikliği verilerini dünya haritası üzerinde inceleyin.',
        category: 'Simülasyon',
        subject: 'Sosyal Bilgiler',
        grade_level: '9',
        unit: 'İklim ve Çevre',
        tags: 'iklim, dünya, çevre',
        is_test: false,
        image_url: '/images/holo_world_map.png',
    },
    {
        id: 'mock7',
        title: 'Matematik Lab',
        description: 'Matematik formüllerini görselleştirin.',
        category: 'Laboratuvar',
        subject: 'Matematik',
        grade_level: '8',
        unit: 'Cebirsel İfadeler',
        tags: 'matematik, geometri',
        is_test: false,
    },
    {
        id: 'mock8',
        title: 'Zihin Oyunları',
        description: 'Mantık ve problem çözme becerilerinizi geliştirin.',
        category: 'Oyun',
        subject: 'Matematik',
        grade_level: '8',
        unit: 'Cebirsel İfadeler',
        tags: 'mantık, bulmaca',
        is_test: false,
    },
    {
        id: 'mock9',
        title: 'Mikro Dünya',
        description: 'Mikroskobik organizmaları keşfedin.',
        category: 'Laboratuvar',
        subject: 'Biyoloji',
        grade_level: '10',
        unit: 'Kalıtım',
        tags: 'mikroskop, hücre',
        is_test: false,
    },
    ...GEOMETRI_10_ACTIVITIES,
];

const GUNES_SISTEMI_ACTIVITY: Activity = {
    id: 'planetaryum-3d',
    title: '3D Güneş Sistemi Planetaryumu',
    description: '8 gezegen, 3D yörüngeler, 23.5° eksen eğikliğiyle mevsimler, tutulmalar ve yerçekimi laboratuvarı.',
    category: 'Simülasyon',
    subject: 'Fen Bilimleri',
    grade_level: '7',
    unit: 'Güneş Sistemi ve Ötesi',
    tags: 'uzay, gezegenler, güneş sistemi, 3d, mevsimler, tutulmalar, yerçekimi, planetaryum',
    is_test: false,
    html_code: '<iframe src="/gunes-sistemi/?tab=planetaryum" style="width:100%;height:100%;border:none;min-height:720px;border-radius:16px;" allowfullscreen></iframe>',
    content_mode: 'raw_html',
    created_at: '2026-09-18T14:40:00Z',
};

const NASA_SOLAR_ACTIVITY: Activity = {
    id: 'nasa-eyes-solar',
    title: 'NASA Eyes: Canlı Güneş Sistemi',
    description: 'NASA JPL canlı telemetrisiyle James Webb, Perseverance, Voyager sondaları, gezegenler ve asteroitler.',
    category: 'Simülasyon',
    subject: 'Fen Bilimleri',
    grade_level: '7',
    unit: 'Güneş Sistemi ve Ötesi',
    tags: 'uzay, gezegenler, nasa, nasa eyes, uzay sondaları, james webb, perseverance, canlı simülasyon',
    is_test: false,
    html_code: '<iframe src="/gunes-sistemi/?tab=nasa-solar" style="width:100%;height:100%;border:none;min-height:720px;border-radius:16px;" allowfullscreen></iframe>',
    content_mode: 'raw_html',
    created_at: '2026-09-19T10:00:00Z',
};

const NASA_EARTH_ACTIVITY: Activity = {
    id: 'nasa-eyes-earth',
    title: 'NASA Eyes: Canlı Dünya & Uydular',
    description: 'Yörüngedeki aktif yapay uydular (ISS, Landsat), anlık küresel sıcaklık, CO₂ ve ozon tabakası göstergeleri.',
    category: 'Simülasyon',
    subject: 'Fen Bilimleri',
    grade_level: '7',
    unit: 'Güneş Sistemi ve Ötesi',
    tags: 'dünya, uydular, yapay uydular, uzay araştırmaları, iklim, co2, ozon, küresel ısınma, nasa eyes',
    is_test: false,
    html_code: '<iframe src="/gunes-sistemi/?tab=nasa-earth" style="width:100%;height:100%;border:none;min-height:720px;border-radius:16px;" allowfullscreen></iframe>',
    content_mode: 'raw_html',
    created_at: '2026-09-19T10:05:00Z',
};

const NASA_ISS_ACTIVITY: Activity = {
    id: 'nasa-eyes-iss',
    title: 'NASA Eyes: Uluslararası Uzay İstasyonu (ISS)',
    description: 'Dünya yörüngesindeki ISS Uzay İstasyonu’nun anlık konumu, Dünya üzerinden geçiş rotası, irtifası ve canlı telemetrisi.',
    category: 'Simülasyon',
    subject: 'Fen Bilimleri',
    grade_level: '7',
    unit: 'Güneş Sistemi ve Ötesi',
    tags: 'iss, uzay istasyonu, yapay uydu, astronot, uzay araştırmaları, canlı takip, nasa eyes',
    is_test: false,
    html_code: '<iframe src="/gunes-sistemi/?tab=nasa-iss" style="width:100%;height:100%;border:none;min-height:720px;border-radius:16px;" allowfullscreen></iframe>',
    content_mode: 'raw_html',
    created_at: '2026-09-19T10:12:00Z',
};

const NASA_ASTEROIDS_ACTIVITY: Activity = {
    id: 'nasa-eyes-asteroids',
    title: 'NASA Eyes: Asteroitler & Gezegen Savunması',
    description: 'Dünyaya Yakın Cisimler (NEO), potansiyel tehlikeli göktaşları, DART gezegen savunma görevi ve kuyruklu yıldız yörüngeleri.',
    category: 'Simülasyon',
    subject: 'Fen Bilimleri',
    grade_level: '7',
    unit: 'Güneş Sistemi ve Ötesi',
    tags: 'asteroitler, meteor, göktaşı, kuyruklu yıldız, neo, pha, gezegen savunma, dart, uzay, nasa eyes',
    is_test: false,
    html_code: '<iframe src="/gunes-sistemi/?tab=nasa-asteroids" style="width:100%;height:100%;border:none;min-height:720px;border-radius:16px;" allowfullscreen></iframe>',
    content_mode: 'raw_html',
    created_at: '2026-09-19T10:15:00Z',
};

const NASA_EXO_ACTIVITY: Activity = {
    id: 'nasa-eyes-exo',
    title: 'NASA Eyes: Ötegezegenler (Exoplanets)',
    description: 'Samanyolu Galaksisi ve ötesinde keşfedilen 5000+ ötegezegen, yabancı yıldız sistemleri ve yaşanabilir bölgeler.',
    category: 'Simülasyon',
    subject: 'Fen Bilimleri',
    grade_level: '7',
    unit: 'Güneş Sistemi ve Ötesi',
    tags: 'ötegezegenler, exoplanets, galaksi, samanyolu, yaşanabilir bölge, uzay araştırmaları, nasa eyes, yabancı dünyalar',
    is_test: false,
    html_code: '<iframe src="/gunes-sistemi/?tab=nasa-exo" style="width:100%;height:100%;border:none;min-height:720px;border-radius:16px;" allowfullscreen></iframe>',
    content_mode: 'raw_html',
    created_at: '2026-09-19T10:10:00Z',
};

const STARS_100K_ACTIVITY: Activity = {
    id: 'stars-100k-galaxy',
    title: '100.000 Yıldız: Samanyolu Galaksisi (3D WebGL)',
    description: 'Güneş ve yakınındaki 100.000 yıldızın gerçek astronomik konumları, tayf türleri ve galaktik ölçekte 3D etkileşimli WebGL haritası.',
    category: 'Simülasyon',
    subject: 'Fen Bilimleri',
    grade_level: '7',
    unit: 'Güneş Sistemi ve Ötesi',
    tags: 'yıldızlar, samanyolu, galaksi, webgl, 100000 stars, chrome experiments, uzay, astronomi',
    is_test: false,
    html_code: '<iframe src="/gunes-sistemi/?tab=stars-100k" style="width:100%;height:100%;border:none;min-height:720px;border-radius:16px;" allowfullscreen></iframe>',
    content_mode: 'raw_html',
    created_at: '2026-09-19T13:00:00Z',
};

const EARTH_NULLSCHOOL_ACTIVITY: Activity = {
    id: 'earth-nullschool-climate',
    title: 'Earth Nullschool: Canlı Rüzgar & Okyanus Akıntıları',
    description: 'Süperbilgisayar modelleriyle güncellenen gerçek zamanlı küresel rüzgar akımları, okyanus dalgaları, sıcaklık ve atmosferik hava olayları küresi.',
    category: 'Simülasyon',
    subject: 'Fen Bilimleri',
    grade_level: '8',
    unit: 'Mevsimler ve İklim',
    tags: 'rüzgar, okyanus, iklim, hava durumu, atmosfer, earth nullschool, fırtına, jet stream',
    is_test: false,
    html_code: '<iframe src="/gunes-sistemi/?tab=earth-nullschool" style="width:100%;height:100%;border:none;min-height:720px;border-radius:16px;" allowfullscreen></iframe>',
    content_mode: 'raw_html',
    created_at: '2026-09-19T13:05:00Z',
};

const SIZE_OF_SPACE_ACTIVITY: Activity = {
    id: 'size-of-space-nealfun',
    title: 'The Size of Space: Evrenin Ölçeği & Boyutlar',
    description: 'Astronottan başlayarak ISS, Ay, Dünya, Güneş, dev yıldızlar, nebulalar ve 93 milyar ışık yılı gözlemlenebilir evrene uzanan ölçek simülasyonu.',
    category: 'Simülasyon',
    subject: 'Fen Bilimleri',
    grade_level: '7',
    unit: 'Güneş Sistemi ve Ötesi',
    tags: 'evrenin boyutu, size of space, neal fun, astronomi, ışık yılı, galaksiler, ölçek',
    is_test: false,
    html_code: '<iframe src="/gunes-sistemi/?tab=size-of-space" style="width:100%;height:100%;border:none;min-height:720px;border-radius:16px;" allowfullscreen></iframe>',
    content_mode: 'raw_html',
    created_at: '2026-09-19T13:10:00Z',
};

const MATHIGON_POLYPAD_ACTIVITY: Activity = {
    id: 'mathigon-polypad-canvas',
    title: 'Mathigon Polypad: Sanal Matematik & Geometri Tuvali',
    description: 'Geometrik şekiller, kesir çubukları, cebir karoları, tangram, koordinat düzlemi ve sanal matematik manipülatifleri tuvali.',
    category: 'Uygulama',
    subject: 'Matematik',
    grade_level: '5',
    unit: 'Geometrik Cisimler ve Hacim Ölçme',
    tags: 'polypad, mathigon, geometri, manipülatif, kesirler, cebir, tangram, koordinat, çizim',
    is_test: false,
    html_code: '<iframe src="/geometri/?mode=polypad" style="width:100%;height:100%;border:none;min-height:720px;border-radius:16px;" allowfullscreen></iframe>',
    content_mode: 'raw_html',
    created_at: '2026-09-19T13:15:00Z',
};

const NEAL_DEEP_SEA_ACTIVITY: Activity = {
    id: 'the-deep-sea-ocean',
    title: 'The Deep Sea: Okyanusun Derinlikleri & Basınç',
    description: 'Yüzeyden 11.000 metre Mariana Çukuru’na iniş: Hidrostatik basınç (1-1100 atm), fotosentez sınırı ve derin deniz canlılarının adaptasyonları.',
    category: 'Simülasyon',
    subject: 'Fen Bilimleri',
    grade_level: '8',
    unit: 'Basınç',
    tags: 'okyanus, derin deniz, mariana çukuru, sıvı basıncı, the deep sea, neal fun, adaptasyon, ekoloji',
    is_test: false,
    html_code: '<iframe src="/deneyler/okyanusun-derinlikleri.html" style="width:100%;height:100%;border:none;min-height:720px;border-radius:16px;" allowfullscreen></iframe>',
    content_mode: 'raw_html',
    created_at: '2026-09-19T13:20:00Z',
};

const AKIL_OYUNLARI_ACTIVITY: Activity = {
    id: 'akil-oyunlari-atolyem',
    title: 'Matematiksel Akıl Oyunları Atölyesi',
    description: 'Hanoi Kuleleri, KenKen, Nim Stratejisi, Euler Köprüleri, 24 Oyunu ve Sihirli Piramit zeka oyunları.',
    category: 'Oyun',
    subject: 'Matematik',
    grade_level: '8',
    unit: 'Mantık ve Akıl Yürütme',
    tags: 'zeka oyunları, akıl oyunları, hanoi, kenken, nim, euler, matematik, algoritma',
    is_test: false,
    html_code: '<iframe src="/akil-oyunlari/" style="width:100%;height:100%;border:none;min-height:720px;border-radius:16px;" allowfullscreen></iframe>',
    content_mode: 'raw_html',
    created_at: '2026-09-18T21:20:00Z',
};

interface Shelf {
    key: string;
    title: string;
    color: string;
    grades: string;
    items: Activity[];
}

interface AppProps {
    /** Atölye ana sayfasına dönüş; kabuk dışından açıldığında verilmez. */
    onExitToPortal?: () => void;
    /**
     * Açık bölüm, atölye kabuğundan gelir (İçerikler ↔ Defterlerim). Verilmezse
     * uygulama bölümü kendi içinde tutar; böylece kabuk dışında da çalışır.
     */
    view?: MainView;
    /** Sekme değiştiğinde kabuğa haber verir; adres çubuğu buna göre güncellenir. */
    onViewChange?: (v: MainView) => void;
}

export default function App({ onExitToPortal, view: viewProp, onViewChange }: AppProps = {}) {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    if (id && ['student', 'notebook'].includes(params.get('view') || '')) {
        if (id.includes('/') || !id.trim()) return <SharedContentError />;
        return params.get('view') === 'notebook'
            ? <NotebookViewer notebookId={id} />
            : <SharedActivity key={id} id={id} />;
    }
    return <Library onExitToPortal={onExitToPortal} view={viewProp} onViewChange={onViewChange} />;
}

function SharedContentError({ failed = false }: { failed?: boolean }) {
    return <main className="flex min-h-[100svh] flex-col items-center justify-center gap-4 bg-slate-50 p-6 text-center text-slate-800">
        <h1 role="alert" className="text-xl font-bold">{failed ? 'İçerik yüklenemedi' : 'İçerik bulunamadı'}</h1>
        <p>{failed ? 'Bağlantınızı kontrol edip tekrar deneyin.' : 'Bağlantı hatalı olabilir veya içerik kaldırılmış olabilir.'}</p>
        <button className="rounded-xl bg-indigo-600 px-5 py-3 text-white" onClick={() => location.reload()}>Tekrar dene</button>
        <a className="font-semibold text-indigo-700" href="/?view=ogrenci">Çalışmalarıma dön</a>
    </main>;
}

function SharedActivity({ id }: { id: string }) {
    const [activity, setActivity] = useState<Activity | null>();
    const [failed, setFailed] = useState(false);
    useEffect(() => {
        const fallback = [...MOCK_ACTIVITIES, DNA_GENETICS_ACTIVITY, GUNES_SISTEMI_ACTIVITY,
            NASA_SOLAR_ACTIVITY, NASA_EARTH_ACTIVITY, NASA_ISS_ACTIVITY, NASA_ASTEROIDS_ACTIVITY,
            NASA_EXO_ACTIVITY, STARS_100K_ACTIVITY, EARTH_NULLSCHOOL_ACTIVITY, SIZE_OF_SPACE_ACTIVITY,
            MATHIGON_POLYPAD_ACTIVITY, NEAL_DEEP_SEA_ACTIVITY, AKIL_OYUNLARI_ACTIVITY].find(item => item.id === id);
        return watchDocById<Activity>('activities', id, data => setActivity(data ?? fallback ?? null),
            () => fallback ? setActivity(fallback) : setFailed(true));
    }, [id]);
    if (failed || activity === null) return <SharedContentError failed={failed} />;
    if (!activity) return <p role="status" className="p-8 text-center">Yükleniyor…</p>;
    return <StudentPortal act={activity} />;
}

function Library({ onExitToPortal, view: viewProp, onViewChange }: AppProps) {
    // Bölüm kabuktan geliyorsa onu izleriz; gelmiyorsa kendi state'imizi kullanırız.
    const [ownView, setOwnView] = useState<MainView>('content');
    const mainView = viewProp ?? ownView;
    const setMainView = useCallback(
        (v: MainView) => {
            setOwnView(v);
            onViewChange?.(v);
        },
        [onViewChange]
    );
    const [activities, setActivities] = useState<Activity[]>([]);
    const [units, setUnits] = useState<Unit[]>([]);
    const [folders, setFolders] = useState<DriveFolder[]>([]);
    const [search, setSearch] = useState('');
    const debouncedSearch = useDebounce(search, 200);
    const [previewId, setPreviewId] = useState<string | null>(null);
    const [showResultsId, setShowResultsId] = useState<string | null>(null);
    const [qrActivityId, setQrActivityId] = useState<string | null>(null);
    const [folderActivityId, setFolderActivityId] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedTag, setSelectedTag] = useState<string | null>(null);
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
    const [selectedGradeLevel, setSelectedGradeLevel] = useState<string | null>(null);
    const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
    const [selectedUnit, setSelectedUnit] = useState<string | null>(null);
    const [openGrades, setOpenGrades] = useState<Record<string, boolean>>({});
    const [sortBy, setSortBy] = useState<SortBy>('unit');
    const [isLessonMode, setIsLessonMode] = useState(() => {
        try { return localStorage.getItem(LESSON_MODE_KEY) !== '0'; } catch { return true; }
    });
    const [isTreeOpen, setIsTreeOpen] = useState(false);
    const [isActivityOpen, setIsActivityOpen] = useState(false);
    const [editItem, setEditItem] = useState<Activity | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [page, setPage] = useState(1);

    const searchRef = useRef<HTMLInputElement>(null);
    const activitiesHandler = useFirestore<Activity>('activities');
    const unitsHandler = useFirestore<Unit>('units');
    const foldersHandler = useFirestore<DriveFolder>('folders');
    const toast = useToast();
    const confirm = useConfirm();
    const fullscreen = useFullscreen();
    const { recents, markOpened } = useRecentActivities();

    useEffect(() => {
        const unsub = activitiesHandler.sync((data) => {
            const list = data && data.length > 0 ? [...data] : [...MOCK_ACTIVITIES];
            if (!list.some((a) => a.id === DNA_GENETICS_ACTIVITY.id)) {
                list.unshift(DNA_GENETICS_ACTIVITY);
            }
            // 10. Sınıf Geometrik Şekiller etkinliklerinin kütüphanede daima bulunmasını sağla
            for (const ga of GEOMETRI_10_ACTIVITIES) {
                if (!list.some((a) => a.id === ga.id || a.title === ga.title)) {
                    list.unshift(ga);
                }
            }
            if (!list.some((a) => a.id === GUNES_SISTEMI_ACTIVITY.id || a.title === GUNES_SISTEMI_ACTIVITY.title)) {
                list.unshift(GUNES_SISTEMI_ACTIVITY);
            }
            if (!list.some((a) => a.id === NASA_SOLAR_ACTIVITY.id || a.title === NASA_SOLAR_ACTIVITY.title)) {
                list.unshift(NASA_SOLAR_ACTIVITY);
            }
            if (!list.some((a) => a.id === NASA_EARTH_ACTIVITY.id || a.title === NASA_EARTH_ACTIVITY.title)) {
                list.unshift(NASA_EARTH_ACTIVITY);
            }
            if (!list.some((a) => a.id === NASA_ISS_ACTIVITY.id || a.title === NASA_ISS_ACTIVITY.title)) {
                list.unshift(NASA_ISS_ACTIVITY);
            }
            if (!list.some((a) => a.id === NASA_ASTEROIDS_ACTIVITY.id || a.title === NASA_ASTEROIDS_ACTIVITY.title)) {
                list.unshift(NASA_ASTEROIDS_ACTIVITY);
            }
            if (!list.some((a) => a.id === NASA_EXO_ACTIVITY.id || a.title === NASA_EXO_ACTIVITY.title)) {
                list.unshift(NASA_EXO_ACTIVITY);
            }
            if (!list.some((a) => a.id === STARS_100K_ACTIVITY.id || a.title === STARS_100K_ACTIVITY.title)) {
                list.unshift(STARS_100K_ACTIVITY);
            }
            if (!list.some((a) => a.id === EARTH_NULLSCHOOL_ACTIVITY.id || a.title === EARTH_NULLSCHOOL_ACTIVITY.title)) {
                list.unshift(EARTH_NULLSCHOOL_ACTIVITY);
            }
            if (!list.some((a) => a.id === SIZE_OF_SPACE_ACTIVITY.id || a.title === SIZE_OF_SPACE_ACTIVITY.title)) {
                list.unshift(SIZE_OF_SPACE_ACTIVITY);
            }
            if (!list.some((a) => a.id === MATHIGON_POLYPAD_ACTIVITY.id || a.title === MATHIGON_POLYPAD_ACTIVITY.title)) {
                list.unshift(MATHIGON_POLYPAD_ACTIVITY);
            }
            if (!list.some((a) => a.id === NEAL_DEEP_SEA_ACTIVITY.id || a.title === NEAL_DEEP_SEA_ACTIVITY.title)) {
                list.unshift(NEAL_DEEP_SEA_ACTIVITY);
            }
            if (!list.some((a) => a.id === AKIL_OYUNLARI_ACTIVITY.id || a.title === AKIL_OYUNLARI_ACTIVITY.title)) {
                list.unshift(AKIL_OYUNLARI_ACTIVITY);
            }
            setActivities(list);
            setIsLoading(false);
        });
        return () => unsub();
    }, [activitiesHandler]);

    useEffect(() => {
        const unsub = unitsHandler.sync((data) => {
            const list = data ? [...data] : [];
            if (!list.some((u) => u.grade_level === '10' && u.name === 'Geometrik Şekiller')) {
                list.push({
                    id: 'unit-10-geometrik-sekiller',
                    grade_level: '10',
                    subject: 'Matematik',
                    name: 'Geometrik Şekiller',
                });
            }
            if (!list.some((u) => u.grade_level === '7' && u.name === 'Güneş Sistemi ve Ötesi')) {
                list.push({
                    id: 'unit-7-gunes-sistemi',
                    grade_level: '7',
                    subject: 'Fen Bilimleri',
                    name: 'Güneş Sistemi ve Ötesi',
                });
            }
            if (!list.some((u) => u.grade_level === '8' && u.name === 'Mantık ve Akıl Yürütme')) {
                list.push({
                    id: 'unit-8-akil-oyunlari',
                    grade_level: '8',
                    subject: 'Matematik',
                    name: 'Mantık ve Akıl Yürütme',
                });
            }
            setUnits(list);
        });
        return () => unsub();
    }, [unitsHandler]);

    useEffect(() => {
        const unsub = foldersHandler.sync((data) => {
            const list = data && data.length > 0 ? [...data] : [];
            for (const df of DEFAULT_GEOMETRI_FOLDERS) {
                if (!list.some((f) => f.id === df.id || (f.name === df.name && f.parent_id === df.parent_id))) {
                    list.push(df);
                }
            }
            setFolders(list);
        });
        return () => unsub();
    }, [foldersHandler]);

    useEffect(() => {
        try { localStorage.setItem(LESSON_MODE_KEY, isLessonMode ? '1' : '0'); } catch { /* yoksay */ }
    }, [isLessonMode]);

    // Ctrl/⌘+K → arama alanına odaklan.
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setMainView('content');
                searchRef.current?.focus();
                searchRef.current?.select();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [setMainView]);

    // ── Türetilmiş listeler ───────────────────────────────────────────
    const allTags = useMemo(() => {
        const s = new Set<string>();
        activities.forEach((a) => a.tags?.split(',').map((t) => t.trim()).filter(Boolean).forEach((t) => s.add(t)));
        return Array.from(s).sort((a, b) => a.localeCompare(b, 'tr'));
    }, [activities]);

    const allCategories = useMemo(() => {
        const s = new Set<string>();
        activities.forEach((a) => s.add(a.category?.trim() || 'Genel'));
        return Array.from(s).sort((a, b) => a.localeCompare(b, 'tr'));
    }, [activities]);

    const subjectCounts = useMemo(() => {
        const m: Record<string, number> = {};
        activities.forEach((a) => { if (a.subject) m[a.subject] = (m[a.subject] || 0) + 1; });
        return m;
    }, [activities]);

    const gradeCounts = useMemo(() => {
        const m: Record<string, number> = {};
        activities.forEach((a) => { if (a.grade_level) m[a.grade_level] = (m[a.grade_level] || 0) + 1; });
        return m;
    }, [activities]);

    /** Sınıf → o sınıfta içeriği olan üniteler (alfabetik). */
    const unitsByGrade = useMemo(() => {
        const m: Record<string, Set<string>> = {};
        activities.forEach((a) => {
            if (!a.grade_level) return;
            const unit = a.unit?.trim();
            if (!unit) return;
            (m[a.grade_level] ||= new Set()).add(unit);
        });
        const out: Record<string, string[]> = {};
        Object.entries(m).forEach(([g, set]) => { out[g] = Array.from(set).sort((a, b) => a.localeCompare(b, 'tr')); });
        return out;
    }, [activities]);

    const unitCounts = useMemo(() => {
        const m: Record<string, number> = {};
        activities.forEach((a) => {
            const unit = a.unit?.trim();
            if (!a.grade_level || !unit) return;
            const key = `${a.grade_level}|${unit}`;
            m[key] = (m[key] || 0) + 1;
        });
        return m;
    }, [activities]);

    const needle = debouncedSearch.trim().toLocaleLowerCase('tr');

    const filteredActivities = useMemo(() => {
        return activities.filter((a) => {
            const hay = [a.title, a.description, a.category, formatGradeLevel(a.grade_level), a.subject, a.unit, a.tags]
                .filter(Boolean).join(' ').toLocaleLowerCase('tr');
            if (needle && !hay.includes(needle)) return false;
            // Arama doluyken ağaç filtreleri atlanır: arama tüm kütüphanede çalışır.
            if (!needle) {
                if (selectedGradeLevel && a.grade_level !== selectedGradeLevel) return false;
                if (selectedSubject && a.subject !== selectedSubject) return false;
                if (selectedUnit && (a.unit?.trim() || '') !== selectedUnit) return false;
            }
            if (selectedCategory && (a.category?.trim() || 'Genel') !== selectedCategory) return false;
            if (selectedTag) {
                const tags = a.tags ? a.tags.split(',').map((t) => t.trim()).filter(Boolean) : [];
                if (!tags.includes(selectedTag)) return false;
            }
            return true;
        });
    }, [activities, needle, selectedCategory, selectedGradeLevel, selectedSubject, selectedTag, selectedUnit]);

    /** Ünite başlıklı raflar. Ünitesi olmayan içerikler "Diğer" rafında toplanır. */
    const shelves = useMemo<Shelf[]>(() => {
        const map = new Map<string, Activity[]>();
        filteredActivities.forEach((a) => {
            const key = a.unit?.trim() || 'Diğer';
            const list = map.get(key);
            if (list) list.push(a);
            else map.set(key, [a]);
        });

        const out: Shelf[] = Array.from(map.entries()).map(([key, items]) => {
            const sorted = sortBy === 'title'
                ? [...items].sort((a, b) => a.title.localeCompare(b.title, 'tr'))
                : [...items].sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
            return {
                key,
                title: key,
                color: subjectColor(sorted[0]?.subject),
                grades: Array.from(new Set(sorted.map((i) => formatGradeLevel(i.grade_level)))).join(' · '),
                items: sorted,
            };
        });

        // "Diğer" her zaman en sonda; kalanlar ünite adına göre sıralanır.
        return out.sort((a, b) => {
            if (a.key === 'Diğer') return 1;
            if (b.key === 'Diğer') return -1;
            return a.title.localeCompare(b.title, 'tr');
        });
    }, [filteredActivities, sortBy]);

    const totalPages = Math.max(1, Math.ceil(shelves.length / SHELVES_PER_PAGE));
    const safePage = Math.min(page, totalPages);
    const pagedShelves = useMemo(
        () => shelves.slice((safePage - 1) * SHELVES_PER_PAGE, safePage * SHELVES_PER_PAGE),
        [shelves, safePage]
    );

    useEffect(() => { setPage(1); }, [debouncedSearch, selectedCategory, selectedGradeLevel, selectedSubject, selectedTag, selectedUnit, sortBy]);

    const activityById = useMemo(() => new Map(activities.map((a) => [a.id, a])), [activities]);
    const recentEntries = useMemo(
        () => recents
            .map((entry) => ({ entry, activity: activityById.get(entry.id) }))
            .filter((r): r is { entry: typeof r.entry; activity: Activity } => !!r.activity),
        [recents, activityById]
    );

    /** Ders Modu şeridi: en son açılan etkinlik; hiç yoksa kütüphanenin ilk içeriği. */
    const lessonActivity = recentEntries[0]?.activity ?? activities[0] ?? null;

    const folderOptions = useMemo(() => {
        const out: Array<{ id: string; label: string; depth: number }> = [];
        const walk = (parent: string | null, depth: number) => {
            folders
                .filter((f) => (f.parent_id ?? null) === parent)
                .sort((a, b) => a.name.localeCompare(b.name, 'tr'))
                .forEach((f) => { out.push({ id: f.id, label: f.name, depth }); walk(f.id, depth + 1); });
        };
        walk(null, 0);
        return out;
    }, [folders]);

    // ── Aksiyonlar ────────────────────────────────────────────────────
    const openEdit = useCallback((act: Activity) => { setEditItem(act); setIsActivityOpen(true); }, []);
    const openCreate = useCallback(() => { setEditItem(null); setIsActivityOpen(true); }, []);

    const openPreview = useCallback((id: string) => { markOpened(id); setPreviewId(id); }, [markOpened]);

    const openFullscreen = useCallback((act: Activity) => {
        markOpened(act.id);
        setPreviewId(act.id);
        if (fullscreen.isSupported && !fullscreen.isFullscreen) void fullscreen.enter();
    }, [fullscreen, markOpened]);

    const handleCopyLink = useCallback(async (act: Activity) => {
        const link = `${window.location.origin}${window.location.pathname}?view=student&id=${act.id}`;
        if (await copyText(link)) toast.success('Öğrenci giriş linki kopyalandı.');
        else toast.error('Tarayıcı panoya erişemedi. Bağlantıyı QR penceresinden elle kopyalayabilirsin.');
    }, [toast]);

    const handleCopyHtml = useCallback(async (act: Activity) => {
        if (await copyText(act.html_code || '')) toast.success('HTML kodu kopyalandı.');
        else toast.error('Tarayıcı panoya erişemedi.');
    }, [toast]);

    const handleRequestDelete = useCallback(async (act: Activity) => {
        const ok = await confirm({ title: 'Etkinliği sil?', message: `"${act.title}" kalıcı olarak silinecek.`, confirmLabel: 'Sil', cancelLabel: 'Vazgeç', variant: 'danger' });
        if (!ok) return;
        try { await activitiesHandler.remove(act.id); toast.success('Etkinlik silindi.'); }
        catch { toast.error('Etkinlik silinemedi.'); }
    }, [activitiesHandler, confirm, toast]);

    const handleSaveFolders = useCallback(async (activityId: string, ids: string[]) => {
        try {
            await activitiesHandler.update(activityId, { folder_ids: ids, folder_id: null });
            setFolderActivityId(null);
            toast.success(ids.length ? `Etkinlik ${ids.length} klasörde görünüyor.` : 'Etkinlik tüm klasörlerden çıkarıldı.');
        } catch { toast.error('Klasörler kaydedilemedi.'); }
    }, [activitiesHandler, toast]);

    const handleActivitySubmit = useCallback(async (values: ActivityFormValues) => {
        setIsSubmitting(true);
        try {
            if (values.unit && values.grade_level && values.subject) {
                const exists = units.some(
                    (u) =>
                        u.grade_level === values.grade_level &&
                        u.subject === values.subject &&
                        u.name.toLowerCase().trim() === values.unit!.toLowerCase().trim()
                );
                if (!exists) {
                    await unitsHandler.add({
                        grade_level: values.grade_level,
                        subject: values.subject,
                        name: values.unit.trim(),
                    });
                }
            }

            if (editItem) { await activitiesHandler.update(editItem.id, values); toast.success('Etkinlik güncellendi.'); }
            else { await activitiesHandler.add(values); toast.success('Etkinlik eklendi.'); }
            setIsActivityOpen(false); setEditItem(null);
        } catch { toast.error('Etkinlik kaydedilemedi.'); }
        finally { setIsSubmitting(false); }
    }, [editItem, activitiesHandler, units, unitsHandler, toast]);

    // ── Ağaç etkileşimleri ────────────────────────────────────────────
    const closeTree = () => setIsTreeOpen(false);
    const resetFilters = useCallback(() => {
        setSelectedCategory(null); setSelectedGradeLevel(null); setSelectedSubject(null);
        setSelectedUnit(null); setSelectedTag(null); setSearch('');
    }, []);

    const selectAll = () => { resetFilters(); closeTree(); };

    const selectRecents = () => {
        closeTree();
        document.getElementById('son-kullanilanlar')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    // Sınıfa tıklamak o sınıfı seçer ve aç/kapa yapar.
    const selectGrade = (grade: string) => {
        setSelectedGradeLevel(grade); setSelectedUnit(null); setSelectedSubject(null); setSearch('');
    };
    const toggleGradeOpen = (grade: string) => setOpenGrades((prev) => ({ ...prev, [grade]: !prev[grade] }));

    // Üniteye tıklamak seçer, tekrar tıklamak kaldırır.
    const selectUnit = (grade: string, unit: string) => {
        setSelectedGradeLevel(grade);
        setSelectedSubject(null);
        setSearch('');
        setSelectedUnit((prev) => (prev === unit ? null : unit));
        closeTree();
    };

    // Branşa tıklamak sınıf/ünite seçimini temizler.
    const selectSubject = (subject: string) => {
        setSelectedSubject((prev) => (prev === subject ? null : subject));
        setSelectedGradeLevel(null); setSelectedUnit(null); setSearch('');
        closeTree();
    };

    const selectCategory = (category: string | null) => {
        setSelectedCategory((prev) => (prev === category ? null : category));
        closeTree();
    };

    const selectTag = (tag: string) => {
        setSelectedTag((prev) => (prev === tag ? null : tag));
        closeTree();
    };

    const hasAnyFilter = !!(selectedGradeLevel || selectedSubject || selectedUnit || selectedCategory || selectedTag || needle);

    const crumb = needle ? `"${debouncedSearch.trim()}" araması`
        : selectedUnit ? selectedUnit
        : selectedSubject ? selectedSubject
        : selectedGradeLevel ? `${selectedGradeLevel}. Sınıf`
        : selectedCategory ? selectedCategory
        : selectedTag ? `#${selectedTag}`
        : 'Tüm İçerikler';

    const currentPreview = previewId ? activities.find((a) => a.id === previewId) ?? null : null;
    const qrActivity = qrActivityId ? activities.find((a) => a.id === qrActivityId) ?? null : null;
    const folderActivity = folderActivityId ? activities.find((a) => a.id === folderActivityId) ?? null : null;

    const treeProps = {
        totalCount: activities.length,
        gradeCounts, unitsByGrade, unitCounts, subjectCounts,
        categories: allCategories,
        tags: allTags,
        openGrades,
        onToggleGradeOpen: toggleGradeOpen,
        selectedGradeLevel, selectedUnit, selectedSubject, selectedCategory, selectedTag,
        hasAnyFilter,
        hasRecents: recentEntries.length > 0,
        onSelectAll: selectAll,
        onSelectRecents: selectRecents,
        onSelectGrade: selectGrade,
        onSelectUnit: selectUnit,
        onSelectSubject: selectSubject,
        onSelectCategory: (c: string) => selectCategory(c),
        onSelectTag: selectTag,
    };

    return (
        <div className="min-h-screen bg-background text-on-background font-sans">
            <Navbar
                ref={searchRef}
                search={search}
                onSearchChange={setSearch}
                onAdd={openCreate}
                view={mainView}
                onViewChange={setMainView}
                isLessonMode={isLessonMode}
                onToggleLessonMode={() => setIsLessonMode((v) => !v)}
                onOpenTree={() => setIsTreeOpen(true)}
                onExitToPortal={onExitToPortal}
            />

            {mainView === 'notebooks' ? (
                <div className="flex max-w-[1440px] mx-auto">
                    <NotebooksView />
                </div>
            ) : (
                <div className="flex max-w-[1440px] mx-auto items-start">
                    {/* Sol kütüphane ağacı (≥1024px) */}
                    <aside className="w-[232px] xl:w-[268px] flex-shrink-0 bg-white border-r border-outline-variant px-3 pt-4 pb-10 hidden lg:block sticky top-[73px] min-h-[calc(100vh-73px)] max-h-[calc(100vh-73px)] overflow-y-auto">
                        <LibraryTree {...treeProps} />
                    </aside>

                    {/* Ağaç çekmecesi (<1024px) */}
                    {isTreeOpen && (
                        <div className="fixed inset-0 z-[110] lg:hidden">
                            <div className="absolute inset-0 bg-black/40" onClick={closeTree} />
                            <div className="absolute inset-y-0 left-0 w-[288px] max-w-[85vw] bg-white shadow-2xl px-3 pt-4 pb-10 overflow-y-auto">
                                <div className="flex items-center justify-between px-3 pb-2">
                                    <span className="text-[10.5px] font-bold uppercase tracking-[1.4px] text-on-surface-variant/60">Kütüphane</span>
                                    <button type="button" onClick={closeTree} aria-label="Kapat" className="p-2 -mr-2 rounded-lg text-on-surface-variant hover:bg-surface-container-high">
                                        <X className="w-4 h-4" />
                                    </button>
                                </div>
                                <LibraryTree {...treeProps} />
                            </div>
                        </div>
                    )}

                    {/* Ana içerik */}
                    <main className="flex-1 min-w-0 px-4 sm:px-7 pt-[22px] pb-16">
                        {/* Breadcrumb */}
                        <div className="flex items-center gap-2.5 text-[13.5px] text-on-surface-variant mb-[18px]">
                            <Home className="w-[17px] h-[17px] flex-shrink-0" />
                            <button type="button" onClick={selectAll} className="hover:text-primary transition-colors">Kütüphane</button>
                            <ChevronRight className="w-[15px] h-[15px] opacity-60 flex-shrink-0" />
                            <span className="text-on-surface font-semibold truncate">{crumb}</span>
                            <span className="ml-auto text-[13px] flex-shrink-0">{filteredActivities.length} içerik</span>
                        </div>

                        {/* Ders Modu şeridi */}
                        {isLessonMode && lessonActivity && (
                            <LessonModeBar
                                activity={lessonActivity}
                                onOpenFullscreen={openFullscreen}
                                onShowQr={(act) => setQrActivityId(act.id)}
                                onEdit={openEdit}
                            />
                        )}

                        {/* Tür çipleri + sıralama */}
                        <ContentFilterBar
                            categories={allCategories}
                            selectedCategory={selectedCategory}
                            onSelectCategory={(c) => { setSelectedCategory(c); }}
                            sortBy={sortBy}
                            onToggleSort={() => setSortBy((s) => (s === 'unit' ? 'title' : 'unit'))}
                        />

                        {/* Raflar */}
                        {isLoading ? (
                            <div className="py-24 flex flex-col items-center gap-4">
                                <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                                <p className="text-on-surface-variant font-bold uppercase tracking-widest text-[10px]">Yükleniyor…</p>
                            </div>
                        ) : shelves.length === 0 ? (
                            <div className="px-6 py-20 bg-white border border-outline-variant rounded-[22px] text-center">
                                <h3 className="font-headline-md text-base font-bold text-on-surface m-0">Sonuç bulunamadı</h3>
                                <p className="text-[13px] text-on-surface-variant mt-1.5">Arama veya filtreleri değiştirmeyi deneyin.</p>
                                <button
                                    type="button"
                                    onClick={resetFilters}
                                    className="mt-4 h-11 px-5 rounded-xl bg-surface-container-high text-on-surface-variant text-[13.5px] font-semibold"
                                >
                                    Filtreleri temizle
                                </button>
                            </div>
                        ) : (
                            <>
                                {pagedShelves.map((shelf) => (
                                    <section key={shelf.key} className="mb-[30px]">
                                        <div className="flex items-center gap-3 mb-3.5">
                                            <span className="w-2.5 h-2.5 rounded-[3px] flex-shrink-0" style={{ background: shelf.color }} />
                                            <h3 className="font-headline-md text-[16.5px] font-bold text-on-surface m-0 truncate">{shelf.title}</h3>
                                            <span className="text-[12.5px] text-on-surface-variant flex-shrink-0">{shelf.items.length} içerik</span>
                                            <span className="flex-1 h-px bg-outline-variant" />
                                            <span className="text-[12.5px] font-semibold text-on-surface-variant flex-shrink-0 hidden sm:inline">{shelf.grades}</span>
                                        </div>
                                        <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(min(100%,232px),1fr))]">
                                            {shelf.items.map((act) => (
                                                <ActivityCard
                                                    key={act.id}
                                                    act={act}
                                                    onOpenPreview={openPreview}
                                                    onOpenFullscreen={openFullscreen}
                                                    onShowQr={(a) => setQrActivityId(a.id)}
                                                    onMoveToFolder={(a) => setFolderActivityId(a.id)}
                                                    onEdit={openEdit}
                                                    onRequestDelete={handleRequestDelete}
                                                    onShowResults={setShowResultsId}
                                                    onCopyLink={handleCopyLink}
                                                    onCopyHtml={handleCopyHtml}
                                                />
                                            ))}
                                        </div>
                                    </section>
                                ))}

                                {totalPages > 1 && (
                                    <div className="flex flex-wrap items-center justify-center gap-2 pt-6">
                                        <button
                                            onClick={() => { setPage(safePage - 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                                            disabled={safePage === 1}
                                            className="flex items-center gap-1 h-11 px-4 rounded-xl bg-white border border-outline-variant text-on-surface text-sm font-bold disabled:opacity-30 hover:bg-surface-container-high transition"
                                        >
                                            <ChevronLeft className="w-4 h-4" /> Önceki
                                        </button>
                                        <span className="px-4 text-sm font-bold text-on-surface-variant">{safePage} / {totalPages}</span>
                                        <button
                                            onClick={() => { setPage(safePage + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                                            disabled={safePage === totalPages}
                                            className="flex items-center gap-1 h-11 px-4 rounded-xl bg-white border border-outline-variant text-on-surface text-sm font-bold disabled:opacity-30 hover:bg-surface-container-high transition"
                                        >
                                            Sonraki <ChevronRight className="w-4 h-4" />
                                        </button>
                                    </div>
                                )}
                            </>
                        )}

                        {/* Son kullanılanlar */}
                        <RecentActivities entries={recentEntries} onOpen={openFullscreen} />
                    </main>
                </div>
            )}

            {/* Footer */}
            <footer className="bg-white border-t border-outline-variant py-7 px-6 text-center text-[13px] text-on-surface-variant">
                © 2026 Ahmet DUYAR · Etkinlik Laboratuvarı — interaktif eğitim içerik merkezi
            </footer>

            <ResultsModal isOpen={!!showResultsId} onClose={() => setShowResultsId(null)} activityId={showResultsId || ''} />

            <Modal isOpen={isActivityOpen} onClose={() => { setIsActivityOpen(false); setEditItem(null); }} title={editItem ? 'Etkinliği Güncelle' : 'Yeni İnteraktif İçerik'}>
                <ActivityForm key={editItem?.id || 'new'} editItem={editItem} isSubmitting={isSubmitting} onSubmit={handleActivitySubmit} onCancel={() => { setIsActivityOpen(false); setEditItem(null); }} units={units} />
            </Modal>

            {qrActivity && <ActivityQrModal activity={qrActivity} onClose={() => setQrActivityId(null)} />}

            {folderActivity && (
                <ActivityFolderDialog
                    isOpen
                    onClose={() => setFolderActivityId(null)}
                    activityTitle={folderActivity.title}
                    folders={folderOptions}
                    selectedIds={activityFolderIds(folderActivity)}
                    onSave={(ids) => handleSaveFolders(folderActivity.id, ids)}
                />
            )}

            {currentPreview && <ActivityPreviewModal activity={currentPreview} onClose={() => setPreviewId(null)} />}
        </div>
    );
}
