// src/constants/portal.ts — ATÖLYE KAYIT DEFTERİ
// ─────────────────────────────────────────────────────────────────────
// Ana sayfadaki (atolye.ahmetduyar.com) bölüm kartları BURADAN okunur.
// İleride yeni bir çalışma eklemek için tek yapman gereken, aşağıdaki
// listeye bir satır daha yazmak:
//
//   • Statik bir proje ekleyeceksen (satranç ve deneyler gibi):
//       Klasörü `apps/<isim>/` altına koy (içinde index.html olsun) ve buraya
//       `kind: 'static', href: '/<isim>/'` olan bir kayıt ekle. Yayın sırasında
//       klasör olduğu gibi `dist/<isim>/` içine kopyalanır; ayrı bir depo, ayrı
//       bir yayın adımı yoktur.
//
//   • Bu React uygulamasının içinde yaşayan bir bölüm ekleyeceksen:
//       `kind: 'internal'` kullan ve `view` alanına uygulamanın hangi
//       görünümle açılacağını yaz (İçerikler → 'content',
//       Defterlerim → 'notebooks'). Kabuk gerisini halleder.
// ─────────────────────────────────────────────────────────────────────
import type { LucideIcon } from 'lucide-react';
import { BookOpen, Bot, Clock, Coins, Compass, Crown, Dna, FlaskConical, FlipHorizontal2, FolderOpen, Globe, HeartHandshake, Languages, LayoutGrid, Lightbulb, Music, NotebookPen, Orbit, Palette, Pizza, Puzzle, Sailboat, Scale, School, Send, Shapes, Sprout, Swords, TrafficCone, TrainFront } from 'lucide-react';
import type { MainView } from '../types';

export type ModuleKind = 'internal' | 'static' | 'folder';
export type ModuleStatus = 'ready' | 'soon';
/** Keşif Alanı'ndaki seviye süzgeci için. 'hepsi' her iki süzgeçte de görünür. */
export type ModuleLevel = 'ilkokul' | 'ortaokul' | 'hepsi';

export interface PortalModule {
    /** Kısa kimlik — URL yolunda ve durum kaydında kullanılır. */
    id: string;
    title: string;
    description: string;
    /** Kartın altındaki küçük etiket (ör. "12 simülasyon"). */
    meta?: string;
    icon: LucideIcon;
    /**
     * Kartın renk kimliği. İki parçadır: ikon kutusunun gradyanı ve karta
     * hover'da düşen renkli gölge. Gradyan sınıfları Tailwind tarafından
     * taranabilmesi için tam sınıf adı olarak yazılır (parçalardan
     * birleştirilen string'ler derlemede kaybolur).
     */
    accent: {
        /** İkon kutusunun gradyanı, ör. 'from-indigo-500 to-blue-500'. */
        icon: string;
        /** Kartın üstündeki ince şerit — aynı gradyanın açık tonu. */
        strip: string;
        /** Hover gölgesinin rengi (rgba). */
        glow: string;
    };
    kind: ModuleKind;
    /** static için hedef yol (ör. '/satranc/'), internal için '/etkinlikler'. */
    href: string;
    /**
     * Yalnızca `kind: 'internal'` için: kart açıldığında uygulamanın hangi
     * görünümle başlayacağı. Kabuk bu değeri App'e geçirir.
     */
    view?: MainView;
    status: ModuleStatus;
    /** Yalnızca Keşif Alanı çalışmaları için: hangi kademeye uygun olduğu. */
    level?: ModuleLevel;
}

export const PORTAL_MODULES: PortalModule[] = [
    {
        id: 'origami',
        title: 'Origami',
        description: 'Kare kâğıttan çiçek, hayvan yüzü, zarf ve başka modeller yapmak için resimli katlama adımlarını izleyin.',
        meta: '11 model · Basit ve orta düzey',
        icon: Send,
        accent: {
            icon: 'from-rose-400 to-orange-500',
            strip: 'from-rose-300 via-orange-300 to-amber-200',
            glow: 'rgba(244, 114, 82, 0.26)',
        },
        kind: 'static',
        href: '/origami/',
        status: 'ready',
        level: 'hepsi',
    },
    {
        id: 'siniflar',
        title: 'Sınıflar',
        description: 'Sınıf kartlarını, öğrenci numaralarını, güvenli giriş bilgilerini ve sınıfa atanmış çalışmaları tek merkezden yönetin.',
        meta: 'Öğrenci listesi · Sınıf girişi',
        icon: School,
        accent: {
            icon: 'from-indigo-500 to-violet-600',
            strip: 'from-indigo-400 via-violet-400 to-fuchsia-300',
            glow: 'rgba(99, 102, 241, 0.28)',
        },
        kind: 'internal',
        href: '/siniflar',
        status: 'ready',
    },
    {
        id: 'etkinlikler',
        title: 'Etkinliklerim',
        description:
            'İçerik merkezi: sınıf ve üniteye göre etkinlikler, testler, simülasyonlar ve QR ile öğrenci paylaşımı.',
        meta: 'Ünite rafı · Ders modu',
        icon: LayoutGrid,
        accent: {
            icon: 'from-indigo-500 to-blue-500',
            strip: 'from-indigo-400 via-blue-400 to-sky-300',
            glow: 'rgba(99, 102, 241, 0.28)',
        },
        kind: 'internal',
        href: '/etkinlikler',
        view: 'content',
        status: 'ready',
    },
    {
        id: 'defterlerim',
        title: 'Defterlerim',
        description:
            'Ders defterleri: sayfa sayfa not alın, çizim ve simülasyon ekleyin, öğrencilerle salt-okunur bağlantı olarak paylaşın.',
        meta: 'Ders defteri · Çizim',
        icon: NotebookPen,
        accent: {
            icon: 'from-violet-500 to-fuchsia-500',
            strip: 'from-violet-400 via-fuchsia-400 to-pink-300',
            glow: 'rgba(139, 92, 246, 0.28)',
        },
        kind: 'internal',
        href: '/defterlerim',
        view: 'notebooks',
        status: 'ready',
    },
    {
        id: 'satranc',
        title: 'Satranç Eğitimi',
        description:
            'İlkokul için çevrimiçi satranç platformu: taş dersleri, bulmacalar, yapay zekâya karşı oyun ve 36 haftalık ders planı.',
        meta: '36 haftalık plan · Çevrimdışı',
        icon: Crown,
        accent: {
            icon: 'from-amber-400 to-orange-500',
            strip: 'from-amber-300 via-orange-300 to-yellow-200',
            glow: 'rgba(245, 158, 11, 0.28)',
        },
        kind: 'static',
        href: '/satranc/',
        status: 'ready',
    },
    {
        id: 'canli-satranc',
        title: 'Canlı Satranç',
        description:
            'Bağlantıyı alan çocuk adını yazar ve oynar: arkadaşıyla canlı maç, masa kodu ile katılım, rakip yoksa bilgisayara karşı oyun.',
        meta: 'Canlı maç · Şifresiz bağlantı',
        icon: Swords,
        accent: {
            icon: 'from-rose-500 to-orange-500',
            strip: 'from-rose-300 via-orange-300 to-amber-200',
            glow: 'rgba(244, 63, 94, 0.26)',
        },
        kind: 'static',
        href: '/?view=satranc',
        status: 'ready',
    },
    {
        id: 'deneyler',
        title: 'Küçük Mucitler Laboratuvarı',
        description:
            'Çocuklar için interaktif fen deneyleri: pusuladan termometreye, gölge oyunundan ışıldayan devreye 23 etkileşimli düzenek.',
        meta: '23 deney · İnteraktif',
        icon: FlaskConical,
        accent: {
            icon: 'from-emerald-400 to-teal-500',
            strip: 'from-emerald-300 via-teal-300 to-cyan-200',
            glow: 'rgba(16, 185, 129, 0.28)',
        },
        kind: 'static',
        href: '/deneyler/',
        status: 'ready',
        level: 'hepsi',
    },
    {
        id: 'gunes-sistemi',
        title: '3D Güneş Sistemi Planetaryumu',
        description:
            '14 ayrı keşif istasyonu: 3D Planetaryum, NASA Eyes (Güneş, Dünya, ISS, Asteroit, Ötegezegen), Solar System Scope, 100K Yıldız, Ventusky, Earth Nullschool, The Size of Space, 3D Mevsimler, Asteroid Launcher ve Space Elevator.',
        meta: '14 Modül · Planetaryum · NASA Eyes · Solar Scope · Ventusky · 3D Mevsimler',
        icon: Orbit,
        accent: {
            icon: 'from-sky-500 to-indigo-600',
            strip: 'from-sky-400 via-indigo-400 to-purple-400',
            glow: 'rgba(56, 189, 248, 0.32)',
        },
        kind: 'static',
        href: '/gunes-sistemi/',
        status: 'ready',
        level: 'hepsi',
    },
    {
        id: 'akil-oyunlari',
        title: 'Matematiksel Akıl Oyunları',
        description:
            'Mantıksal akıl yürütme ve problem çözme atölyesi: Hanoi Kuleleri, KenKen, Untangle, Sihirli Kareler, Chomp, Monty Hall, Kakuro, Kripto-Aritmetik, Dört Renk, Lazer ve daha fazlası.',
        meta: '17 Akıl Oyunu · Algoritma · Strateji',
        icon: Puzzle,
        accent: {
            icon: 'from-violet-500 to-fuchsia-600',
            strip: 'from-violet-400 via-fuchsia-400 to-pink-300',
            glow: 'rgba(168, 85, 247, 0.3)',
        },
        kind: 'static',
        href: '/akil-oyunlari/',
        status: 'ready',
        level: 'ortaokul',
    },
    {
        id: 'kodlama',
        title: 'Kodlama Parkı',
        description:
            'Görsel blok kodlama, 12 seviyeli labirent algoritması, Turtle geometrisi ve adım adım hata ayıklama atölyesi.',
        meta: '12 Seviye · Blok Kodlama · Turtle Çizim',
        icon: Bot,
        accent: {
            icon: 'from-blue-500 to-indigo-600',
            strip: 'from-blue-400 via-indigo-400 to-cyan-300',
            glow: 'rgba(59, 130, 246, 0.3)',
        },
        kind: 'static',
        href: '/kodlama/',
        status: 'ready',
        level: 'hepsi',
    },
    {
        id: 'insan-vucudu',
        title: 'İnsan Vücudu Atlası',
        description:
            'İnteraktif 3D anatomi keşfi: İskelet ve organ katmanları, canlı atan kalp ve kan dolaşımı simülasyonu, sanal biyoloji mikroskobu.',
        meta: '3D Anatomi · Canlı Kalp BPM · Sanal Mikroskop',
        icon: Dna,
        accent: {
            icon: 'from-rose-500 to-pink-600',
            strip: 'from-rose-400 via-pink-400 to-red-300',
            glow: 'rgba(244, 63, 94, 0.3)',
        },
        kind: 'static',
        href: '/insan-vucudu/',
        status: 'ready',
        level: 'ortaokul',
    },
    {
        id: 'geometri',
        title: 'Dinamik GeoLaboratuvar',
        description:
            'Görsel geometri atölyesi: İnteraktif çivili Geoboard tahtası, açıölçer (iletki) atölyesi, 3D prizma açınım katlama, fraktal üretici ve Mathigon Polypad sanal matematik tuvali.',
        meta: 'Geoboard · Mathigon Polypad · 3D Açınım · Fraktal',
        icon: Shapes,
        accent: {
            icon: 'from-amber-500 to-orange-600',
            strip: 'from-amber-400 via-orange-400 to-yellow-300',
            glow: 'rgba(245, 158, 11, 0.3)',
        },
        kind: 'static',
        href: '/geometri/',
        status: 'ready',
        level: 'ortaokul',
    },
    {
        id: 'muzik',
        title: 'Akustik & Müzik Atölyesi',
        description:
            'Ses fiziği ve enstrüman laboratuvarı: Sanal piyano ve davul kiti, canlı ses dalgası osiloskopu ve 16 adımlı ritim sekanslayıcı.',
        meta: 'Synthesizer · Canlı Osiloskop · 16-Step Beat',
        icon: Music,
        accent: {
            icon: 'from-purple-500 to-pink-600',
            strip: 'from-purple-400 via-pink-400 to-fuchsia-300',
            glow: 'rgba(168, 85, 247, 0.3)',
        },
        kind: 'static',
        href: '/muzik/',
        status: 'ready',
        level: 'hepsi',
    },
    {
        id: 'turkce',
        title: 'Sözcük Avcıları & Dil Parkı',
        description:
            'Türkçe ve dil becerileri: 5 harfli Sözcük Avı (Wordle & Anagram), TDK İmla Arenası, Noktalama Masalı ve Deyimler Dedektifi.',
        meta: 'Sözcük Avı · TDK İmla · Deyimler Dedektifi',
        icon: BookOpen,
        accent: {
            icon: 'from-teal-500 to-emerald-600',
            strip: 'from-teal-400 via-emerald-400 to-cyan-300',
            glow: 'rgba(20, 184, 166, 0.3)',
        },
        kind: 'static',
        href: '/turkce/',
        status: 'ready',
        level: 'ortaokul',
    },
    {
        id: 'tarih-atlasi',
        title: 'Zaman Kapsülü & Tarih Atlası',
        description:
            'Tarih ve coğrafya kaşifi: Göbeklitepe\'den Cumhuriyet\'e interaktif zaman çizelgesi, 7 bölge Türkiye kültür haritası ve İpek Yolu kervanı.',
        meta: 'Tarihsel Zaman Çizelgesi · Kültür Haritası · İpek Yolu',
        icon: Globe,
        accent: {
            icon: 'from-amber-600 to-yellow-600',
            strip: 'from-amber-400 via-yellow-400 to-orange-300',
            glow: 'rgba(217, 119, 6, 0.3)',
        },
        kind: 'static',
        href: '/tarih-atlasi/',
        status: 'ready',
        level: 'ortaokul',
    },
    {
        id: 'finans-pazar',
        title: 'Küçük Girişimciler Pazarı',
        description:
            'Finansal okuryazarlık ve cebir: Market kasası para üstü hesaplama, denge terazisi ile denklem çözme ve limonata standı bütçe simülasyonu.',
        meta: 'Kasa Para Üstü · Cebir Terazisi · Bütçe Yönetimi',
        icon: Coins,
        accent: {
            icon: 'from-emerald-500 to-teal-600',
            strip: 'from-emerald-400 via-teal-400 to-cyan-300',
            glow: 'rgba(16, 185, 129, 0.3)',
        },
        kind: 'static',
        href: '/finans-pazar/',
        status: 'ready',
        level: 'ortaokul',
    },
    {
        id: 'zaman-makinesi',
        title: 'Zaman Makinesi',
        description:
            'Akrep ve yelkovanı sürükleyerek saat kurma ve okuma, günlük rutini sıralama, aylar ve mevsimler çarkı, süre tahmini oyunları.',
        meta: 'Saat Okuma · Günüm · Takvim Çarkı · Süre',
        icon: Clock,
        accent: {
            icon: 'from-orange-400 to-amber-500',
            strip: 'from-orange-300 via-amber-300 to-yellow-200',
            glow: 'rgba(249, 115, 22, 0.3)',
        },
        kind: 'static',
        href: '/zaman-makinesi/',
        status: 'ready',
        level: 'ilkokul',
    },
    {
        id: 'kesir-atolyesi',
        title: 'Pizza Kesir Atölyesi',
        description:
            'Pizzayı eşit dilimlere bölüp boyama, kesir duvarında karşılaştırma, sayı doğrusunda kesir bulma ve bir çokluğun kesrini hesaplama.',
        meta: 'Pizza Dilimle · Kesir Duvarı · Sayı Doğrusu',
        icon: Pizza,
        accent: {
            icon: 'from-rose-500 to-orange-400',
            strip: 'from-rose-300 via-orange-300 to-amber-200',
            glow: 'rgba(225, 29, 72, 0.28)',
        },
        kind: 'static',
        href: '/kesir-atolyesi/',
        status: 'ready',
        level: 'ilkokul',
    },
    {
        id: 'trafik-parki',
        title: 'Güvenli Sokak',
        description:
            'Trafik ışığında sola-sağa-sola bakarak karşıya geçme, trafik işaretleri, güvenli okul yolu haritası ve bisiklet güvenliği.',
        meta: 'Karşıya Geç · İşaretler · Okul Yolu · Güvenli Yolcu',
        icon: TrafficCone,
        accent: {
            icon: 'from-green-500 to-lime-500',
            strip: 'from-green-300 via-lime-300 to-yellow-200',
            glow: 'rgba(22, 163, 74, 0.28)',
        },
        kind: 'static',
        href: '/trafik-parki/',
        status: 'ready',
        level: 'ilkokul',
    },
    {
        id: 'duygu-bahcesi',
        title: 'Duygu Bahçesi',
        description:
            'Yüz ifadelerinden duyguları tanıma, sosyal durumlarda doğru davranışı seçme, nefes balonu ile sakinleşme ve haftalık duygu günlüğü.',
        meta: 'Duygu Yüzleri · Ne Yapardın? · Nefes Balonu',
        icon: HeartHandshake,
        accent: {
            icon: 'from-pink-500 to-rose-400',
            strip: 'from-pink-300 via-rose-300 to-orange-200',
            glow: 'rgba(219, 39, 119, 0.28)',
        },
        kind: 'static',
        href: '/duygu-bahcesi/',
        status: 'ready',
        level: 'ilkokul',
    },
    {
        id: 'harf-treni',
        title: 'Harf Treni',
        description:
            'Ses temelli ilk okuma-yazma: sesi dinleyip harf balonunu patlatma, hece vagonlarıyla kelime kurma, resim-kelime eşleştirme ve parmakla harf yazma.',
        meta: 'Harf Avı · Hece Treni · Harf Yazma',
        icon: TrainFront,
        accent: {
            icon: 'from-blue-500 to-sky-400',
            strip: 'from-blue-300 via-sky-300 to-cyan-200',
            glow: 'rgba(37, 99, 235, 0.28)',
        },
        kind: 'static',
        href: '/harf-treni/',
        status: 'ready',
        level: 'ilkokul',
    },
    {
        id: 'minik-ressam',
        title: 'Minik Ressam Stüdyosu',
        description:
            'Ana renkleri karıştırma laboratuvarı, simetri aynasıyla kelebek ve kar tanesi çizimi, örüntü tamamlama ve sayılarla boyama.',
        meta: 'Renk Lab · Simetri Aynası · Örüntüler',
        icon: Palette,
        accent: {
            icon: 'from-violet-500 to-fuchsia-400',
            strip: 'from-violet-300 via-fuchsia-300 to-pink-200',
            glow: 'rgba(124, 58, 237, 0.28)',
        },
        kind: 'static',
        href: '/minik-ressam/',
        status: 'ready',
        level: 'ilkokul',
    },
    {
        id: 'ingilizce-kasaba',
        title: 'Hello Kasabası',
        description:
            'İlkokul İngilizcesi: kasaba haritasında yer adları, dinle ve seç kelime oyunu (renkler, sayılar, hayvanlar…), basit diyaloglar ve hafıza kartları.',
        meta: 'Town · Listen & Click · Let’s Talk · Memory',
        icon: Languages,
        accent: {
            icon: 'from-cyan-500 to-teal-400',
            strip: 'from-cyan-300 via-teal-300 to-lime-200',
            glow: 'rgba(8, 145, 178, 0.28)',
        },
        kind: 'static',
        href: '/ingilizce-kasaba/',
        status: 'ready',
        level: 'ilkokul',
    },
    {
        id: 'mahallem-haritam',
        title: 'Mahallem ve Haritam',
        description:
            'Kendi mahalle krokini çizme, pusula yönleriyle hedef bulma, kuşbakışı görünüm eşleştirme ve meslekleri çalıştıkları yerlere taşıma.',
        meta: 'Kroki · Pusula · Kuşbakışı · Meslekler',
        icon: Compass,
        accent: {
            icon: 'from-teal-500 to-emerald-400',
            strip: 'from-teal-300 via-emerald-300 to-amber-200',
            glow: 'rgba(13, 148, 136, 0.28)',
        },
        kind: 'static',
        href: '/mahallem-haritam/',
        status: 'ready',
        level: 'ilkokul',
    },
    {
        id: 'simetri-tamamla',
        title: 'Simetri ile Tamamla',
        description:
            'Kareli kâğıtta yarım kalan resimleri tamamlama: böcek ve kelebekleri ayna simetrisiyle, göl manzaralarını su yansımasıyla, desenleri dönme simetrisiyle bitir.',
        meta: 'Ayna Simetrisi · Su Yansıması · Dönme Simetrisi',
        icon: FlipHorizontal2,
        accent: {
            icon: 'from-purple-500 to-orange-400',
            strip: 'from-purple-300 via-orange-300 to-amber-200',
            glow: 'rgba(147, 51, 234, 0.28)',
        },
        kind: 'static',
        href: '/simetri-tamamla/',
        status: 'ready',
        level: 'ilkokul',
    },
    {
        id: 'terazi',
        title: 'Terazi Ustası',
        description:
            'Pazar, oyuncakçı ve kargo merkezinde teraziyi dengele, gizemli kütleleri bul, 12 oyun görevinde yıldız topla. Maketinle de deney yap.',
        meta: '4. sınıf · 12 görev · 3 bölüm',
        icon: Scale,
        accent: {
            icon: 'from-blue-500 to-violet-500',
            strip: 'from-sky-300 via-violet-300 to-amber-300',
            glow: 'rgba(99, 102, 241, 0.28)',
        },
        kind: 'static',
        href: '/terazi/',
        status: 'ready',
        level: 'ilkokul',
    },
    {
        id: 'batar-yuzer',
        title: 'Batar mı, Yüzer mi?',
        description:
            'Tahmin et ve dene: 20 nesneyi suya bırakıp sonucu gözle, hamurdan kayık yapıp bilye yükle, tuzlu suda yumurtayı yüzdür. Yazdırılabilir gözlem formuyla.',
        meta: 'Tahmin Et ve Dene · Hamur Kayık · Tuzlu Su',
        icon: Sailboat,
        accent: {
            icon: 'from-sky-500 to-cyan-400',
            strip: 'from-sky-300 via-cyan-300 to-teal-200',
            glow: 'rgba(2, 132, 199, 0.28)',
        },
        kind: 'static',
        href: '/batar-yuzer/',
        status: 'ready',
        level: 'ilkokul',
    },
    {
        id: 'elektrik-devresi',
        title: 'Basit Elektrik Devresi',
        description:
            'Pil, ampul, anahtar, zil ve motorla devre kurup görevleri tamamlama; iletken ve yalıtkan maddeleri test etme; elektriği güvenli kullanma kartları.',
        meta: 'Devre Kur · İletken mi? · Güvenli Elektrik',
        icon: Lightbulb,
        accent: {
            icon: 'from-amber-500 to-orange-500',
            strip: 'from-yellow-300 via-amber-300 to-orange-300',
            glow: 'rgba(234, 88, 12, 0.28)',
        },
        kind: 'static',
        href: '/elektrik-devresi/',
        status: 'ready',
        level: 'ilkokul',
    },
    {
        id: 'tohumdan-bitkiye',
        title: 'Tohumdan Bitkiye',
        description:
            'Sanal saksıda fasulye yetiştirme, su-ışık-sıcaklık için 3 saksılı adil test deneyi, bitkinin kısımları ve sofradaki bitkiler, gerçek fasulye günlüğü.',
        meta: 'Sanal Saksı · 3 Saksı Deneyi · Kısımlar · Günlük',
        icon: Sprout,
        accent: {
            icon: 'from-green-500 to-lime-400',
            strip: 'from-green-300 via-lime-300 to-yellow-200',
            glow: 'rgba(22, 163, 74, 0.28)',
        },
        kind: 'static',
        href: '/tohumdan-bitkiye/',
        status: 'ready',
        level: 'ilkokul',
    },
];

/** Ana sayfa klasörleri; uygulamaların mevcut adresleri ve sınıf atamaları korunur. */
export interface PortalFolder extends PortalModule {
    kind: 'folder';
    moduleIds: string[];
}

export const PORTAL_FOLDERS: PortalFolder[] = [
    {
        id: 'satranc-merkezi',
        title: 'Satranç',
        description: 'Taşları öğrenin, bulmacaları çözün ve arkadaşlarınızla canlı maç yapın. Tüm satranç çalışmalarınız burada.',
        meta: 'Satranç eğitimi · Canlı maç',
        icon: Crown,
        accent: {
            icon: 'from-amber-400 to-orange-500',
            strip: 'from-amber-300 via-orange-300 to-yellow-200',
            glow: 'rgba(245, 158, 11, 0.28)',
        },
        kind: 'folder',
        href: '/satranc-merkezi',
        status: 'ready',
        moduleIds: ['satranc', 'canli-satranc'],
    },
    {
        id: 'kesif-alani',
        title: 'Keşif Alanı',
        description: 'Deneyler, bilim, akıl oyunları, kodlama, sanat ve daha fazlası. Merak ettiğiniz bir çalışmayı seçip keşfetmeye başlayın.',
        icon: FolderOpen,
        accent: {
            icon: 'from-emerald-400 to-teal-500',
            strip: 'from-emerald-300 via-teal-300 to-cyan-200',
            glow: 'rgba(16, 185, 129, 0.28)',
        },
        kind: 'folder',
        href: '/kesif-alani',
        status: 'ready',
        moduleIds: PORTAL_MODULES.filter((mod) => mod.kind === 'static' && !['satranc', 'canli-satranc'].includes(mod.id)).map((mod) => mod.id),
    },
];

export function findFolder(id: string): PortalFolder | undefined {
    return PORTAL_FOLDERS.find((folder) => folder.id === id);
}

/** Ana sayfadaki dört giriş; sınıf yönetimi üst menüden açılır. */
export const PORTAL_HOME_ENTRIES: PortalModule[] = [
    PORTAL_FOLDERS[0],
    ...['defterlerim', 'etkinlikler'].flatMap((id) => PORTAL_MODULES.filter((mod) => mod.id === id)),
    PORTAL_FOLDERS[1],
];

/** Kayıtlı bir bölümü kimliğinden bul. */
export function findModule(id: string): PortalModule | undefined {
    return PORTAL_MODULES.find((m) => m.id === id);
}

/** Uygulama içi bir görünümün hangi bölüme karşılık geldiğini bul. */
export function findModuleByView(view: MainView): PortalModule | undefined {
    return PORTAL_MODULES.find((m) => m.kind === 'internal' && m.view === view);
}
