import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Check,
  Clock,
  Code2,
  Copy,
  Link2,
  MessageSquare,
  Type,
  X,
} from 'lucide-react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { ScrollReveal } from './ScrollReveal';
import { CollaborationPanel } from './CollaborationPanel';
import { useCollab, type CollabRoomId } from '../contexts/CollabContext';
import { useLanguage, type PortfolioLang } from '../contexts/LanguageContext';
import { playClick, playOpen, playTab } from '../utils/sound';

export type NoteCategory = 'semua' | 'frontend' | 'ai' | 'saas' | 'keamanan';

export interface NoteCodeSnippet {
  title: string;
  language: string;
  code: string;
}

export interface NoteArticle {
  id: string;
  category: Exclude<NoteCategory, 'semua'>;
  categoryLabel: string;
  title: string;
  date: string;
  readTime: string;
  excerpt: string;
  paragraphs: string[];
  codeSnippet?: NoteCodeSnippet;
  takeaways: string[];
}

function getNoteFilters(lang: PortfolioLang): { id: NoteCategory; label: string }[] {
  if (lang === 'en') {
    return [
      { id: 'semua', label: 'All' },
      { id: 'frontend', label: 'Frontend' },
      { id: 'ai', label: 'AI & Product' },
      { id: 'saas', label: 'Dashboard & SaaS' },
      { id: 'keamanan', label: 'Web Security' },
    ];
  }
  return [
    { id: 'semua', label: 'Semua' },
    { id: 'frontend', label: 'Frontend' },
    { id: 'ai', label: 'AI & Produk' },
    { id: 'saas', label: 'Dashboard & SaaS' },
    { id: 'keamanan', label: 'Keamanan Web' },
  ];
}

const NOTES_ID: NoteArticle[] = [
  {
    id: 'transisi-60fps',
    category: 'frontend',
    categoryLabel: 'Frontend',
    title: 'Merancang transisi antarmuka yang tetap halus di perangkat menengah',
    date: 'Maret 2026',
    readTime: '5 mnt baca',
    excerpt:
      'Mengapa membatasi animasi pada transform dan opacity membuat aplikasi web terasa lebih responsif tanpa membebani baterai.',
    paragraphs: [
      'Banyak antarmuka modern terlihat mengesankan di laptop kelas atas, tetapi mulai tersendat ketika dibuka lewat ponsel kelas menengah. Penyebab paling umum biasanya berasal dari animasi properti tata letak seperti width, height, atau margin yang memicu perhitungan ulang layout di setiap frame.',
      'Dengan memusatkan animasi pada properti yang dikerjakan GPU—seperti transform, opacity, dan sedikit filter—browser dapat menjaga laju frame tetap stabil. Hasilnya bukan hanya lebih mulus, melainkan juga terasa lebih tenang dan presisi saat pengguna menekan tombol atau membuka modal.',
      'Terakhir, selalu sediakan dukungan prefers-reduced-motion agar pengunjung yang sensitif terhadap gerakan cepat tetap mendapatkan pengalaman membaca yang nyaman.',
    ],
    codeSnippet: {
      title: 'Konfigurasi transisi composited yang ringan',
      language: 'TypeScript',
      code: `export const CARD_TRANSITION = {
  duration: 0.22,
  ease: [0.16, 1, 0.3, 1] as const,
};

// Hanya animasikan properti GPU (transform & opacity)
export const cardVariants = {
  hidden: { opacity: 0, y: 12, scale: 0.98 },
  visible: { opacity: 1, y: 0, scale: 1, transition: CARD_TRANSITION },
};`,
    },
    takeaways: [
      'Utamakan properti transform dan opacity untuk transisi rutin.',
      'Jaga durasi umpan balik tombol di kisaran 150–200ms agar terasa sigap.',
      'Uji animasi scroll dan modal langsung di perangkat layar sentuh.',
    ],
  },
  {
    id: 'alur-clipforge',
    category: 'ai',
    categoryLabel: 'AI & Produk',
    title: 'Membuat alur pemotongan video otomatis lebih konsisten untuk kreator',
    date: 'Februari 2026',
    readTime: '6 mnt baca',
    excerpt:
      'Catatan di balik perancangan preset gaya editing di ClipForge AI agar hasil klip tetap rapi dan hemat waktu revisi.',
    paragraphs: [
      'Bagi para clipper, bagian paling melelahkan dari mengolah video panjang bukanlah proses ekspor akhir, melainkan mengambil keputusan kecil berulang kali: di mana hook dimulai, berapa panjang jeda yang harus dipangkas, dan apakah teks caption masih terbaca di rasio vertikal.',
      'Alih-alih membanjiri layar dengan puluhan tombol pengaturan, pendekatan yang lebih efektif adalah menyusun preset gaya yang jelas—seperti Podcast Dinamis, Highlight Cepat, dan Sinematik. Setiap preset membawa aturan ritme potongan dan komposisi caption yang langsung bisa ditinjau.',
      'Saat pengguna masih bisa menggeser potongan secara manual dengan pratinjau instan, otomatisasi berubah dari sekadar eksperimen menjadi alat bantu kerja yang benar-benar diandalkan.',
    ],
    codeSnippet: {
      title: 'Pemisahan preset gaya & rasio bingkai',
      language: 'TypeScript',
      code: `type AspectRatio = '9:16' | '1:1' | '16:9';

interface ClipPreset {
  id: 'podcast' | 'highlight' | 'sinematik';
  cutIntervalSec: [number, number];
  trimSilenceMs: number;
}

export function getFrameClass(ratio: AspectRatio): string {
  if (ratio === '9:16') return 'w-44 aspect-[9/16]';
  if (ratio === '1:1') return 'w-56 aspect-square';
  return 'w-full max-w-sm aspect-video';
}`,
    },
    takeaways: [
      'Kurangi beban keputusan dengan preset yang punya karakter jelas.',
      'Selalu beri ruang kendali manual setelah rekomendasi otomatis muncul.',
      'Pratinjau lintas rasio (9:16, 1:1, 16:9) mencegah salah potong sejak awal.',
    ],
  },
  {
    id: 'kasirloka-pos-stok',
    category: 'saas',
    categoryLabel: 'Dashboard & SaaS',
    title: 'Menjaga sinkronisasi stok dan margin kasir multi-cabang tetap konsisten',
    date: 'April 2026',
    readTime: '5 mnt baca',
    excerpt:
      'Bagaimana KasirLoka memodelkan pengurangan stok SKU, peringatan batas minimum, dan perhitungan omzet harian agar bebas selisih data.',
    paragraphs: [
      'Di banyak bisnis ritel dan kedai kopi lokal, masalah terbesar bukan kurangnya fitur laporan, melainkan data transaksi kasir yang terpisah dari catatan stok bahan baku. Akibatnya, manajer baru sadar stok habis setelah pesanan pelanggan terlanjur masuk.',
      'Dalam perancangan KasirLoka, setiap transaksi checkout langsung menurunkan stok SKU dan menaikkan hitungan terjual dalam satu transisi state deterministik. Saat stok menyentuh ambang minimum (minStock), indikator peringatan langsung aktif sehingga tim toko bisa mengisi ulang sebelum kehabisan.',
      'Untuk performa antarmuka di tablet kasir, seluruh metrik ringkasan seperti total omzet, jumlah order, dan hitungan SKU kritis dihitung secara turunan dari sumber state tunggal—menghindari angka laporan yang tidak sinkron.',
    ],
    codeSnippet: {
      title: 'Pembaruan stok deterministik & deteksi ambang minimum',
      language: 'TypeScript',
      code: `interface SkuItem {
  id: string;
  price: number;
  stock: number;
  minStock: number;
  sold: number;
}

export function applyCheckout(skus: SkuItem[], skuId: string): SkuItem[] {
  return skus.map((item) =>
    item.id === skuId && item.stock > 0
      ? { ...item, stock: item.stock - 1, sold: item.sold + 1 }
      : item,
  );
}

export const getLowStockCount = (skus: SkuItem[]) =>
  skus.filter((item) => item.stock <= item.minStock).length;`,
    },
    takeaways: [
      'Gunakan satu sumber data untuk stok aktif dan metrik omzet agar tidak selisih.',
      'Pasang ambang minimum per SKU agar peringatan restock muncul lebih awal.',
      'Pastikan tombol kasir dan filter kategori nyaman disentuh di layar tablet.',
    ],
  },
  {
    id: 'pola-phishing-qr',
    category: 'keamanan',
    categoryLabel: 'Keamanan Web',
    title: 'Membaca pola tautan phishing dan kode QR sebelum mengklik',
    date: 'Januari 2026',
    readTime: '4 mnt baca',
    excerpt:
      'Tiga indikator sederhana yang digunakan dalam konsep Aman QR untuk membantu pengguna mengenali risiko tautan lebih awal.',
    paragraphs: [
      'Kode QR memudahkan kita membuka tautan tanpa mengetik, tetapi kemudahan yang sama sering dimanfaatkan untuk menyamarkan alamat tujuan. Pengguna baru menyadari kejanggalan setelah halaman tiruan terbuka penuh di layar ponsel.',
      'Langkah pencegahan pertama selalu dimulai dari membaca struktur dasar URL: apakah memakai koneksi HTTPS, apakah domain aslinya terlihat jelas tanpa pemendek berlapis, dan apakah teks tautan memancing rasa panik seperti klaim hadiah atau verifikasi akun mendesak.',
      'Peringatan keamanan akan jauh lebih berguna bila disertai langkah verifikasi praktis yang singkat, bukan sekadar label merah tanpa penjelasan.',
    ],
    codeSnippet: {
      title: 'Pemeriksa protokol HTTPS & pemendek tautan berlapis',
      language: 'TypeScript',
      code: `export function evaluateRiskSignals(rawUrl: string) {
  const normalized = /^https?:\\/\\//i.test(rawUrl) ? rawUrl : \`https://\${rawUrl}\`;
  const parsed = new URL(normalized);
  const host = parsed.hostname.toLowerCase();

  return {
    isHttps: /^https:\\/\\//i.test(rawUrl),
    isShortener: /(bit\\.ly|tinyurl\\.com|s\\.id|cutt\\.ly)/i.test(host),
    suspiciousTld: /\\.(xyz|top|click|zip|icu)$/i.test(host),
    host,
  };
}`,
    },
    takeaways: [
      'Tampilkan domain tujuan asli sebelum membuka tautan dari QR.',
      'Gabungkan warna indikator risiko dengan ikon dan penjelasan bahasa awam.',
      'Bandingkan informasi berantai dengan kanal resmi sebelum dibagikan.',
    ],
  },
];

const NOTES_EN: NoteArticle[] = [
  {
    id: 'transisi-60fps',
    category: 'frontend',
    categoryLabel: 'Frontend',
    title: 'Designing UI transitions that stay smooth on mid-range devices',
    date: 'March 2026',
    readTime: '5 min read',
    excerpt:
      'Why keeping animations scoped to transform and opacity makes web apps feel faster without draining mobile battery.',
    paragraphs: [
      'Many modern interfaces look effortless on flagship laptops yet stutter when opened on mid-range phones. The culprit is almost always animating layout properties like width, height, or margin, forcing browser layout recalculations on every frame.',
      'By focusing motion on GPU-composited properties—primarily transform and opacity—the browser keeps frame pacing steady. Interactions feel calmer and more deliberate whenever someone clicks a tab or opens a modal.',
      'Finally, always honor prefers-reduced-motion so visitors sensitive to rapid visual movement get an equally comfortable reading experience.',
    ],
    codeSnippet: {
      title: 'Lightweight GPU-composited transition config',
      language: 'TypeScript',
      code: `export const CARD_TRANSITION = {
  duration: 0.22,
  ease: [0.16, 1, 0.3, 1] as const,
};

// Animate composited properties only (transform & opacity)
export const cardVariants = {
  hidden: { opacity: 0, y: 12, scale: 0.98 },
  visible: { opacity: 1, y: 0, scale: 1, transition: CARD_TRANSITION },
};`,
    },
    takeaways: [
      'Prefer composited transform and opacity properties for routine transitions.',
      'Keep button feedback snappy in the 150–200ms range.',
      'Test scroll reveals and modal choreography directly on touch devices.',
    ],
  },
  {
    id: 'alur-clipforge',
    category: 'ai',
    categoryLabel: 'AI & Product',
    title: 'Making automated video clipping more consistent for creators',
    date: 'February 2026',
    readTime: '6 min read',
    excerpt:
      'Notes behind designing editing style presets in ClipForge AI so multi-format exports stay clean and fast to review.',
    paragraphs: [
      'For video clippers, the exhausting part of processing long-form streams is not the final export—it is making dozens of small repetitive decisions: where the hook starts, how much silence to trim, and whether captions stay legible in vertical framing.',
      'Instead of overwhelming the screen with raw sliders, organizing intent into clear style presets—Dynamic Podcast, Fast Highlight, and Cinematic—gives creators predictable rhythm and caption rules immediately.',
      'When manual timeline adjustments remain effortless right alongside instant previews, automation turns into a practical daily tool rather than a novelty.',
    ],
    codeSnippet: {
      title: 'Decoupling editing style presets from aspect framing',
      language: 'TypeScript',
      code: `type AspectRatio = '9:16' | '1:1' | '16:9';

interface ClipPreset {
  id: 'podcast' | 'highlight' | 'sinematik';
  cutIntervalSec: [number, number];
  trimSilenceMs: number;
}

export function getFrameClass(ratio: AspectRatio): string {
  if (ratio === '9:16') return 'w-44 aspect-[9/16]';
  if (ratio === '1:1') return 'w-56 aspect-square';
  return 'w-full max-w-sm aspect-video';
}`,
    },
    takeaways: [
      'Reduce decision fatigue with distinct, predictable style presets.',
      'Always keep manual override fast after automated suggestions appear.',
      'Multi-aspect previews (9:16, 1:1, 16:9) catch framing crops early.',
    ],
  },
  {
    id: 'kasirloka-pos-stok',
    category: 'saas',
    categoryLabel: 'Dashboard & SaaS',
    title: 'Keeping multi-branch POS stock and margin summaries deterministic',
    date: 'April 2026',
    readTime: '5 min read',
    excerpt:
      'How KasirLoka structures atomic SKU stock deduction, low-threshold alerts, and derived revenue totals without reconciliation drift.',
    paragraphs: [
      'In independent retail stores and coffee bars, the core bottleneck is rarely a missing chart—it is POS checkout records living separately from ingredient inventory logs, leaving managers unaware of stockouts until an order fails.',
      'In KasirLoka, each checkout transaction decrements SKU stock and increments units sold in a single deterministic state transition. As soon as inventory reaches minStock, low-stock highlights surface immediately so staff can restock before running dry.',
      'To keep tablet storefront interfaces snappy, summary KPIs—period revenue, total orders, and critical stock counts—are derived directly from the same canonical SKU array, eliminating mismatched numbers between tabs.',
    ],
    codeSnippet: {
      title: 'Deterministic checkout decrement & low-stock guard',
      language: 'TypeScript',
      code: `interface SkuItem {
  id: string;
  price: number;
  stock: number;
  minStock: number;
  sold: number;
}

export function applyCheckout(skus: SkuItem[], skuId: string): SkuItem[] {
  return skus.map((item) =>
    item.id === skuId && item.stock > 0
      ? { ...item, stock: item.stock - 1, sold: item.sold + 1 }
      : item,
  );
}

export const getLowStockCount = (skus: SkuItem[]) =>
  skus.filter((item) => item.stock <= item.minStock).length;`,
    },
    takeaways: [
      'Derive revenue and order KPIs from the same canonical SKU state.',
      'Attach explicit minStock thresholds per item to surface alerts early.',
      'Optimize POS tap targets and category filters for tablet counters.',
    ],
  },
  {
    id: 'pola-phishing-qr',
    category: 'keamanan',
    categoryLabel: 'Web Security',
    title: 'Spotting phishing links and QR payloads before tapping through',
    date: 'January 2026',
    readTime: '4 min read',
    excerpt:
      'Three plain-language signals used in Aman QR to help everyday users evaluate link safety early.',
    paragraphs: [
      'QR codes make opening URLs effortless, but that same convenience often hides the actual destination domain until a spoofed page has already loaded on mobile.',
      'The first layer of defense starts with inspecting basic URL structure: checking HTTPS enforcement, revealing layered link shorteners, and flagging urgency-bait keywords like prize claims or account suspension warnings.',
      'Security warnings work best when paired with short verification checklists rather than vague red alerts.',
    ],
    codeSnippet: {
      title: 'HTTPS & layered shortener signal parser',
      language: 'TypeScript',
      code: `export function evaluateRiskSignals(rawUrl: string) {
  const normalized = /^https?:\\/\\//i.test(rawUrl) ? rawUrl : \`https://\${rawUrl}\`;
  const parsed = new URL(normalized);
  const host = parsed.hostname.toLowerCase();

  return {
    isHttps: /^https:\\/\\//i.test(rawUrl),
    isShortener: /(bit\\.ly|tinyurl\\.com|s\\.id|cutt\\.ly)/i.test(host),
    suspiciousTld: /\\.(xyz|top|click|zip|icu)$/i.test(host),
    host,
  };
}`,
    },
    takeaways: [
      'Surface the true destination hostname before launching any decoded QR URL.',
      'Pair risk color badges with icons and plain-language explanations.',
      'Cross-verify urgent forwarded claims against official organization channels.',
    ],
  },
];

export function getNotes(lang: PortfolioLang): NoteArticle[] {
  return lang === 'en' ? NOTES_EN : NOTES_ID;
}

interface NotesSectionProps {
  selectedNoteId?: string | null;
  onSelectNoteId?: (noteId: string | null) => void;
  onShowToast?: (message: string, type?: 'success' | 'info') => void;
}

export function NotesSection({
  selectedNoteId: controlledNoteId,
  onSelectNoteId,
  onShowToast,
}: NotesSectionProps) {
  const { lang, t } = useLanguage();
  const { getRoomNoteCount, getRoomPresence } = useCollab();
  const [activeCategory, setActiveCategory] = useState<NoteCategory>('semua');
  const [internalNoteId, setInternalNoteId] = useState<string | null>(null);
  const [largeText, setLargeText] = useState(false);
  const [readProgress, setReadProgress] = useState(0);
  const [noteCopied, setNoteCopied] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);

  const selectedNoteId = controlledNoteId !== undefined ? controlledNoteId : internalNoteId;
  const setSelectedNoteId = (nextId: string | null) => {
    if (onSelectNoteId) {
      onSelectNoteId(nextId);
    } else {
      setInternalNoteId(nextId);
    }
  };

  const notes = useMemo(() => getNotes(lang), [lang]);
  const filters = useMemo(() => getNoteFilters(lang), [lang]);

  const selectedNote = useMemo(
    () => (selectedNoteId ? notes.find((n) => n.id === selectedNoteId) ?? null : null),
    [notes, selectedNoteId],
  );

  useEffect(() => {
    setReadProgress(0);
    setNoteCopied(false);
    setCodeCopied(false);
  }, [selectedNoteId]);

  const visibleNotes = useMemo(() => {
    if (activeCategory === 'semua') return notes;
    return notes.filter((note) => note.category === activeCategory);
  }, [activeCategory, notes]);

  useEffect(() => {
    if (!selectedNote) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (onSelectNoteId) {
          onSelectNoteId(null);
        } else {
          setInternalNoteId(null);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedNote, onSelectNoteId]);

  return (
    <section
      id="catatan"
      className="scroll-mt-20 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]"
    >
      <div className="mx-auto max-w-6xl px-6 py-16 md:px-10 md:py-20">
        <ScrollReveal className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-medium text-[var(--text-muted)]">
              {t('Catatan Teknis', 'Engineering Notes')}
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-medium tracking-[-0.02em] text-[var(--text-primary)] sm:text-4xl [text-wrap:balance]">
              {t('Tulisan singkat seputar web & AI', 'Short essays on web craft & AI')}
            </h2>
          </div>

          <div
            role="tablist"
            aria-label={t('Filter kategori catatan', 'Filter notes by category')}
            className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-1 self-start sm:self-auto"
          >
            {filters.map((tab) => {
              const isActive = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    playTab();
                    setActiveCategory(tab.id);
                  }}
                  className={`relative rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    isActive
                      ? 'text-white'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="noteFilterActive"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-[var(--accent)]"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </ScrollReveal>

        <LayoutGroup id="notes-showcase">
          <motion.div
            layout
            className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2"
          >
            <AnimatePresence mode="popLayout">
              {visibleNotes.map((note, idx) => {
                const roomId = `note:${note.id}` as CollabRoomId;
                const noteCount = getRoomNoteCount(roomId);
                const activeReaders = getRoomPresence(roomId).length;
                const staggerDelay = Math.min(idx * 0.06, 0.24);
                return (
                  <motion.div
                    layout
                    key={note.id}
                    initial={{ opacity: 0, y: 16, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.16, delay: 0 } }}
                    transition={{
                      layout: { type: 'spring', stiffness: 320, damping: 28, mass: 0.72 },
                      opacity: { duration: 0.34, delay: staggerDelay, ease: [0.16, 1, 0.3, 1] },
                      y: { duration: 0.38, delay: staggerDelay, ease: [0.16, 1, 0.3, 1] },
                      scale: { duration: 0.34, delay: staggerDelay, ease: [0.16, 1, 0.3, 1] },
                    }}
                    className="h-full"
                  >
                    <motion.button
                      type="button"
                      whileHover={{ y: -4 }}
                      whileTap={{ scale: 0.98 }}
                      transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                      onClick={() => {
                        playOpen();
                        setSelectedNoteId(note.id);
                      }}
                      className="group flex h-full w-full flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-6 text-left transition-colors hover:border-[var(--border-strong)] cursor-pointer"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                          <div className="flex flex-wrap items-center gap-2">
                            <span>{note.categoryLabel}</span>
                            <span aria-hidden="true">·</span>
                            <span>{note.date}</span>
                          </div>
                          {(noteCount > 0 || activeReaders > 0) && (
                            <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono-num text-[11px] text-[var(--text-secondary)]">
                              {activeReaders > 0 && (
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                              )}
                              <MessageSquare className="h-3 w-3 text-[var(--accent)]" strokeWidth={1.75} />
                              {noteCount}
                            </span>
                          )}
                        </div>

                        <h3 className="mt-3 font-display text-xl font-medium leading-snug text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                          {note.title}
                        </h3>

                        <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                          {note.excerpt}
                        </p>
                      </div>

                      <div className="mt-6 flex items-center justify-between border-t border-[var(--border-hairline)] pt-4 text-xs text-[var(--text-muted)]">
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5" strokeWidth={1.75} />
                          {note.readTime}
                        </span>
                        <span className="inline-flex items-center gap-1 font-medium text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                          {t('Baca & Diskusi', 'Read & Collaborate')}
                          <ArrowUpRight
                            className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                            strokeWidth={1.75}
                          />
                        </span>
                      </div>
                    </motion.button>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.div>
        </LayoutGroup>
      </div>

      {/* Article Reader Modal */}
      <AnimatePresence>
        {selectedNote && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="note-modal-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => {
                playClick();
                setSelectedNoteId(null);
              }}
              className="absolute inset-0 bg-black/72 backdrop-blur-sm"
            />

            <motion.article
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.97 }}
              transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl will-change-transform"
            >
              {/* Reading progress bar */}
              <div className="h-[2px] w-full bg-[var(--border-hairline)]">
                <div
                  className="h-full bg-[var(--accent)] transition-[width] duration-150"
                  style={{ width: `${Math.round(readProgress * 100)}%` }}
                />
              </div>

              <div className="flex items-start justify-between gap-4 border-b border-[var(--border-hairline)] px-6 py-5 sm:px-8">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                    <span>{selectedNote.categoryLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedNote.date}</span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedNote.readTime}</span>
                  </div>
                  <h3
                    id="note-modal-title"
                    className="mt-1.5 font-display text-2xl font-medium leading-snug text-[var(--text-primary)]"
                  >
                    {selectedNote.title}
                  </h3>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      playTab();
                      setLargeText((prev) => !prev);
                    }}
                    title={t('Ubah ukuran teks baca', 'Toggle reading font size')}
                    aria-pressed={largeText}
                    className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2 text-xs font-medium transition-colors cursor-pointer ${
                      largeText
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                    }`}
                  >
                    <Type className="h-3.5 w-3.5" strokeWidth={1.75} />
                    {largeText ? 'A+' : 'A'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      const url = `${window.location.origin}${window.location.pathname}?note=${encodeURIComponent(selectedNote.id)}#catatan`;
                      navigator.clipboard?.writeText(url).catch(() => {});
                      setNoteCopied(true);
                      onShowToast?.(
                        t('Tautan artikel berhasil disalin.', 'Article link copied.'),
                        'success',
                      );
                      window.setTimeout(() => setNoteCopied(false), 1800);
                    }}
                    aria-label={t('Salin tautan catatan', 'Copy note link')}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    {noteCopied ? (
                      <Check className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={2} />
                    ) : (
                      <Link2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    )}
                  </button>

                  <motion.button
                    type="button"
                    whileHover={{ rotate: 90 }}
                    whileTap={{ scale: 0.92 }}
                    onClick={() => {
                      playClick();
                      setSelectedNoteId(null);
                    }}
                    aria-label={t('Tutup artikel', 'Close article')}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <X className="h-4 w-4" strokeWidth={1.75} />
                  </motion.button>
                </div>
              </div>

              <div
                onScroll={(e) => {
                  const el = e.currentTarget;
                  const max = el.scrollHeight - el.clientHeight;
                  setReadProgress(max > 0 ? Math.min(1, el.scrollTop / max) : 1);
                }}
                className="flex-1 overflow-y-auto px-6 py-6 sm:px-8 space-y-5"
              >
                {selectedNote.paragraphs.map((paragraph, idx) => (
                  <p
                    key={idx}
                    className={`${
                      largeText ? 'text-base sm:text-[17px]' : 'text-sm sm:text-[15px]'
                    } leading-[1.8] text-[var(--text-secondary)] transition-[font-size] duration-150`}
                  >
                    {paragraph}
                  </p>
                ))}

                {selectedNote.codeSnippet && (
                  <div className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
                    <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/70 px-4 py-2.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <Code2 className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" strokeWidth={1.75} />
                        <span className="truncate text-xs font-medium text-[var(--text-primary)]">
                          {selectedNote.codeSnippet.title}
                        </span>
                        <span className="rounded border border-[var(--border-hairline)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)] shrink-0">
                          {selectedNote.codeSnippet.language}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          playClick();
                          navigator.clipboard
                            ?.writeText(selectedNote.codeSnippet!.code)
                            .catch(() => {});
                          setCodeCopied(true);
                          onShowToast?.(
                            t('Cuplikan kode disalin.', 'Code snippet copied.'),
                            'success',
                          );
                          window.setTimeout(() => setCodeCopied(false), 1800);
                        }}
                        className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] shrink-0 cursor-pointer"
                      >
                        {codeCopied ? (
                          <>
                            <Check className="h-3 w-3 text-[var(--accent)]" strokeWidth={2} />
                            {t('Tersalin', 'Copied')}
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" strokeWidth={1.75} />
                            {t('Salin Kode', 'Copy')}
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-[var(--text-primary)]">
                      <code>{selectedNote.codeSnippet.code}</code>
                    </pre>
                  </div>
                )}

                <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                    <BookOpen className="h-4 w-4 text-[var(--accent)]" strokeWidth={1.75} />
                    {t('Poin Ringkas', 'Key Takeaways')}
                  </div>
                  <ul className="mt-3 space-y-2 text-sm text-[var(--text-secondary)]">
                    {selectedNote.takeaways.map((tip) => (
                      <li key={tip}>— {tip}</li>
                    ))}
                  </ul>
                </div>

                <div className="border-t border-[var(--border-hairline)] pt-6">
                  <CollaborationPanel
                    roomId={`note:${selectedNote.id}` as CollabRoomId}
                    activeSectionLabel={t('Membaca Artikel', 'Reading Essay')}
                    sectionOptions={
                      lang === 'en'
                        ? [
                            'Full Essay',
                            'Opening Context',
                            'Core Implementation',
                            'Key Takeaways',
                          ]
                        : [
                            'Keseluruhan Artikel',
                            'Konteks Pembuka',
                            'Implementasi Teknis',
                            'Poin Ringkas',
                          ]
                    }
                    onNotify={onShowToast}
                  />
                </div>
              </div>
            </motion.article>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
