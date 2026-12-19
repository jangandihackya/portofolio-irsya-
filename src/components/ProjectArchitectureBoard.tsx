import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  Cpu,
  Database,
  LayoutGrid,
  Monitor,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { ProjectItem } from '../data/portfolioData';
import { useLanguage, type PortfolioLang } from '../contexts/LanguageContext';
import { playClick, playTab } from '../utils/sound';

type LayerKey = 'all' | 'client' | 'logic' | 'data' | 'output';

interface ArchNode {
  id: string;
  order: string;
  layer: Exclude<LayerKey, 'all'>;
  stage: string;
  title: string;
  summary: string;
  protocol: string;
  guarantee: string;
  technologies: string[];
  tradeoff: string;
  upstream: string[];
  downstream: string[];
}

interface ArchBlueprint {
  headline: string;
  subtitle: string;
  nodes: ArchNode[];
  edges: { from: string; to: string; label: string }[];
  notes: string[];
}

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

const LAYER_META: Record<
  Exclude<LayerKey, 'all'>,
  {
    idLabel: string;
    enLabel: string;
    icon: typeof Monitor;
    dotClass: string;
    borderActiveClass: string;
    bgActiveClass: string;
  }
> = {
  client: {
    idLabel: 'Client / UI',
    enLabel: 'Client / UI',
    icon: Monitor,
    dotClass: 'bg-sky-500',
    borderActiveClass: 'border-sky-500/70',
    bgActiveClass: 'bg-sky-500/10 text-sky-600 dark:text-sky-400',
  },
  logic: {
    idLabel: 'Logika Inti',
    enLabel: 'Core Logic',
    icon: Cpu,
    dotClass: 'bg-[var(--accent)]',
    borderActiveClass: 'border-[var(--accent)]',
    bgActiveClass: 'bg-[var(--accent-soft)] text-[var(--accent)]',
  },
  data: {
    idLabel: 'Data & API',
    enLabel: 'Data & API',
    icon: Database,
    dotClass: 'bg-emerald-500',
    borderActiveClass: 'border-emerald-500/70',
    bgActiveClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  },
  output: {
    idLabel: 'Output & QA',
    enLabel: 'Output & QA',
    icon: ShieldCheck,
    dotClass: 'bg-amber-500',
    borderActiveClass: 'border-amber-500/70',
    bgActiveClass: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  },
};

function getBlueprints(lang: PortfolioLang): Record<ProjectItem['demoType'], ArchBlueprint> {
  if (lang === 'en') {
    return {
      clipforge: {
        headline: 'Video clipping workflow from raw source to publish-ready cuts',
        subtitle: 'Select any node or filter by layer to inspect data contracts and engineering decisions.',
        nodes: [
          {
            id: 'source',
            order: '01',
            layer: 'client',
            stage: 'Ingestion',
            title: 'Source Video & Timeline UI',
            summary: 'Uploads or links long-form podcasts and streams into a responsive browser timeline workspace.',
            protocol: 'File Blob / Metadata Stream',
            guarantee: 'Instant scrub preview',
            technologies: ['React', 'TypeScript', 'HTML5 Video'],
            tradeoff: 'Keeps preview metadata lightweight in client state instead of eager full-frame decoding.',
            upstream: [],
            downstream: ['segment'],
          },
          {
            id: 'segment',
            order: '02',
            layer: 'logic',
            stage: 'Analysis',
            title: 'Key Moment Segmenter',
            summary: 'Maps speaker turns, energy peaks, and topic shifts into timestamped candidate clip ranges.',
            protocol: 'JSON Timestamp Ranges',
            guarantee: 'Deterministic cut points',
            technologies: ['Node.js', 'Transcript Index', 'State Reducer'],
            tradeoff: 'Separates detection output from editing presets so users can tweak boundaries without re-scanning.',
            upstream: ['source'],
            downstream: ['preset'],
          },
          {
            id: 'preset',
            order: '03',
            layer: 'logic',
            stage: 'Transform',
            title: 'Style & Ratio Preset Engine',
            summary: 'Applies dynamic pacing, caption layout tokens, and framing crops across 9:16, 1:1, and 16:9.',
            protocol: 'Typed Preset Config',
            guarantee: 'Zero layout shift preview',
            technologies: ['Tailwind CSS', 'CSS Aspect Locks', 'TypeScript'],
            tradeoff: 'Preset schemas are declarative JSON objects, making new brand templates trivial to add.',
            upstream: ['segment'],
            downstream: ['export'],
          },
          {
            id: 'export',
            order: '04',
            layer: 'output',
            stage: 'Render',
            title: 'FFmpeg Export Pipeline',
            summary: 'Packages validated trim markers, subtitle tracks, and crop specs into publish-ready clips.',
            protocol: 'FFmpeg Filter Graph',
            guarantee: 'Consistent caption safe-zones',
            technologies: ['FFmpeg Workflow', 'MP4 H.264', 'SRT / VTT'],
            tradeoff: 'Defers heavy encoding until user locks the exact cut inside the lightweight preview stage.',
            upstream: ['preset'],
            downstream: [],
          },
        ],
        edges: [
          { from: 'source', to: 'segment', label: 'Duration & markers' },
          { from: 'segment', to: 'preset', label: 'Candidate windows' },
          { from: 'preset', to: 'export', label: 'Crop & caption spec' },
        ],
        notes: [
          'Separating timeline state from preset configurations keeps previews responsive even on mid-range laptops.',
          'All aspect-ratio switches reuse the same clip boundaries without mutating original source metadata.',
        ],
      },
      nusakala: {
        headline: 'Full-stack browser architecture for the 3D Nusantara action-puzzle game',
        subtitle: 'Inspect how Three.js rendering, procedural Web Audio, authoritative Express validation, and Firestore connect.',
        nodes: [
          {
            id: 'engine',
            order: '01',
            layer: 'client',
            stage: '3D Client',
            title: 'Three.js World & Controls',
            summary: 'Renders 9 interconnected regions, platform collisions, weather shifts, and keyboard/gamepad/touch input.',
            protocol: '60fps Frame Loop',
            guarantee: 'Clamped delta physics',
            technologies: ['React 19', 'Three.js', 'TypeScript'],
            tradeoff: 'Separates the React HUD layer from the imperative Three.js scene loop to prevent re-render jank.',
            upstream: [],
            downstream: ['audio', 'api'],
          },
          {
            id: 'audio',
            order: '02',
            layer: 'logic',
            stage: 'Audio Engine',
            title: 'Gamelan & Spatial Sound',
            summary: 'Generates adaptive Pelog/Slendro melodies and positional waterfall/wind ambience on the fly.',
            protocol: 'Web Audio API Graph',
            guarantee: 'Zero large audio downloads',
            technologies: ['Web Audio API', 'Synthesizer Nodes', '3D Panner'],
            tradeoff: 'Procedural synthesis cuts bundle weight dramatically while adapting seamlessly to combat states.',
            upstream: ['engine'],
            downstream: ['storage'],
          },
          {
            id: 'api',
            order: '03',
            layer: 'data',
            stage: 'Backend',
            title: 'Authoritative Express API',
            summary: 'Validates shop purchases, reward claims, leaderboard runs, and redeem codes using Firebase ID tokens.',
            protocol: 'HTTPS REST + Bearer Token',
            guarantee: 'Rate-limited validation',
            technologies: ['Node.js', 'Express', 'Firebase Admin'],
            tradeoff: 'Server-authoritative checks keep leaderboards fair instead of trusting raw client score submissions.',
            upstream: ['engine'],
            downstream: ['storage'],
          },
          {
            id: 'storage',
            order: '04',
            layer: 'output',
            stage: 'Data & QA',
            title: 'Firestore & 70 Vitest Specs',
            summary: 'Separates private player cloud saves, public leaderboard entries, admin RBAC, and automated rule tests.',
            protocol: 'Firestore Security Rules',
            guarantee: '70 passing test specs',
            technologies: ['Cloud Firestore', 'Firebase Auth', 'Vitest'],
            tradeoff: 'Strict document ownership rules plus guest fallback allow smooth offline-friendly PWA play.',
            upstream: ['audio', 'api'],
            downstream: [],
          },
        ],
        edges: [
          { from: 'engine', to: 'audio', label: 'Zone & weather cues' },
          { from: 'engine', to: 'api', label: 'Signed run payload' },
          { from: 'api', to: 'storage', label: 'Atomic cloud commit' },
        ],
        notes: [
          'Supports both Guest play and Google Sign-In with automatic progress synchronization and PWA caching.',
          'Hardened firestore.rules isolates private player saves from public leaderboard records and admin actions.',
        ],
      },
      amanqr: {
        headline: 'Deterministic client-side link safety verification pipeline',
        subtitle: 'Click any stage to inspect how raw URLs or QR strings are normalized, scored, and explained safely.',
        nodes: [
          {
            id: 'input',
            order: '01',
            layer: 'client',
            stage: 'Capture',
            title: 'URL Paste & QR Decoder',
            summary: 'Accepts manual link text or decoded QR payload strings without auto-navigating to the target.',
            protocol: 'Plain String Input',
            guarantee: 'Zero automatic redirects',
            technologies: ['React', 'TypeScript', 'Input Sanitizer'],
            tradeoff: 'Never triggers preview fetches or tracking pings to suspicious domains during inspection.',
            upstream: [],
            downstream: ['parser'],
          },
          {
            id: 'parser',
            order: '02',
            layer: 'logic',
            stage: 'Parsing',
            title: 'URL Normalizer & Dissector',
            summary: 'Breaks input into protocol, hostname, subdomain depth, query parameters, and punycode lookalikes.',
            protocol: 'WHATWG URL API',
            guarantee: 'Deterministic output',
            technologies: ['Browser URL API', 'Regex Guards', 'TypeScript'],
            tradeoff: 'Relies on built-in standards-compliant parsing rather than brittle string splitting.',
            upstream: ['input'],
            downstream: ['rules'],
          },
          {
            id: 'rules',
            order: '03',
            layer: 'data',
            stage: 'Heuristics',
            title: 'Risk Rule & Pattern Engine',
            summary: 'Evaluates missing HTTPS, layered link shorteners, IP hosts, and brand-impersonation bait words.',
            protocol: 'Weighted Risk Score',
            guarantee: 'Explainable rule flags',
            technologies: ['Rule Registry', 'Static Heuristics', 'Local Checks'],
            tradeoff: 'Runs entirely on-device for instant feedback and privacy—even on slow mobile connections.',
            upstream: ['parser'],
            downstream: ['verdict'],
          },
          {
            id: 'verdict',
            order: '04',
            layer: 'output',
            stage: 'Guidance',
            title: 'Risk Tier & Anti-Hoax Panel',
            summary: 'Surfaces 3 clear risk tiers paired with plain-language verification checks before sharing links.',
            protocol: 'Accessible UI Verdict',
            guarantee: 'Readable non-tech copy',
            technologies: ['Tailwind CSS', 'ARIA Alerts', 'Action Checklist'],
            tradeoff: 'Pairs technical URL flags with practical human checklists so users catch social engineering too.',
            upstream: ['rules'],
            downstream: [],
          },
        ],
        edges: [
          { from: 'input', to: 'parser', label: 'Raw string payload' },
          { from: 'parser', to: 'rules', label: 'Parsed URL parts' },
          { from: 'rules', to: 'verdict', label: 'Matched risk flags' },
        ],
        notes: [
          'Zero external URL pings ensure inspected links cannot log the visitor IP or confirm an active target.',
          'Warning badges use color plus explicit text labels so status stays unambiguous in every lighting condition.',
        ],
      },
      kasirloka: {
        headline: 'Multi-branch POS checkout and real-time inventory synchronization',
        subtitle: 'Select any node to trace how cashier sales update branch stock thresholds and net margin summaries.',
        nodes: [
          {
            id: 'pos',
            order: '01',
            layer: 'client',
            stage: 'POS Input',
            title: 'Tablet & Desktop Cashier UI',
            summary: 'Streamlines order entry, category filtering, and quick checkout for storefront retail & F&B staff.',
            protocol: 'Optimistic UI Cart',
            guarantee: 'Low-tap rush-hour UX',
            technologies: ['React', 'TypeScript', 'Tailwind CSS'],
            tradeoff: 'Prioritizes large touch targets and instant local feedback over dense multi-tab modal forms.',
            upstream: [],
            downstream: ['ledger'],
          },
          {
            id: 'ledger',
            order: '02',
            layer: 'logic',
            stage: 'Stock Delta',
            title: 'SKU Delta & Threshold Guard',
            summary: 'Validates available branch inventory, deducts sold units, and flags items dipping below safe stock.',
            protocol: 'Typed Atomic Transaction',
            guarantee: 'No negative stock drift',
            technologies: ['TypeScript Models', 'Node.js', 'REST API'],
            tradeoff: 'Stores immutable stock movement deltas rather than blindly overwriting totals from stale devices.',
            upstream: ['pos'],
            downstream: ['alerts', 'metrics'],
          },
          {
            id: 'alerts',
            order: '03',
            layer: 'data',
            stage: 'Sync & Alerts',
            title: 'Branch Restock Triggers',
            summary: 'Routes low-stock warnings per branch with one-click replenishment shortcuts for store managers.',
            protocol: 'Branch-Scoped Query',
            guarantee: 'Per-branch isolation',
            technologies: ['Branch Filters', 'SKU Registry', 'REST Sync'],
            tradeoff: 'Branch-level threshold rules accommodate different store sizes without duplicating product catalogs.',
            upstream: ['ledger'],
            downstream: ['metrics'],
          },
          {
            id: 'metrics',
            order: '04',
            layer: 'output',
            stage: 'Analytics',
            title: 'Owner Revenue & Margin View',
            summary: 'Aggregates daily net revenue, unit volume, and margin ratios across 7-day and 30-day windows.',
            protocol: 'Deterministic Rollup',
            guarantee: 'Consistent IDR rounding',
            technologies: ['Tabular Monospace', 'Chart Rollups', 'Responsive Grid'],
            tradeoff: 'Calculates summaries directly from transaction records so cashier totals and owner dashboards always match.',
            upstream: ['ledger', 'alerts'],
            downstream: [],
          },
        ],
        edges: [
          { from: 'pos', to: 'ledger', label: 'Checkout line items' },
          { from: 'ledger', to: 'alerts', label: 'Low-stock deltas' },
          { from: 'ledger', to: 'metrics', label: 'Verified sales rows' },
        ],
        notes: [
          'Single-source TypeScript types unify SKU pricing, stock thresholds, and margin rollups end-to-end.',
          'Responsive grid adapts smoothly from countertop tablets to manager laptops without hiding key alerts.',
        ],
      },
    };
  }

  return {
    clipforge: {
      headline: 'Alur pengolahan klip video dari sumber panjang ke format siap unggah',
      subtitle: 'Pilih salah satu node atau saring per lapisan untuk melihat kontrak data dan keputusan teknisnya.',
      nodes: [
        {
          id: 'source',
          order: '01',
          layer: 'client',
          stage: 'Input',
          title: 'Sumber Video & Timeline UI',
          summary: 'Memasukkan video podcast atau siaran panjang ke ruang kerja timeline yang ringan di browser.',
          protocol: 'File Blob / Metadata Stream',
          guarantee: 'Pratinjau geser instan',
          technologies: ['React', 'TypeScript', 'HTML5 Video'],
          tradeoff: 'Menyimpan metadata pratinjau ringan di state klien dibanding memaksa decoding seluruh frame di awal.',
          upstream: [],
          downstream: ['segment'],
        },
        {
          id: 'segment',
          order: '02',
          layer: 'logic',
          stage: 'Analisis',
          title: 'Deteksi Momen Inti',
          summary: 'Memetakan pergantian pembicara dan topik menjadi rentang waktu kandidat klip yang terstruktur.',
          protocol: 'JSON Rentang Timestamp',
          guarantee: 'Titik potong deterministik',
          technologies: ['Node.js', 'Indeks Transkrip', 'State Reducer'],
          tradeoff: 'Memisahkan hasil deteksi dari preset gaya sehingga kreator bebas menggeser batas potong tanpa memindai ulang.',
          upstream: ['source'],
          downstream: ['preset'],
        },
        {
          id: 'preset',
          order: '03',
          layer: 'logic',
          stage: 'Transformasi',
          title: 'Mesin Preset Gaya & Rasio',
          summary: 'Menerapkan tempo, tata letak caption, dan bingkai potong untuk rasio 9:16, 1:1, serta 16:9.',
          protocol: 'Konfigurasi Preset Bertipe',
          guarantee: 'Pratinjau tanpa layout shift',
          technologies: ['Tailwind CSS', 'Aspect Lock CSS', 'TypeScript'],
          tradeoff: 'Skema preset berbentuk konfigurasi deklaratif sehingga template editing baru mudah ditambahkan.',
          upstream: ['segment'],
          downstream: ['export'],
        },
        {
          id: 'export',
          order: '04',
          layer: 'output',
          stage: 'Render',
          title: 'Pipeline Ekspor FFmpeg',
          summary: 'Membungkus penanda potong, trek subtitle, dan dimensi crop menjadi klip siap publikasi.',
          protocol: 'Graf Filter FFmpeg',
          guarantee: 'Zona aman subtitle rapi',
          technologies: ['FFmpeg Workflow', 'MP4 H.264', 'SRT / VTT'],
          tradeoff: 'Menunda proses encoding berat hingga potongan akhir benar-benar disetujui di pratinjau ringan.',
          upstream: ['preset'],
          downstream: [],
        },
      ],
      edges: [
        { from: 'source', to: 'segment', label: 'Durasi & penanda' },
        { from: 'segment', to: 'preset', label: 'Kandidat klip' },
        { from: 'preset', to: 'export', label: 'Spesifikasi crop & caption' },
      ],
      notes: [
        'Pemisahan state timeline dan konfigurasi preset menjaga pratinjau tetap ringan di laptop kelas menengah.',
        'Perubahan rasio layar memakai ulang rentang klip yang sama tanpa mengubah metadata sumber asli.',
      ],
    },
    nusakala: {
      headline: 'Arsitektur full-stack game action-puzzle 3D Nusantara di peramban',
      subtitle: 'Telusuri bagaimana Three.js, audio Web Audio prosedural, API Express otoritatif, dan Firestore saling terhubung.',
      nodes: [
        {
          id: 'engine',
          order: '01',
          layer: 'client',
          stage: 'Klien 3D',
          title: 'Dunia Three.js & Kontrol',
          summary: 'Merender 9 wilayah terhubung, kolisi platform, cuaca dinamis, dan input keyboard/gamepad/sentuh.',
          protocol: 'Loop Frame 60fps',
          guarantee: 'Fisika delta terkunci',
          technologies: ['React 19', 'Three.js', 'TypeScript'],
          tradeoff: 'Memisahkan antarmuka HUD React dari loop adegan Three.js agar tidak memicu render ulang berlebih.',
          upstream: [],
          downstream: ['audio', 'api'],
        },
        {
          id: 'audio',
          order: '02',
          layer: 'logic',
          stage: 'Mesin Audio',
          title: 'Gamelan & Spasial 3D',
          summary: 'Menghasilkan melodi Pelog/Slendro adaptif serta suara air terjun dan angin secara prosedural.',
          protocol: 'Graf Web Audio API',
          guarantee: 'Tanpa unduhan audio besar',
          technologies: ['Web Audio API', 'Node Synthesizer', '3D Panner'],
          tradeoff: 'Sintesis prosedural memangkas ukuran bundle sekaligus menyesuaikan musik dengan kondisi pertarungan.',
          upstream: ['engine'],
          downstream: ['storage'],
        },
        {
          id: 'api',
          order: '03',
          layer: 'data',
          stage: 'Backend',
          title: 'API Express Otoritatif',
          summary: 'Memvalidasi pembelian toko, klaim hadiah, skor papan peringkat, dan kode redeem dengan token Firebase.',
          protocol: 'HTTPS REST + Bearer Token',
          guarantee: 'Validasi dengan rate limit',
          technologies: ['Node.js', 'Express', 'Firebase Admin'],
          tradeoff: 'Validasi sisi server menjaga integritas papan peringkat dibanding mempercayai kiriman skor langsung dari klien.',
          upstream: ['engine'],
          downstream: ['storage'],
        },
        {
          id: 'storage',
          order: '04',
          layer: 'output',
          stage: 'Data & QA',
          title: 'Firestore & 70 Tes Vitest',
          summary: 'Memisahkan cloud save privat pemain, papan peringkat publik, RBAC admin, dan 70 pengujian otomatis.',
          protocol: 'Aturan Keamanan Firestore',
          guarantee: '70 pengujian lulus',
          technologies: ['Cloud Firestore', 'Firebase Auth', 'Vitest'],
          tradeoff: 'Aturan kepemilikan dokumen ketat plus mode Tamu memastikan pengalaman main PWA tetap lancar.',
          upstream: ['audio', 'api'],
          downstream: [],
        },
      ],
      edges: [
        { from: 'engine', to: 'audio', label: 'Sinyal wilayah & cuaca' },
        { from: 'engine', to: 'api', label: 'Payload progres bertoken' },
        { from: 'api', to: 'storage', label: 'Simpan atomik cloud' },
      ],
      notes: [
        'Mendukung mode Tamu maupun Login Google dengan sinkronisasi awan (cloud save) dan cache PWA.',
        'Aturan keamanan firestore.rules memisahkan data privat pemain, papan peringkat publik, dan akses admin.',
      ],
    },
    amanqr: {
      headline: 'Alur verifikasi keamanan tautan deterministik di balik kode QR',
      subtitle: 'Klik tiap tahap untuk melihat bagaimana tautan mentah diurai, dinilai, dan dijelaskan secara aman.',
      nodes: [
        {
          id: 'input',
          order: '01',
          layer: 'client',
          stage: 'Input',
          title: 'Teks URL & Ekstraksi QR',
          summary: 'Menerima tempelan tautan manual atau hasil baca kode QR tanpa langsung membuka alamat tujuan.',
          protocol: 'Input String Murni',
          guarantee: 'Tanpa redirect otomatis',
          technologies: ['React', 'TypeScript', 'Sanitizer Input'],
          tradeoff: 'Tidak pernah mengirim permintaan pra-muat ke domain mencurigakan saat proses pemeriksaan.',
          upstream: [],
          downstream: ['parser'],
        },
        {
          id: 'parser',
          order: '02',
          layer: 'logic',
          stage: 'Parsing',
          title: 'Normalisasi & Pengurai URL',
          summary: 'Membedah protokol, hostname, kedalaman subdomain, parameter kueri, dan karakter tiruan punycode.',
          protocol: 'API URL Standar Browser',
          guarantee: 'Hasil parsing deterministik',
          technologies: ['WHATWG URL API', 'Regex Guard', 'TypeScript'],
          tradeoff: 'Memakai parser standar peramban agar konsisten dibanding pemotongan string manual yang rapuh.',
          upstream: ['input'],
          downstream: ['rules'],
        },
        {
          id: 'rules',
          order: '03',
          layer: 'data',
          stage: 'Heuristik',
          title: 'Mesin Aturan & Pola Risiko',
          summary: 'Menandai ketiadaan HTTPS, pemendek tautan berlapis, host IP, dan kata umpan phishing umum.',
          protocol: 'Skor Risiko Berbobot',
          guarantee: 'Alasan terukur & transparan',
          technologies: ['Registri Aturan', 'Heuristik Lokal', 'Validasi Pola'],
          tradeoff: 'Berjalan lokal di perangkat sehingga cepat dan menjaga privasi bahkan di koneksi seluler lambat.',
          upstream: ['parser'],
          downstream: ['verdict'],
        },
        {
          id: 'verdict',
          order: '04',
          layer: 'output',
          stage: 'Panduan',
          title: 'Status Risiko & Anti-Hoaks',
          summary: 'Menampilkan 3 tingkat kewaspadaan beserta daftar periksa verifikasi fakta dalam bahasa sederhana.',
          protocol: 'Ringkasan UI Aksesibel',
          guarantee: 'Mudah dipahami awam',
          technologies: ['Tailwind CSS', 'ARIA Alert', 'Checklist Aksi'],
          tradeoff: 'Memadukan indikator teknis URL dengan panduan manusiawi agar rekayasa sosial tetap terdeteksi.',
          upstream: ['rules'],
          downstream: [],
        },
      ],
      edges: [
        { from: 'input', to: 'parser', label: 'String URL mentah' },
        { from: 'parser', to: 'rules', label: 'Komponen URL terurai' },
        { from: 'rules', to: 'verdict', label: 'Indikator risiko' },
      ],
      notes: [
        'Tanpa ping keluar ke situs tujuan, alamat IP pengguna tidak bocor ke pihak yang dicurigai.',
        'Lencana risiko menggabungkan warna dan label teks tegas agar tetap jelas di berbagai kondisi layar.',
      ],
    },
    kasirloka: {
      headline: 'Alur kasir multi-cabang dan sinkronisasi stok SKU secara real-time',
      subtitle: 'Pilih tiap node untuk menelusuri bagaimana transaksi kasir memperbarui stok dan ringkasan margin.',
      nodes: [
        {
          id: 'pos',
          order: '01',
          layer: 'client',
          stage: 'Kasir POS',
          title: 'Antarmuka Tablet & Desktop',
          summary: 'Mempercepat input pesanan, saringan kategori, dan pembayaran untuk operasional ritel maupun F&B.',
          protocol: 'State Keranjang Optimistis',
          guarantee: 'Minim ketukan jam sibuk',
          technologies: ['React', 'TypeScript', 'Tailwind CSS'],
          tradeoff: 'Mengutamakan tombol sentuh lega dan umpan balik lokal instan dibanding form modal bertumpuk.',
          upstream: [],
          downstream: ['ledger'],
        },
        {
          id: 'ledger',
          order: '02',
          layer: 'logic',
          stage: 'Delta Stok',
          title: 'Validasi SKU & Ambang Aman',
          summary: 'Memeriksa ketersediaan stok cabang, memotong unit terjual, dan mendeteksi SKU di bawah batas minimum.',
          protocol: 'Transaksi Atomik Bertipe',
          guarantee: 'Tanpa selisih stok minus',
          technologies: ['Model TypeScript', 'Node.js', 'REST API'],
          tradeoff: 'Mencatat delta pergerakan stok secara berurutan dibanding menimpa angka total dari perangkat berbeda.',
          upstream: ['pos'],
          downstream: ['alerts', 'metrics'],
        },
        {
          id: 'alerts',
          order: '03',
          layer: 'data',
          stage: 'Peringatan',
          title: 'Pemicu Isi Ulang Cabang',
          summary: 'Mengarahkan tanda stok menipis per cabang lengkap dengan pintasan isi ulang cepat untuk manajer.',
          protocol: 'Kueri Lingkup Cabang',
          guarantee: 'Isolasi data per outlet',
          technologies: ['Filter Cabang', 'Registri SKU', 'Sinkronisasi REST'],
          tradeoff: 'Ambang stok diatur per cabang sesuai kapasitas toko tanpa perlu menduplikasi katalog produk.',
          upstream: ['ledger'],
          downstream: ['metrics'],
        },
        {
          id: 'metrics',
          order: '04',
          layer: 'output',
          stage: 'Laporan',
          title: 'Ringkasan Omzet & Margin',
          summary: 'Mengagregasi total pendapatan bersih, volume terjual, dan rasio margin rentang 7 maupun 30 hari.',
          protocol: 'Agregasi Deterministik',
          guarantee: 'Pembulatan Rupiah akurat',
          technologies: ['Angka Monospace', 'Ringkasan Grafik', 'Grid Responsif'],
          tradeoff: 'Menghitung laporan langsung dari catatan transaksi agar angka kasir dan pemilik selalu konsisten.',
          upstream: ['ledger', 'alerts'],
          downstream: [],
        },
      ],
      edges: [
        { from: 'pos', to: 'ledger', label: 'Item transaksi' },
        { from: 'ledger', to: 'alerts', label: 'Delta stok menipis' },
        { from: 'ledger', to: 'metrics', label: 'Rekap penjualan' },
      ],
      notes: [
        'Tipe data TypeScript tunggal menyelaraskan harga SKU, ambang stok, dan perhitungan margin dari ujung ke ujung.',
        'Tata letak grid responsif beradaptasi mulus dari tablet meja kasir hingga laptop pemilik usaha.',
      ],
    },
  };
}

interface ProjectArchitectureBoardProps {
  project: ProjectItem;
}

export function ProjectArchitectureBoard({ project }: ProjectArchitectureBoardProps) {
  const { lang, t } = useLanguage();
  const blueprint = useMemo(() => getBlueprints(lang)[project.demoType], [lang, project.demoType]);
  const [selectedNodeId, setSelectedNodeId] = useState<string>(blueprint.nodes[0].id);
  const [layerFilter, setLayerFilter] = useState<LayerKey>('all');

  const selectedNode = useMemo(
    () => blueprint.nodes.find((n) => n.id === selectedNodeId) ?? blueprint.nodes[0],
    [blueprint.nodes, selectedNodeId],
  );

  const connectedIds = useMemo(() => {
    const set = new Set<string>([selectedNode.id, ...selectedNode.upstream, ...selectedNode.downstream]);
    return set;
  }, [selectedNode]);

  const activeEdgeLabels = useMemo(() => {
    return blueprint.edges.filter((e) => e.from === selectedNode.id || e.to === selectedNode.id);
  }, [blueprint.edges, selectedNode.id]);

  const layerOptions: { key: LayerKey; label: string }[] = [
    { key: 'all', label: t('Semua Lapisan', 'All Layers') },
    { key: 'client', label: lang === 'en' ? LAYER_META.client.enLabel : LAYER_META.client.idLabel },
    { key: 'logic', label: lang === 'en' ? LAYER_META.logic.enLabel : LAYER_META.logic.idLabel },
    { key: 'data', label: lang === 'en' ? LAYER_META.data.enLabel : LAYER_META.data.idLabel },
    { key: 'output', label: lang === 'en' ? LAYER_META.output.enLabel : LAYER_META.output.idLabel },
  ];

  const handleSelectLayer = (next: LayerKey) => {
    playTab();
    setLayerFilter(next);
    if (next !== 'all') {
      const firstMatch = blueprint.nodes.find((n) => n.layer === next);
      if (firstMatch) setSelectedNodeId(firstMatch.id);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header + Layer Filter Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
            {t('Papan Arsitektur Sistem', 'Interactive Architecture Board')}
          </p>
          <h3 className="mt-1 font-display text-xl font-medium tracking-[-0.015em] text-[var(--text-primary)]">
            {blueprint.headline}
          </h3>
          <p className="mt-1 text-xs text-[var(--text-muted)]">{blueprint.subtitle}</p>
        </div>

        <div
          role="group"
          aria-label={t('Filter lapisan arsitektur', 'Filter architecture layers')}
          className="flex flex-wrap items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-1 shrink-0"
        >
          {layerOptions.map((option) => {
            const active = layerFilter === option.key;
            return (
              <button
                key={option.key}
                type="button"
                aria-pressed={active}
                onClick={() => handleSelectLayer(option.key)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-hairline)] shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Blueprint Grid Canvas */}
      <div className="relative overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 sm:p-5">
        <div
          aria-hidden="true"
          className="bg-dot-grid pointer-events-none absolute inset-0 opacity-45"
        />

        <div className="relative z-10 grid grid-cols-1 gap-3 lg:grid-cols-4">
          {blueprint.nodes.map((node, idx) => {
            const meta = LAYER_META[node.layer];
            const Icon = meta.icon;
            const isSelected = node.id === selectedNode.id;
            const isConnected = connectedIds.has(node.id);
            const matchesFilter = layerFilter === 'all' || node.layer === layerFilter;
            const dimmed = !matchesFilter || (!isSelected && !isConnected);

            return (
              <div key={node.id} className="relative flex flex-col">
                <motion.button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    playClick();
                    setSelectedNodeId(node.id);
                  }}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.985 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                  className={`group flex h-full w-full flex-col rounded-xl border p-4 text-left transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                    isSelected
                      ? `${meta.borderActiveClass} bg-[var(--bg-surface)] shadow-md`
                      : isConnected && matchesFilter
                        ? 'border-[var(--border-strong)] bg-[var(--bg-surface)]/95'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]/75 hover:border-[var(--border-strong)]'
                  } ${dimmed ? 'opacity-45 hover:opacity-85' : 'opacity-100'}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono-num text-[10px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                      <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} aria-hidden="true" />
                      {node.order} · {node.stage}
                    </span>
                    <Icon
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isSelected ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                      }`}
                      strokeWidth={1.75}
                    />
                  </div>

                  <h4 className="mt-2.5 text-sm font-semibold leading-snug text-[var(--text-primary)]">
                    {node.title}
                  </h4>

                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {node.summary}
                  </p>

                  <div className="mt-auto pt-3 flex items-center justify-between gap-2 border-t border-[var(--border-hairline)]">
                    <span className="font-mono text-[10px] text-[var(--text-muted)] truncate">
                      {node.protocol}
                    </span>
                    {isSelected && (
                      <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium ${meta.bgActiveClass}`}>
                        {t('Aktif', 'Active')}
                      </span>
                    )}
                  </div>
                </motion.button>

                {/* Directional connector arrows */}
                {idx < blueprint.nodes.length - 1 && (
                  <>
                    <div
                      aria-hidden="true"
                      className="hidden lg:flex pointer-events-none absolute -right-2.5 top-1/2 z-20 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5 text-[var(--text-muted)] shadow-xs"
                    >
                      <ArrowRight
                        className={`h-3 w-3 ${
                          isSelected || blueprint.nodes[idx + 1].id === selectedNode.id
                            ? 'text-[var(--accent)]'
                            : 'text-[var(--text-muted)]'
                        }`}
                        strokeWidth={2}
                      />
                    </div>
                    <div
                      aria-hidden="true"
                      className="flex lg:hidden justify-center py-1 text-[var(--text-muted)]"
                    >
                      <ArrowDown className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>

        {/* Active data-flow edge caption bar */}
        <div className="relative z-10 mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--border-hairline)] pt-3 text-[11px] text-[var(--text-muted)]">
          <LayoutGrid className="h-3.5 w-3.5 text-[var(--accent)] shrink-0" strokeWidth={1.75} />
          <span className="font-medium text-[var(--text-secondary)]">
            {t('Aliran data aktif:', 'Active data flow:')}
          </span>
          {activeEdgeLabels.map((edge) => {
            const fromNode = blueprint.nodes.find((n) => n.id === edge.from);
            const toNode = blueprint.nodes.find((n) => n.id === edge.to);
            return (
              <span
                key={`${edge.from}-${edge.to}`}
                className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-primary)]"
              >
                <span>{fromNode?.stage}</span>
                <ArrowRight className="h-2.5 w-2.5 text-[var(--accent)]" strokeWidth={2} />
                <span>{toNode?.stage}</span>
                <span className="text-[var(--text-muted)]">({edge.label})</span>
              </span>
            );
          })}
        </div>
      </div>

      {/* Selected Node Detail Inspector */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`${project.id}-${selectedNode.id}-${lang}`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
          className="grid grid-cols-1 gap-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/55 p-5 md:grid-cols-12"
        >
          <div className="md:col-span-7 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono-num text-[11px] font-semibold uppercase tracking-wide text-[var(--accent)]">
                {selectedNode.order} · {lang === 'en' ? LAYER_META[selectedNode.layer].enLabel : LAYER_META[selectedNode.layer].idLabel}
              </span>
              <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
              <span className="text-xs font-medium text-[var(--text-primary)]">
                {selectedNode.title}
              </span>
            </div>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              <strong className="font-medium text-[var(--text-primary)]">
                {t('Pertimbangan teknis:', 'Design trade-off:')}{' '}
              </strong>
              {selectedNode.tradeoff}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-[var(--text-muted)]">
              <span>
                {t('Kontrak:', 'Contract:')}{' '}
                <span className="font-mono text-[var(--text-primary)]">{selectedNode.protocol}</span>
              </span>
              <span>
                {t('Jaminan:', 'Guarantee:')}{' '}
                <span className="font-medium text-[var(--text-primary)]">{selectedNode.guarantee}</span>
              </span>
            </div>
          </div>

          <div className="md:col-span-5 md:border-l md:border-[var(--border-hairline)] md:pl-5 space-y-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {t('Teknologi di Node Ini', 'Technologies in This Node')}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {selectedNode.technologies.map((tech) => (
                  <span
                    key={tech}
                    className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-primary)]"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
            <div className="flex items-start gap-2 text-xs text-[var(--text-secondary)]">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" strokeWidth={1.75} />
              <span>{blueprint.notes[0]}</span>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
