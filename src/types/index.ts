/**
 * Uygulama kabuğunun içindeki bölümler: içerik merkezi ve defterler.
 * Atölye ana sayfasındaki kartlar da bu değerleri kullanır.
 */
export type MainView = 'content' | 'notebooks';

export interface Activity {
    id: string;
    title: string;
    description?: string;
    category?: string;
    grade_level?: string;
    subject?: string;
    tags?: string;
    image_url?: string;
    is_test?: boolean;
    has_timer?: boolean;
    duration_minutes?: string | number;
    html_code?: string;
    js_code?: string;
    css_code?: string;
    external_libs?: string;
    content_mode?: 'raw_html' | 'composed';
    storage_url?: string;
    created_at?: string;
    unit?: string;
    /** Etkinliğin eklendiği klasörler ("Defterlerim"). Boşsa hiçbir klasörde değil. */
    folder_ids?: string[];
    /**
     * Eski tek klasör alanı. Yeni kayıtlarda kullanılmaz; okurken
     * `activityFolderIds()` yardımcısı bu alanı da hesaba katar.
     * @deprecated `folder_ids` kullanın.
     */
    folder_id?: string | null;
}

export interface Unit {
    id: string;
    grade_level: string;
    subject: string;
    name: string;
    created_at?: string;
}


export interface Submission {
    id: string;
    activity_id: string;
    student_name: string;
    owner_uid?: string;
    student_id?: string;
    class_id?: string;
    assignment_id?: string;
    started_at: string;
    submitted_at: string | null;
    answers: Record<string, unknown>;
    created_at?: string;
}

export type DrawingTool =
    | 'select'
    | 'pencil'
    | 'pan'
    | 'highlighter'
    | 'sun'
    | 'eraser'
    | 'text'
    | 'stamp'
    | 'math'
    | 'image'
    | 'lasso'
    | 'rect'
    | 'circle'
    | 'ellipse'
    | 'triangle'
    | 'right_triangle'
    | 'polygon'
    | 'cube'
    | 'rect_prism'
    | 'tri_prism'
    | 'pyramid'
    | 'cylinder'
    | 'cone'
    | 'sphere'
    | 'line'
    | 'arrow'
    | 'double_arrow'
    | 'dashed'
    | 'diamond'
    | 'star'
    | 'tape';

/** Kalem ucu karakteri: yazma hissini belirler. */
export type PenType = 'ballpoint' | 'fountain' | 'brush' | 'calligraphy' | 'marker' | 'graphite';
export type PressureSensitivity = 'soft' | 'normal' | 'firm';

/** Silgi davranışı: piksel silgisi mi, çizgiyi komple silen silgi mi. */
export type EraserMode = 'pixel' | 'precision' | 'stroke';

export interface Point {
    x: number;
    y: number;
    /** 0..1 arası uç baskısı; dolma/fırça kalemde kalınlığı belirler. */
    p?: number;
    timestamp?: number;
    pressure?: number;
    velocity?: number;
    tiltX?: number;
    tiltY?: number;
    twist?: number;
}

export interface BoundingBox {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
}

export interface Stroke {
    /**
     * Çizime özgü kimlik. Ortak çizimde bir çizgiyi cihazlar arasında
     * adlandırmak için gerekir (taşıma/silme/renk değişimi bu kimliğe
     * dayanır). Eski kayıtlarda yoktur; yüklenirken atanır.
     */
    id?: string;
    tool: DrawingTool;
    color: string;
    width?: number;
    fillEnabled?: boolean;
    points: Point[];
    text?: string;
    /** Metin kutusunun dünya birimindeki satır sarma genişliği; eski metinlerde yoktur. */
    textBoxWidth?: number;
    stampIcon?: string;
    /** Serbest çizim kalemlerinde uç karakteri (varsayılan: ballpoint). */
    penType?: PenType;
    pressureSensitivity?: PressureSensitivity;
    /** Normalized Goodnotes brush settings, captured on each stroke. */
    tipSharpness?: number;
    pressureResponse?: number;
    inkVersion?: 2 | 3 | 4 | 5;
    inkComplete?: boolean;
    /** Preserve highlighter compositing after Draw & Hold morphing. */
    shapeInk?: 'highlighter';
    /** Arrow wing angle in radians. */
    arrowHeadAngle?: number;
    opacity?: number;
    /** `tool === 'math'` olduğunda çizilecek matematik nesnesi. */
    math?: MathObject;
    /** `tool === 'image'` olduğunda görselin data URL'i. */
    src?: string;
    /** Serbest çizginin deseni (kesikli/noktalı kalem). */
    dash?: DashStyle;
    /**
     * Kutusunun merkezi etrafındaki dönüş açısı (radyan).
     *
     * Serbest çizim ve çokgende noktalar doğrudan döndürülür; iki noktayla
     * tanımlanan şekiller, metin, damga, görsel ve matematik nesneleri
     * eksenlere hizalı kaldığı için dönüşleri burada saklanır.
     */
    rotation?: number;
    /** Yatayda ayna simetrisi (çevirme). */
    flipX?: boolean;
    /** Dikeyde ayna simetrisi (çevirme). */
    flipY?: boolean;
    /** Metin font ailesi (sans, serif, mono, cursive vb.) */
    fontFamily?: string;
    /** Metin hizalama */
    textAlign?: 'left' | 'center' | 'right';
    /** Kalın metin */
    bold?: boolean;
    /** İtalik metin */
    italic?: boolean;
    /** Çalışma bandı: kapalı mı (gizli) yoksa açılmış mı (görünür) */
    tapeHidden?: boolean;
    calligraphyAngle?: number;
    shapeFillMode?: 'none' | 'solid' | 'transparent';
    shapeFillOpacity?: number;
    shapeBorderColor?: string;
    shapeBorderStyle?: DashStyle;
}

/** Çalışma alanının yakınlaştırma ve kaydırma durumu. */
export interface Viewport {
    /** 1 = %100. */
    scale: number;
    /** Ekran uzayındaki yatay kaydırma (px). */
    tx: number;
    /** Ekran uzayındaki dikey kaydırma (px). */
    ty: number;
}

/** Kütüphaneden eklenebilen hazır matematik/geometri nesneleri. */
export type MathObjectKind =
    // Koordinat & grafik
    | 'axes'
    | 'axes_q1'
    | 'number_line'
    | 'function_plot'
    | 'unit_circle'
    | 'polar_grid'
    // Geometri
    | 'angle'
    | 'triangle_labeled'
    | 'right_triangle'
    | 'circle_parts'
    | 'polygon'
    | 'ruler_strip'
    // Cisimler
    | 'cube'
    | 'rect_prism'
    | 'cylinder'
    | 'cone'
    | 'sphere'
    | 'pyramid'
    // Sayılar & modelleme
    | 'fraction_circle'
    | 'fraction_bar'
    | 'base_ten'
    | 'hundred_grid'
    | 'times_table'
    | 'venn'
    | 'clock'
    | 'balance'
    // İnteraktif araçlar
    | 'tool_compass'
    | 'tool_number_line'
    | 'tool_calculator'
    | 'tool_periodic_table'
    | 'tool_3d_station'
    | 'tool_geogebra'
    | 'tool_simple_machines'
    | 'tool_dna_genetics'
    | 'tool_linear_graph'
    | 'tool_math_formula'
    | 'tool_pdf_viewer'
    // ── Fen: laboratuvar ────────────────────────────────────────────
    | 'beaker'
    | 'flask'
    | 'graduated_cylinder'
    | 'test_tube'
    | 'heating_setup'
    | 'thermometer'
    // ── Fen: elektrik ve devre ──────────────────────────────────────
    | 'battery'
    | 'bulb'
    | 'resistor'
    | 'switch'
    | 'meter'
    | 'circuit_series'
    | 'circuit_parallel'
    // ── Fen: optik ──────────────────────────────────────────────────
    | 'convex_lens'
    | 'concave_lens'
    | 'plane_mirror'
    | 'concave_mirror'
    | 'prism'
    // ── Fen: kuvvet ve hareket ──────────────────────────────────────
    | 'force_arrows'
    | 'inclined_plane'
    | 'pulley'
    | 'lever'
    | 'spring_scale'
    // ── Fen: madde ve canlılar ──────────────────────────────────────
    | 'bohr_atom'
    | 'element_card'
    | 'states_of_matter'
    | 'animal_cell'
    | 'plant_cell'
    | 'sun_earth_moon'
    // ── Canlı simülasyonlar ─────────────────────────────────────────
    | 'optics_bench'
    | 'refraction_sim'
    | 'circuit_sim'
    | 'matter_sim'
    // ── 8. sınıf üniteleri ──────────────────────────────────────────
    | 'seasons_sim'
    | 'light_angle_sim'
    | 'wind_pressure_sim'
    | 'shadow_sim'
    | 'dna_replication_sim'
    | 'modification_sim'
    | 'nucleotide_sim'
    | 'punnett_sim'
    | 'liquid_pressure_sim'
    | 'solid_pressure_sim'
    | 'pascal_sim'
    | 'torricelli_sim'
    | 'liquid_paradox_sim'
    | 'lever_sim'
    | 'pulley_sim'
    | 'incline_sim'
    | 'division_sim'
    | 'ph_sim'
    | 'reaction_change_sim'
    | 'specific_heat_sim'
    | 'acid_base_lab_sim'
    | 'pyramid_sim'
    | 'electro_sim'
    // ── Canlı matematik ─────────────────────────────────────────────
    | 'equation_sim'
    | 'area_perimeter_sim'
    | 'probability_sim'
    | 'transform_sim'
    | 'quadrilateral_grid_sim'
    | 'data_stats_sim'
    | 'net_fold_sim'
    | 'fraction_add_sim'
    | 'scale_zoom_sim'
    // ── Etkileşimli fen ─────────────────────────────────────────────
    | 'moon_phase_sim'
    | 'label_drag_sim'
    | 'heating_curve_sim'
    | 'density_sim'
    | 'refraction_sim'
    | 'motion_graph_sim'
    | 'electron_config_sim'
    | 'balance_eq_sim'
    | 'photosynthesis_sim'
    | 'dna_pair_sim'
    | 'net_force_sim'
    | 'energy_sim'
    | 'solubility_sim'
    | 'sorting_sim'
    | 'sequence_sim'
    | 'match_sim'
    | 'angles_sim'
    | 'ohm_sim'
    | 'eclipse_sim'
    | 'selection_sim'
    | 'slope_sim'
    | 'pythagoras_sim'
    | 'sound_wave_sim'
    | 'gas_pressure_sim'
    | 'ion_bond_sim'
    | 'circulation_sim'
    | 'measure_read_sim'
    | 'ratio_sim'
    | 'spring_sim'
    | 'electromagnet_sim'
    | 'mass_conservation_sim'
    | 'food_web_sim'
    | 'electroscope_sim'
    | 'atom_models_sim'
    | 'breathing_sim'
    | 'eye_defect_sim'
    | 'work_sim'
    | 'newton_cannon_sim'
    | 'water_cycle_sim'
    | 'coulomb_sim'
    | 'digestion_sim'
    | 'apparent_depth_sim'
    | 'molecule_build_sim'
    // ── 3D ve Gelişmiş Laboratuvar Simülasyonları ─────────────────────
    | 'solids_3d_sim'
    | 'seasons_3d_sim'
    | 'atom_3d_sim'
    | 'dna_3d_sim'
    | 'circuit_lab_sim'
    | 'gears_sim'
    // ── 10. Sınıf Geometrik Şekiller (Yeni Maarif Modeli) ─────────────
    | 'trig_ratio_sim'
    | 'sine_cosine_sim'
    | 'triangle_centers_sim'
    | 'triangle_area_sim'
    // ── 10. Sınıf İstatistiksel Araştırma Süreci (Yeni Maarif Modeli) ──
    | 'two_way_table_sim'
    | 'clustered_bar_sim'
    // ── 10. Sınıf Sayılar (Yeni Maarif Modeli) ─────────────────────────
    | 'prime_factors_sim'
    | 'ebob_ekok_tiling_sim'
    | 'periodic_ekok_sim'
    | 'divisibility_proof_sim'
    | 'compound_remainder_sim'
    // ── Profesyonel Canlı Fen Simülasyonları (Fizik, Kimya, Biyoloji) ─
    | 'projectile_sim'
    | 'lens_mirror_sim'
    | 'gas_laws_sim'
    | 'vsepr_shapes_sim'
    | 'titration_sim'
    | 'galvanic_cell_sim'
    | 'pedigree_sim'
    | 'osmosis_cell_sim'
    | 'enzyme_rate_sim'
    | 'action_potential_sim'
    // ── 8. Sınıf LGS Matematik ve Fen Simülasyonları ────────────────
    | 'algebra_tiles_sim'
    | 'pythagoras_inequality_sim'
    | 'slope_linear_sim'
    | 'data_chart_converter_sim'
    | 'cylinder_cone_net_sim'
    | 'gear_wheel_pulley_sim'
    | 'heating_cooling_curve_sim'
    | 'biotech_cloning_sim'
    | 'fermentation_sim'
    // ── Ortaokul (5, 6, 7. Sınıf) Matematik ve Fen Simülasyonları ───
    | 'integer_counters_sim'
    | 'algebra_balance_sim'
    | 'factor_tree_sim'
    | 'polygon_angles_sim'
    | 'fraction_percent_decimal_sim'
    | 'shadow_screen_sim'
    | 'roller_coaster_sim'
    | 'density_column_sim'
    | 'expansion_ring_sim'
    | 'mass_weight_gravity_sim';

/**
 * Matematik nesnesinin parametreleri. Nesne, `points[0]` ve `points[1]` ile
 * verilen dikdörtgenin içine çizilir; böylece mevcut taşı/ölçekle mantığı
 * hiçbir değişiklik olmadan çalışır.
 */
export interface MathObject {
    kind: MathObjectKind;
    /** Bölme/dilim/kenar sayısı (kesir paydası, çokgen kenarı, tablo boyutu…). */
    n?: number;
    /** Vurgulanan miktar (kesir payı, açı derecesi, saat…). */
    k?: number;
    /** Ek değer (saatte dakika, fonksiyonda x aralığı…). */
    m?: number;
    /** Fonksiyon grafiği için ifade, ör. "x^2 - 3". */
    expr?: string;
    /** Nesnenin üzerine yazılacak serbest metin (element sembolü, etiket…). */
    text?: string;
    /** Etiketler (sayı, derece, isim) çizilsin mi. */
    labels?: boolean;
    /**
     * Canlı simülasyonların kullanıcı tarafından ayarlanan değerleri
     * (odak uzaklığı, sıcaklık, anahtar durumu…). Yalnızca kalıcı ayarlar
     * burada tutulur; animasyonun anlık evresi saklanmaz, zamandan üretilir.
     */
    sim?: Record<string, number>;
}

export interface DrawConfig {
    tool: DrawingTool;
    color: string;
    width: number;
    fillEnabled: boolean;
    stampIcon: string;
    /** Serbest çizim kaleminin ucu. */
    penType?: PenType;
    pressureSensitivity?: PressureSensitivity;
    /** Normalized Goodnotes brush settings, captured on each stroke. */
    tipSharpness?: number;
    pressureResponse?: number;
    highlighterOpacity?: number;
    /** Serbest çizilen şekli tanıyıp düzgün şekle çevir. */
    snapShapes?: boolean;
    /** Şekil/çizgi çizerken 15° açı kilidi. */
    snapAngle?: boolean;
    /** Silgi davranışı. */
    eraserMode?: EraserMode;
    /** Serbest çizginin deseni. */
    dash?: DashStyle;
    /** Kaybolan mürekkep: çizilen iz birkaç saniyede solar, sayfaya işlenmez. */
    ephemeral?: boolean;
    /** Kalem kullanılırken parmak/avuç dokunuşlarını yok say. */
    palmRejection?: boolean;
    fingerPan?: boolean;
    /** Akıllı tahta giriş profili: otomatik algıla, her zaman açık ya da kapalı. */
    boardMode?: 'auto' | 'on' | 'off';
    /** İşletim sistemi destekliyorsa kalem ucundaki gecikmeyi kapatan mürekkep izi. */
    lowLatencyInk?: boolean;
    /** Izgaraya ve diğer nesnelere yapışma. */
    snapToGrid?: boolean;
    /** Ekranda duran ölçü aracı (cetvel / gönye / açıölçer). */
    ruler?: RulerKind | null;
    /** Metin aracı varsayılan font ailesi. */
    fontFamily?: string;
    /** Metin aracı varsayılan hizalama. */
    textAlign?: 'left' | 'center' | 'right';
    /** Metin aracı varsayılan kalınlık. */
    bold?: boolean;
    /** Metin aracı varsayılan italik. */
    italic?: boolean;
    /** Kalem çizgi akıcılığı / titreme engelleme düzeyi. */
    streamlineLevel?: 'natural' | 'smooth' | 'calligraphy';
    /** Kaligrafi kalemi uç açısı (derece, varsayılan 45). */
    calligraphyAngle?: number;
    /** Fosforlu kalemde düz çizgiye otomatik hizalama. */
    highlighterAutoStraight?: boolean;
    /** Silme bittiğinde otomatik önceki kaleme geri dön. */
    autoSwitchBackEraser?: boolean;
    /** Şekil dolgu modu (yok, opak, yarı saydam). */
    shapeFillMode?: 'none' | 'solid' | 'transparent';
    /** Şekil dolgu opaklığı (0..1). */
    shapeFillOpacity?: number;
    /** Şekil kenarlık rengi. */
    shapeBorderColor?: string;
    /** Şekil kenarlık deseni. */
    shapeBorderStyle?: DashStyle;
    /** Kement filtresi: el yazısı seçilsin mi. */
    lassoFilterHandwriting?: boolean;
    /** Kement filtresi: şekiller seçilsin mi. */
    lassoFilterShapes?: boolean;
    /** Kement filtresi: metin kutuları seçilsin mi. */
    lassoFilterText?: boolean;
    /** Kement filtresi: fotoğraflar seçilsin mi. */
    lassoFilterImages?: boolean;
    /** Kement seçim kipi (serbest veya dikdörtgen). */
    lassoMode?: 'freeform' | 'rect';
    /** Karalayarak silme jesti. */
    smartScribbleErase?: boolean;
    /** Daire içine alıp bekleme ile kemente geçiş. */
    circleToLasso?: boolean;
    /** Silgi boyutu ön ayarı. */
    eraserSize?: 'small' | 'medium' | 'large' | 'custom';
    /** Çalışma bandı gizli/açık modu. */
    tapeHidden?: boolean;
}

/** Serbest çizgi deseni. */
export type DashStyle = 'solid' | 'dashed' | 'dotted';

/** Ölçü aracı türü. */
export type RulerKind = 'ruler' | 'setsquare' | 'protractor';

export interface TextBoxData {
    id: string;
    x: number;
    y: number;
    text: string;
    color: string;
    fontSize: number;
}

/**
 * Sürükleme durumu. `orig`, seçili çizimlerin sürükleme başındaki nokta
 * listeleridir (seçim sırasıyla aynı hizada).
 */
export type DragState =
    | {
          type: 'move';
          startX: number;
          startY: number;
          orig: Point[][];
          /** Taşımaya başlarken seçimin kutusu — yapışma bunun kenarlarını kullanır. */
          origBB?: BoundingBox;
      }
    | {
          type: 'resize';
          handle: string;
          startX: number;
          startY: number;
          orig: Point[][];
          origBB: BoundingBox;
      };

export interface DrawingCanvasHandle {
    undo: () => void;
    redo: () => void;
    /** Geri al / ileri al yığınlarında iş var mı. */
    canUndo: () => boolean;
    canRedo: () => boolean;
    clear: () => void;
    /** Kütüphaneden seçilen matematik nesnesini sayfanın ortasına ekler. */
    insertMath: (math: MathObject, color?: string) => void;
    /** Sıkıştırılmış bir görseli sayfanın ortasına ekler. */
    insertImage: (src: string, width: number, height: number) => void;
    /** Görünümü verilen çarpanla yakınlaştırır (ekranın ortasına göre). */
    zoomBy: (factor: number) => void;
    /** Yakınlaştırmayı %100'e döndürür ve kaydırmayı sıfırlar. */
    resetView: () => void;
    /** Görünümü sayfanın tamamı görünecek şekilde ayarlar. */
    fitPage: () => void;
    getView: () => Viewport;
    /** Align an annotation overlay with the embedded document scroll. */
    setContentOffset: (offset: Point) => void;
    deleteSelected: () => void;
    setSelectedColor: (color: string) => void;
    duplicateSelected: () => void;
    nextPage: () => void;
    prevPage: () => void;
    addPage: () => void;
    /** Belirtilen indeksin hemen arkasına (verilmezse geçerli sayfanın arkasına) boş sayfa ekler. */
    insertPageAfter: (index?: number) => void;
    deletePage: () => void;
    /** Belirtilen sayfaya geçer. */
    goToPage: (index: number) => void;
    /** Geçerli sayfanın bir kopyasını hemen arkasına ekler. */
    duplicatePage: () => void;
    /** Sayfayı yeni sıraya taşır. */
    movePage: (from: number, to: number) => void;
    getCurrentPage: () => number;
    getPageCount: () => number;
    /** Tüm sayfaların çizim verisini (kayıt için) döndürür. */
    getPages: () => Stroke[][];
    /**
     * Şu anda bir hareket sürüyor mu (kalem kağıtta, nesne sürükleniyor,
     * parmak ekranda)? Otomatik kayıt bu sırada beklemeli: sayfanın tamamını
     * JSON'a çevirmek ana iş parçacığını kilitler ve çizgi kalemin gerisinde
     * kalır.
     */
    isBusy: () => boolean;
    /** Kayıtlı sayfa verisini canvas'a yükler. */
    loadPages: (pages: Stroke[][]) => void;
    /** Başka bir cihazdan gelen değişiklikleri uygular (ortak çizim). */
    applyOps: (ops: NotebookOp[]) => void;
    /**
     * Sayfayı PNG olarak indirir. `paper` verilirse kağıt deseni de çizilir —
     * desen ekranda CSS arka planı olduğundan aksi hâlde çıktıda görünmez.
     */
    screenshot: (
        wbMode: boolean,
        color: string,
        paper?: PaperStyle,
        /** Sayfanın altına çizilecek arka plan (bağlı PDF sayfası). */
        background?: HTMLCanvasElement | null
    ) => void;
    /**
     * Belirtilen sayfayı yüksek çözünürlüklü bir canvas'a işler ve döndürür.
     * Dışa aktarım ve PDF oluşturmada kullanılır.
     */
    renderPageToCanvas: (
        pageIdx: number,
        wbMode: boolean,
        color: string,
        paper?: PaperStyle,
        background?: HTMLCanvasElement | null
    ) => HTMLCanvasElement | null;
}

// ── Ortak çizim (canlı operasyon akışı) ─────────────────────────────────
/**
 * Bir cihazın yaptığı değişikliğin diğer cihazlara iletilen hâli. Kalıcı
 * kayıt yine tam sayfa anlık görüntüsüdür (bkz. notebookContent.ts);
 * operasyonlar yalnızca "şu anda" olan biteni taşır.
 */
export type NotebookOp =
    /** Sayfaya yeni çizimler eklendi. */
    | { type: 'add'; page: number; strokes: Stroke[] }
    /** Bu kimlikli çizimler silindi. */
    | { type: 'remove'; page: number; ids: string[] }
    /** Bu çizimler değişti (taşındı, boyutlandı, rengi değişti). */
    | { type: 'update'; page: number; strokes: Stroke[] }
    /** Sayfanın tamamı değişti (geri al, temizle, piksel silgisi). */
    | { type: 'page_set'; page: number; strokes: Stroke[] }
    /** Sayfanın metin kutuları değişti. */
    | { type: 'boxes'; page: number; boxes: TextBoxData[] };

/** Firestore'a yazılan operasyon dokümanı. */
export interface NotebookOpDoc {
    id: string;
    /** Operasyonun kendisi (JSON olarak; Firestore iç içe dizi tutmaz). */
    op_json: string;
    /** Yayınlayan sekmenin kimliği; kendi operasyonumuzu geri uygulamayız. */
    writer: string;
    /** Yayın zamanı (istemci saati, ms). Sıralama ve temizlik için. */
    at: number;
}

export type ToastVariant = 'success' | 'error' | 'info';

export interface ToastMessage {
    id: string;
    variant: ToastVariant;
    message: string;
}

// ── Defter / Klasör (Not Defteri modülü) ────────────────────────────────
export type NotebookKind = 'notebook' | 'whiteboard';

/**
 * Sayfa boyutu.
 *
 * `free` eski davranıştır: sayfanın sınırı yoktur, çizim her yere yayılır.
 * Diğerleri gerçek kağıt ölçüleridir; dışa aktarma ve şablon bölmeleri bu
 * dikdörtgene göre hizalanır.
 */
export type PageSize = 'free' | 'a4p' | 'a4l' | 'a3p' | 'a3l' | 'b5p' | 'b5l' | 'wide169';

export type PaperStyle =
    | 'grid'
    | 'lined'
    | 'dotted'
    | 'blank'
    | 'graph_mm'
    | 'isometric'
    | 'coordinate'
    | 'cornell'
    | 'music'
    | 'handwriting'
    | 'wide_lined'
    | 'todo'
    | 'number_line'
    | 'exam'
    | 'lab_report';

export interface DriveFolder {
    id: string;
    name: string;
    parent_id: string | null;
    color?: string;
    subject?: string;
    grade_level?: string;
    created_at?: string;
}

export interface Notebook {
    id: string;
    title: string;
    kind: NotebookKind;
    parent_id: string | null;
    paper: PaperStyle;
    /** Sayfa boyutu (A4, A3…). Verilmezse sınırsız çalışma alanı. */
    page_size?: PageSize;
    bg_color?: string;
    page_count?: number;
    subject?: string;
    grade_level?: string;
    favorite?: boolean;
    /** Bağlı PDF dokümanı kimliği (IndexedDB anahtarı) */
    pdf_id?: string;
    /** Bağlı PDF dosyasının adı */
    pdf_name?: string;
    /** PDF'in toplam sayfa sayısı */
    pdf_total_pages?: number;
    /**
     * PDF sayfasının dünya ölçüsü (birim). Defter oluşturulurken PDF'in kendi
     * punto ölçüsünden hesaplanır ve bir daha değişmez: sayfa her cihazda aynı
     * boyutta durur, üstüne alınan notlar kaymaz. Eski defterlerde yoktur;
     * onlar eski yerleşimle açılır.
     */
    pdf_box?: { w: number; h: number };
    /** Bulut PDF dosyasının indirme bağlantısı (Firebase Storage veya harici URL - Her cihazda erişim) */
    pdf_url?: string;
    /** Firebase Storage yolu */
    pdf_storage_path?: string;
    /** PDF dosya boyutu (byte cinsinden) */
    pdf_size?: number;
    /** PDF sayfa döndürme açıları (1 tabanlı sayfa numarası -> derece: 0, 90, 180, 270) */
    pdf_rotations?: Record<number, number>;
    /** PDF yer imleri (1 tabanlı sayfa numaraları dizisi) */
    pdf_bookmarks?: number[];
    /**
     * GoodNotes sayfa eşlemesi: Defterin her bir sayfasının (0-tabanlı indeks)
     * PDF'in hangi sayfasına (1-tabanlı sayfa numarası) karşılık geldiğini tutar.
     * `0` veya `null` ise o sayfa PDF arkasına değil, araya eklenmiş boş bir
     * çalışma yaprağına (kareli/çizgili/düz kağıt) karşılık gelir.
     * Bu sayede PDF sayfalarının arasına boş sayfa eklenebilir, PDF sayfaları
     * çoğaltılabilir, silinebilir ve sırası değiştirildiğinde çizimlerle PDF
     * sayfası birlikte hareket eder.
     */
    pdf_page_map?: (number | null)[];
    /**
     * Sayfa içeriğinin sürüm numarası. Her kayıtta artar; editör ve
     * görüntüleyici bu küçük üst veri dokümanını dinleyerek içeriğin başka
     * bir cihazda değiştiğini ağır sayfa verisini indirmeden anlar.
     */
    content_rev?: number;
    /** İçeriği en son yazan sekmenin kimliği (kendi yazımızı ayırt etmek için). */
    content_writer?: string;
    updated_at?: string;
    created_at?: string;
}

/** Tek bir defter sayfası: çizimler + metin kutuları. */
export interface NotebookPage {
    strokes: Stroke[];
    boxes: TextBoxData[];
}

/**
 * Defter içeriği ayrı bir koleksiyonda tutulur; liste ekranı ağır
 * sayfa verisini indirmesin diye yalnızca açıldığında çekilir.
 * Firestore iç içe dizi desteklemediği için `pages_json` string'tir.
 */
export interface NotebookContent {
    id: string;
    /** Sayfa içeriğinin sürüm numarası; eşzamanlı kayıtta çakışmayı yakalar. */
    rev?: number;
    /** İçeriği en son yazan sekmenin kimliği. */
    writer?: string;
    /**
     * Eski düzende içeriğin tamamı buradaydı. Yeni kayıtlarda `null` yazılır;
     * içerik `{id}__c0…` dokümanlarında durur.
     */
    pages_json?: string | null;
    /** İçerik kaç parça dokümana bölündü. */
    chunk_count?: number;
    /** `{id}__c…` dokümanlarında JSON'un o parçası. */
    chunk?: string;
    updated_at?: string;
}

export * from './classroom';

