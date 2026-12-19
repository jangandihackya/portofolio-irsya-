import type { PortfolioLang } from '../contexts/LanguageContext';

export type ProjectCategory = 'semua' | 'ai-video' | 'game-budaya' | 'keamanan' | 'saas-commerce';
export type TechFilter = 'semua' | 'React' | 'AI' | 'TypeScript';

export interface ProjectMetric {
  label: string;
  value: string;
}

export interface ProjectItem {
  id: string;
  index: string;
  title: string;
  category: Exclude<ProjectCategory, 'semua'>;
  categoryLabel: string;
  year: string;
  role: string;
  tagline: string;
  summary: string;
  challenge: string;
  solution: string;
  highlights: string[];
  techStack: string[];
  techTags: Exclude<TechFilter, 'semua'>[];
  metrics: ProjectMetric[];
  imageUrl: string;
  imageAlt: string;
  featured: boolean;
  demoType: 'clipforge' | 'nusakala' | 'amanqr' | 'kasirloka';
  liveUrl?: string;
}

export const DEVELOPER_PROFILE = {
  fullName: 'Irsya Wahyudi Rangkuti',
  shortName: 'Irsya Wahyudi',
  role: 'Web Developer',
  email: 'jangandihackya99@gmail.com',
  whatsappDisplay: '0821-7479-0978',
  whatsappUrl: 'https://wa.me/6282174790978',
  location: 'Indonesia',
  availability: 'Terbuka untuk kolaborasi proyek & freelance',
  heroImage: '/src/assets/images/hero_studio_desk_1797354224432.webp',
  heroImageAlt: 'Meja kerja web developer minimalis dengan laptop, monitor gelap, dan lampu meja kuningan',
  aboutImage: '/src/assets/images/about_engineering_craft_1797355037520.webp',
  aboutImageAlt: 'Sketsa tata letak wireframe di atas buku kotak-kotak dengan pena hitam dan trackpad aluminium',
  contactImage: '/src/assets/images/contact_studio_ambient_1797355037233.webp',
  contactImageAlt: 'Ruang kerja kreatif minimalis saat senja dengan lampu meja hangat dan dinding beton gelap',
  bio: 'Saya merancang dan membangun aplikasi web yang cepat, jelas, dan menyenangkan digunakan—mulai dari alat produktivitas berbasis AI, permainan interaktif bertema budaya, hingga utilitas keamanan tautan.',
  focusAreas: [
    'Arsitektur Frontend (React & TypeScript)',
    'Antarmuka Interaktif & Animasi 60fps',
    'Alur Produk Berbasis AI & Otomasi',
    'Dasbor Kasir (POS) & Aplikasi SaaS',
  ],
  languages: [
    { name: 'Bahasa Indonesia', level: 'Penutur asli' },
    { name: 'English', level: 'Dokumentasi teknis & komunikasi tertulis' },
  ],
  collaborationSummary:
    'Terbuka untuk pengerjaan proyek freelance, pembuatan prototipe produk, maupun kolaborasi tim jarak jauh. Respons utama di bawah 24 jam pada hari kerja.',
};

export function getDeveloperProfile(lang: PortfolioLang) {
  if (lang === 'en') {
    return {
      ...DEVELOPER_PROFILE,
      availability: 'Open for project collaborations & freelance work',
      heroImageAlt: 'Minimalist web developer desk with laptop, dark monitor, and brass desk lamp',
      aboutImageAlt: 'Wireframe layout sketches on grid paper with black pen and aluminum trackpad',
      contactImageAlt: 'Minimalist creative studio desk at dusk with warm lamp and dark concrete wall',
      bio: 'I design and build fast, clear, and engaging web applications—from AI-powered creator tools and interactive 3D cultural games to practical link security utilities.',
      focusAreas: [
        'Frontend Architecture (React & TypeScript)',
        'Interactive Interfaces & 60fps Motion',
        'AI-Assisted Product Workflows',
        'POS / Inventory & SaaS Dashboards',
      ],
      languages: [
        { name: 'Indonesian', level: 'Native' },
        { name: 'English', level: 'Technical documentation & written communication' },
      ],
      collaborationSummary:
        'Available for freelance builds, product prototyping, and remote team collaboration. Typical weekday reply time is under 24 hours.',
    };
  }
  return DEVELOPER_PROFILE;
}

export const FILTER_OPTIONS: { id: ProjectCategory; label: string }[] = [
  { id: 'semua', label: 'Semua' },
  { id: 'ai-video', label: 'AI & Video' },
  { id: 'game-budaya', label: 'Game & Budaya' },
  { id: 'keamanan', label: 'Keamanan Web' },
  { id: 'saas-commerce', label: 'Dashboard & SaaS' },
];

export function getFilterOptions(lang: PortfolioLang): { id: ProjectCategory; label: string }[] {
  if (lang === 'en') {
    return [
      { id: 'semua', label: 'All' },
      { id: 'ai-video', label: 'AI & Video' },
      { id: 'game-budaya', label: '3D Game & Culture' },
      { id: 'keamanan', label: 'Web Security' },
      { id: 'saas-commerce', label: 'Dashboard & SaaS' },
    ];
  }
  return FILTER_OPTIONS;
}

export const TECH_FILTER_OPTIONS: { id: TechFilter; label: string }[] = [
  { id: 'semua', label: 'Semua Teknologi' },
  { id: 'React', label: 'React' },
  { id: 'AI', label: 'AI' },
  { id: 'TypeScript', label: 'TypeScript' },
];

export function getTechFilterOptions(lang: PortfolioLang): { id: TechFilter; label: string }[] {
  if (lang === 'en') {
    return [
      { id: 'semua', label: 'All Technologies' },
      { id: 'React', label: 'React' },
      { id: 'AI', label: 'AI' },
      { id: 'TypeScript', label: 'TypeScript' },
    ];
  }
  return TECH_FILTER_OPTIONS;
}

export const PROJECTS: ProjectItem[] = [
  {
    id: 'clipforge-ai',
    index: '01',
    title: 'ClipForge AI',
    category: 'ai-video',
    categoryLabel: 'AI & Video',
    year: '2025',
    role: 'Full-Stack Web Developer',
    tagline: 'Mengubah video berdurasi panjang menjadi klip siap unggah lengkap dengan gaya editing pilihan.',
    summary:
      'Alat bantu berbasis web untuk para clipper dan kreator konten dalam memotong bagian terbaik dari podcast, wawancara, atau siaran panjang menjadi klip vertikal maupun persegi secara konsisten.',
    challenge:
      'Clipper sering menghabiskan waktu berjam-jam hanya untuk menandai momen menarik, memotong ulang rasio layar, dan menyeragamkan gaya subtitle secara manual untuk setiap platform.',
    solution:
      'ClipForge AI menyatukan alur seleksi momen, pratinjau rasio otomatis (9:16, 1:1, 16:9), dan preset gaya editing (Podcast Dinamis, Highlight Cepat, Sinematik) dalam satu antarmuka timeline yang ringan.',
    highlights: [
      'Pemilihan otomatis segmen potensial berdasarkan ritme percakapan dan pergantian topik.',
      'Preset gaya editing siap pakai untuk menjaga konsistensi warna, pacing, dan tipografi caption.',
      'Pratinjau instan lintas rasio agar kreator tidak perlu merender ulang berkali-kali.',
    ],
    techStack: ['React', 'TypeScript', 'Tailwind CSS', 'Node.js', 'FFmpeg Web Workflow'],
    techTags: ['React', 'AI', 'TypeScript'],
    metrics: [
      { label: 'Preset Gaya', value: '3 Mode' },
      { label: 'Rasio Keluaran', value: '9:16 · 1:1 · 16:9' },
      { label: 'Fokus Pengguna', value: 'Clipper & Kreator' },
    ],
    imageUrl: '/src/assets/images/project_clipforge_ai_1797354196952.webp',
    imageAlt: 'Studio penyuntingan video minimalis dengan kontroler dial presisi dan monitor gelap',
    featured: true,
    demoType: 'clipforge',
  },
  {
    id: 'nusakala',
    index: '02',
    title: 'Nusakala',
    category: 'game-budaya',
    categoryLabel: 'Game 3D & Budaya',
    year: '2025',
    role: 'Full-Stack & 3D Game Developer',
    tagline:
      'Game web petualangan aksi dan teka-teki 3D bergaya Nusantara yang berjalan langsung di browser.',
    summary:
      'Pemain berperan sebagai pengelana yang menjelajahi 9 wilayah kepulauan candi kuno untuk memecahkan teka-teki lingkungan, menghadapi penjaga batu mistis, menempa hingga 4 tingkat pusaka Keris kuno, dan membangkitkan cahaya Mahkota Surya sebelum melawan panglima mekanik Patih Kala.',
    challenge:
      'Menghadirkan dunia 3D Nusantara dengan pertarungan real-time, cuaca dinamis, audio gamelan adaptif, dan ekosistem akun/peringkat yang aman langsung di dalam peramban tanpa instalasi berat.',
    solution:
      'Membangun engine eksplorasi dan pertarungan Three.js (kombo 3 tahap, Fokus Kilat bullet-time, reaksi elemental Setrum saat badai, glider/geyser, Bos 2 fase & Boss Rush), sintesis musik Pelog/Slendro prosedural lewat Web Audio API, validasi backend Express otoritatif, cloud save Firebase/Firestore, serta 70 pengujian otomatis Vitest.',
    highlights: [
      'Dunia kepulauan 3D dengan 9 wilayah terhubung (Alun-Alun Tengah, Taman Beban, Pelataran Cermin Surya, Tebing Gema, Kawah Krakatau, Benteng Utara & Puncak Agung, Kampung Nelayan, Goa Kalpataru, dan Tanjung Mercusuar).',
      'Pertarungan taktis: kombo Lentera/Keris Pusaka & Busur Surya, Fokus Kilat (bullet-time), Sergap belakang, Perisai Bayu, petir berantai saat hujan/badai, bos Patih Kala 2 fase & Boss Rush 3 gelombang.',
      'Progresi & mini-game Nusantara: penempaan 4 tingkat Keris Pusaka, memancing 8 spesies ikan (termasuk Raja Laut Sulawesi & Naga Emas Majapahit), Jamu Mbok Sari, Kunang-Kunang Suci, dan ritme Gamelan Pelog.',
      'Atmosfer waktu (Siang/Senja/Malam) & 5 kondisi cuaca, audio gamelan adaptif & spasial 3D prosedural (Web Audio API), Login Google/Tamu, cloud save, papan peringkat, toko kostum, 20 medali, Codex, dan Panel Admin.',
    ],
    techStack: [
      'React 19',
      'TypeScript',
      'Three.js',
      'Vite & PWA',
      'Tailwind CSS',
      'Motion',
      'Web Audio API',
      'Node.js & Express',
      'Firebase Auth & Firestore',
      'Vitest (70 Tests)',
    ],
    techTags: ['React', 'TypeScript'],
    metrics: [
      { label: 'Dunia 3D', value: '9 Wilayah' },
      { label: 'Pengujian Otomatis', value: '70 Vitest' },
      { label: 'Mini-Game & Boss', value: '3 · Boss Rush' },
    ],
    imageUrl: '/src/assets/images/project_nusakala_game_1797354194442.webp',
    imageAlt: 'Ilustrasi artistik gerbang batu dan pendopo Jawa bernuansa emas tua dan batu biru',
    featured: false,
    demoType: 'nusakala',
  },
  {
    id: 'aman-qr',
    index: '03',
    title: 'Aman QR',
    category: 'keamanan',
    categoryLabel: 'Keamanan Web',
    year: '2026',
    role: 'Web Developer & UI Architect',
    tagline: 'Pemeriksa keamanan tautan dan kode QR dengan fitur peninjauan konteks anti-hoaks.',
    summary:
      'Aman QR membantu pengguna memverifikasi tujuan asli sebuah tautan maupun QR code sebelum dibuka, lengkap dengan indikator risiko yang jelas dan daftar periksa anti-hoaks.',
    challenge:
      'Penipuan tautan palsu, QR phishing, dan pesan berantai menyesatkan makin sulit dikenali oleh pengguna awam ketika diakses terburu-buru lewat ponsel.',
    solution:
      'Membangun pemeriksa tautan cepat yang mengurai protokol HTTPS, mendeteksi pola domain tiruan atau pemendek tautan berlapis, serta menampilkan panduan verifikasi fakta yang mudah dipahami.',
    highlights: [
      'Pengecekan struktur URL dan deteksi pola subdomain atau karakter menyerupai merek resmi.',
      'Mendukung alur peninjauan dari teks tautan maupun hasil pemindaian kode QR.',
      'Panel anti-hoaks berisi checklist verifikasi sumber resmi sebelum pengguna membagikan informasi.',
    ],
    techStack: ['React', 'TypeScript', 'URL Parser Engine', 'Tailwind CSS'],
    techTags: ['React', 'TypeScript'],
    metrics: [
      { label: 'Input Didukung', value: 'URL & QR' },
      { label: 'Lapisan Cek', value: 'Protokol · Pola · Hoaks' },
      { label: 'Status Risiko', value: '3 Tingkat Jelas' },
    ],
    imageUrl: '/src/assets/images/project_aman_qr_1797354195980.webp',
    imageAlt: 'Ponsel hitam matte di atas batu travertine dengan pola kisi geometris sebagai simbol verifikasi digital',
    featured: false,
    demoType: 'amanqr',
  },
  {
    id: 'kasirloka',
    index: '04',
    title: 'KasirLoka',
    category: 'saas-commerce',
    categoryLabel: 'Dashboard & SaaS',
    year: '2026',
    role: 'Full-Stack Web Developer & UI Architect',
    tagline: 'Dasbor kasir multi-cabang dan kendali stok real-time untuk bisnis ritel serta F&B.',
    summary:
      'KasirLoka menyatukan pencatatan transaksi kasir (POS), pemantauan batas stok menipis per cabang, dan ringkasan margin harian dalam satu dasbor web ringan yang tetap cepat dipakai di layar tablet maupun desktop.',
    challenge:
      'Pemilik usaha ritel dan kedai kopi lokal kerap kewalahan mencocokkan laporan penjualan harian antar cabang karena data kasir dan stok bahan baku tersebar di lembar spreadsheet terpisah.',
    solution:
      'Merancang antarmuka dasbor dengan pembaruan stok otomatis setiap transaksi, peringatan ambang stok minimum, penyaringan kategori instan, serta ringkasan arus kas 7 dan 30 hari yang mudah dipindai.',
    highlights: [
      'Pemantauan stok real-time dengan penanda menipis dan tombol isi ulang cepat per SKU.',
      'Ringkasan omzet, jumlah pesanan, dan margin bersih yang tersinkronisasi per rentang waktu.',
      'Tata letak responsif yang nyaman dioperasikan kasir lewat tablet toko maupun manajer di laptop.',
    ],
    techStack: ['React', 'TypeScript', 'Tailwind CSS', 'Node.js', 'REST API'],
    techTags: ['React', 'TypeScript'],
    metrics: [
      { label: 'Sinkronisasi Stok', value: 'Real-Time' },
      { label: 'Tampilan', value: 'Desktop & Tablet POS' },
      { label: 'Fokus Industri', value: 'Ritel & F&B Lokal' },
    ],
    imageUrl: '/src/assets/images/project_kasirloka_dashboard_1797604286957.webp',
    imageAlt: 'Laptop gelap di meja batu terang menampilkan dasbor analitik penjualan dan inventaris ritel',
    featured: false,
    demoType: 'kasirloka',
  },
];

const PROJECTS_EN: ProjectItem[] = [
  {
    id: 'clipforge-ai',
    index: '01',
    title: 'ClipForge AI',
    category: 'ai-video',
    categoryLabel: 'AI & Video',
    year: '2025',
    role: 'Full-Stack Web Developer',
    tagline: 'Turns long-form video into ready-to-publish clips with selectable editing styles.',
    summary:
      'A browser-based workflow helping clippers and content creators extract standout moments from podcasts, interviews, and livestreams into consistent vertical or square clips.',
    challenge:
      'Clippers routinely spend hours scrubbing long timelines just to mark strong hooks, re-frame aspect ratios, and standardize caption styles manually across social platforms.',
    solution:
      'ClipForge AI unifies moment selection, instant aspect-ratio previews (9:16, 1:1, 16:9), and editing style presets (Dynamic Podcast, Fast Highlight, Cinematic) inside a lightweight timeline workspace.',
    highlights: [
      'Automatic segment surfacing guided by conversational pacing and topic shifts.',
      'Ready-to-use editing presets preserving color contrast, pacing, and caption typography.',
      'Instant multi-aspect preview so creators verify framing before exporting.',
    ],
    techStack: ['React', 'TypeScript', 'Tailwind CSS', 'Node.js', 'FFmpeg Web Workflow'],
    techTags: ['React', 'AI', 'TypeScript'],
    metrics: [
      { label: 'Style Presets', value: '3 Modes' },
      { label: 'Aspect Ratios', value: '9:16 · 1:1 · 16:9' },
      { label: 'Target Users', value: 'Clippers & Creators' },
    ],
    imageUrl: '/src/assets/images/project_clipforge_ai_1797354196952.webp',
    imageAlt: 'Minimalist video editing desk with precision rotary controller and dark monitor',
    featured: true,
    demoType: 'clipforge',
  },
  {
    id: 'nusakala',
    index: '02',
    title: 'Nusakala',
    category: 'game-budaya',
    categoryLabel: '3D Game & Culture',
    year: '2025',
    role: 'Full-Stack & 3D Game Developer',
    tagline: 'Nusantara-inspired 3D action-puzzle adventure game running directly in the browser.',
    summary:
      'Players traverse 9 interconnected ancient temple island regions to solve environmental puzzles, battle stone guardians, forge a 4-tier heirloom Keris blade, and rekindle the Surya Crown before confronting mechanical warlord Patih Kala.',
    challenge:
      'Delivering a seamless 3D Nusantara world with real-time combat, dynamic weather, adaptive gamelan audio, and secure player accounts/leaderboards right inside a browser without heavy downloads.',
    solution:
      'Built a Three.js exploration and combat engine (3-hit combos, bullet-time Fokus Kilat, chain-lightning storm reactions, glider/geyser traversal, 2-phase boss & Boss Rush), procedural Pelog/Slendro Web Audio music synthesis, authoritative Express validation API, Firebase/Firestore cloud saves, and 70 Vitest tests.',
    highlights: [
      '3D island archipelago spanning 9 interconnected regions (Central Plaza, Weight Garden, Sun Mirror Court, Echo Cliffs, Krakatau Crater, Northern Fortress & High Peak, Fishing Village, Kalpataru Cave, and Lighthouse Cape).',
      'Tactical combat: Lantern/Heirloom Keris & Sun Bow combos, bullet-time Focus, backstab, Wind Shield, storm chain lightning, 2-phase Patih Kala boss & 3-wave Boss Rush.',
      'Nusantara progression & mini-games: 4-tier Keris forging, 8 catchable fish species, Mbok Sari herbal Jamu, Sacred Fireflies, and Pelog Gamelan rhythm bell challenges.',
      'Day/dusk/night atmosphere & 5 dynamic weather states, adaptive procedural Web Audio gamelan & 3D spatial sound, Google/Guest sign-in, cloud saves, leaderboard, cosmetic shop, 20 achievements, Codex, and Admin Panel.',
    ],
    techStack: [
      'React 19',
      'TypeScript',
      'Three.js',
      'Vite & PWA',
      'Tailwind CSS',
      'Motion',
      'Web Audio API',
      'Node.js & Express',
      'Firebase Auth & Firestore',
      'Vitest (70 Tests)',
    ],
    techTags: ['React', 'TypeScript'],
    metrics: [
      { label: '3D World', value: '9 Regions' },
      { label: 'Automated Suite', value: '70 Vitest' },
      { label: 'Mini-Games & Boss', value: '3 · Boss Rush' },
    ],
    imageUrl: '/src/assets/images/project_nusakala_game_1797354194442.webp',
    imageAlt: 'Artistic stone gate and Javanese pendopo pavilion illustration in aged gold and slate blue',
    featured: false,
    demoType: 'nusakala',
  },
  {
    id: 'aman-qr',
    index: '03',
    title: 'Aman QR',
    category: 'keamanan',
    categoryLabel: 'Web Security',
    year: '2026',
    role: 'Web Developer & UI Architect',
    tagline: 'Link and QR code safety inspector paired with an anti-hoax verification checklist.',
    summary:
      'Aman QR helps everyday users inspect the true destination behind a URL or scanned QR code before opening it, pairing clear risk indicators with practical anti-hoax verification steps.',
    challenge:
      'Lookalike phishing domains, QR scams, and urgent forwarded messages are increasingly difficult for mobile users to spot when browsing in a hurry.',
    solution:
      'Built a deterministic link inspector that parses HTTPS protocol integrity, flags layered link shorteners or suspicious domain patterns, and surfaces plain-language verification checklists.',
    highlights: [
      'URL structure inspection detecting deceptive subdomains and suspicious top-level domains.',
      'Supports direct pasted links as well as decoded QR scan strings.',
      'Anti-hoax checklist guiding users to cross-check official channels before sharing.',
    ],
    techStack: ['React', 'TypeScript', 'URL Parser Engine', 'Tailwind CSS'],
    techTags: ['React', 'TypeScript'],
    metrics: [
      { label: 'Supported Input', value: 'URL & QR' },
      { label: 'Check Layers', value: 'Protocol · Domain · Hoax' },
      { label: 'Risk Levels', value: '3 Clear Tiers' },
    ],
    imageUrl: '/src/assets/images/project_aman_qr_1797354195980.webp',
    imageAlt: 'Matte black smartphone resting on travertine stone with geometric verification grid',
    featured: false,
    demoType: 'amanqr',
  },
  {
    id: 'kasirloka',
    index: '04',
    title: 'KasirLoka',
    category: 'saas-commerce',
    categoryLabel: 'Dashboard & SaaS',
    year: '2026',
    role: 'Full-Stack Web Developer & UI Architect',
    tagline: 'Multi-branch POS analytics and real-time inventory dashboard for retail and F&B teams.',
    summary:
      'KasirLoka unifies point-of-sale transactions, per-branch low-stock tracking, and daily net margin reporting inside a single responsive web workspace built for both storefront tablets and manager laptops.',
    challenge:
      'Independent retail shops and multi-branch coffee bars often lose hours reconciling daily POS sheets against separate spreadsheet inventory logs.',
    solution:
      'Engineered an operational dashboard with automatic stock deduction on checkout, low-threshold restock alerts, instant SKU category filtering, and scannable 7-day and 30-day revenue summaries.',
    highlights: [
      'Real-time inventory bars with low-stock warning thresholds and one-click SKU restock.',
      'Revenue, order count, and net margin totals updating dynamically across timeframes.',
      'Responsive control layout usable on storefront tablets and back-office desktops.',
    ],
    techStack: ['React', 'TypeScript', 'Tailwind CSS', 'Node.js', 'REST API'],
    techTags: ['React', 'TypeScript'],
    metrics: [
      { label: 'Inventory Sync', value: 'Real-Time' },
      { label: 'Form Factor', value: 'Desktop & Tablet POS' },
      { label: 'Target Sector', value: 'Retail & F&B' },
    ],
    imageUrl: '/src/assets/images/project_kasirloka_dashboard_1797604286957.webp',
    imageAlt: 'Minimal dark aluminum laptop on travertine desk displaying a clean retail revenue and inventory dashboard',
    featured: false,
    demoType: 'kasirloka',
  },
];

export function getProjects(lang: PortfolioLang): ProjectItem[] {
  return lang === 'en' ? PROJECTS_EN : PROJECTS;
}

export const PROCESS_STEPS = [
  {
    step: '01',
    title: 'Pemetaan Masalah',
    description:
      'Memahami alur kerja pengguna nyata, tujuan utama produk, dan batasan teknis sebelum menentukan arsitektur layar.',
    deliverables: 'Daftar kebutuhan fitur · Alur pengguna inti · Prioritas MVP',
  },
  {
    step: '02',
    title: 'Struktur & Antarmuka',
    description:
      'Merancang tata letak yang lapang, hierarki tipografi yang tegas, dan komponen yang konsisten di layar desktop maupun ponsel.',
    deliverables: 'Sketsa wireframe · Sistem tipografi & warna · Komponen interaktif',
  },
  {
    step: '03',
    title: 'Pengembangan Modular',
    description:
      'Membangun logika frontend dan integrasi API dengan TypeScript yang rapi, mudah dirawat, dan responsif terhadap setiap interaksi.',
    deliverables: 'Kode TypeScript bersih · Integrasi API · Animasi 60fps',
  },
  {
    step: '04',
    title: 'Pengujian & Penyempurnaan',
    description:
      'Memeriksa performa animasi, kontras warna, aksesibilitas keyboard, serta kondisi kosong maupun error sebelum dirilis.',
    deliverables: 'Audit responsif · Verifikasi kontras · Optimasi waktu muat',
  },
];

const PROCESS_STEPS_EN = [
  {
    step: '01',
    title: 'Problem Mapping',
    description:
      'Clarifying real user workflows, core product goals, and technical constraints before committing to screen architecture.',
    deliverables: 'Feature scope · Core user flows · MVP priorities',
  },
  {
    step: '02',
    title: 'Structure & Interface',
    description:
      'Designing generous layouts, deliberate typographic hierarchy, and consistent components across desktop and mobile viewports.',
    deliverables: 'Wireframe sketches · Type & color tokens · Interactive UI',
  },
  {
    step: '03',
    title: 'Modular Engineering',
    description:
      'Implementing frontend logic and API integrations with clean, maintainable TypeScript and smooth 60fps motion feedback.',
    deliverables: 'Typed React components · API integration · 60fps transitions',
  },
  {
    step: '04',
    title: 'Testing & Polish',
    description:
      'Auditing runtime performance, color contrast, keyboard navigation, and empty/error states prior to release.',
    deliverables: 'Responsive QA · Contrast audit · Load optimization',
  },
];

export function getProcessSteps(lang: PortfolioLang) {
  return lang === 'en' ? PROCESS_STEPS_EN : PROCESS_STEPS;
}

export const SKILL_GROUPS = [
  {
    id: 'frontend',
    group: 'Frontend & Antarmuka',
    items: ['React', 'TypeScript', 'JavaScript (ES2022)', 'Tailwind CSS', 'HTML5 Semantik', 'CSS Modern'],
    appliedIn: 'ClipForge AI · Nusakala · Aman QR · KasirLoka',
    note: 'Digunakan untuk membangun antarmuka modular yang konsisten, tajam di berbagai ukuran layar, dan mudah dikembangkan.',
  },
  {
    id: 'motion',
    group: 'Interaksi & Animasi',
    items: ['Motion (Framer Motion)', 'Transisi Micro-Interaction', 'Layout Responsive', 'Aksesibilitas Keyboard'],
    appliedIn: 'ClipForge AI · Nusakala · KasirLoka',
    note: 'Menghadirkan perpindahan halaman, tab geser, dan umpan balik interaksi yang cepat tanpa mengorbankan performa.',
  },
  {
    id: 'backend',
    group: 'Backend & Integrasi',
    items: ['Node.js', 'Express', 'REST API', 'Validasi Input & Parsing URL', 'State Management'],
    appliedIn: 'ClipForge AI · Aman QR · KasirLoka',
    note: 'Menangani validasi data sisi klien/server, penguraian pola tautan mencurigakan, dan alur pengelolaan state kompleks.',
  },
  {
    id: 'quality',
    group: 'Kualitas & Praktik Kerja',
    items: ['Git & Kolaborasi Tim', 'Optimasi Performa Web', 'Desain Sistem Komponen', 'Pengujian Alur Pengguna'],
    appliedIn: 'Seluruh Proyek',
    note: 'Memastikan struktur repositori rapi, transisi ringan, dan setiap tombol maupun formulir bekerja tanpa celah.',
  },
];

const SKILL_GROUPS_EN = [
  {
    id: 'frontend',
    group: 'Frontend & UI Systems',
    items: ['React', 'TypeScript', 'JavaScript (ES2022)', 'Tailwind CSS', 'Semantic HTML5', 'Modern CSS'],
    appliedIn: 'ClipForge AI · Nusakala · Aman QR · KasirLoka',
    note: 'Used to craft modular interfaces that stay crisp across screen sizes and remain effortless to maintain.',
  },
  {
    id: 'motion',
    group: 'Interaction & Motion',
    items: ['Motion (Framer Motion)', 'Micro-Interactions', 'Responsive Layouts', 'Keyboard Accessibility'],
    appliedIn: 'ClipForge AI · Nusakala · KasirLoka',
    note: 'Delivers fluid page transitions, sliding tab indicators, and immediate interaction feedback without frame drops.',
  },
  {
    id: 'backend',
    group: 'Backend & Integration',
    items: ['Node.js', 'Express', 'REST APIs', 'Input Validation & URL Parsing', 'State Management'],
    appliedIn: 'ClipForge AI · Nusakala · Aman QR · KasirLoka',
    note: 'Handles client/server validation, suspicious URL parsing heuristics, Firebase rules, and complex state workflows.',
  },
  {
    id: 'quality',
    group: 'Quality & Engineering',
    items: ['Git & Team Workflow', 'Web Performance Tuning', 'Component Architecture', 'Automated Testing (Vitest)'],
    appliedIn: 'All Projects',
    note: 'Keeps repository structure clean, animations lightweight, and every interactive form or control dependable.',
  },
];

export function getSkillGroups(lang: PortfolioLang) {
  return lang === 'en' ? SKILL_GROUPS_EN : SKILL_GROUPS;
}

export const MARQUEE_ITEMS = [
  'Pengembangan Web Modern',
  'ClipForge AI',
  'Antarmuka Interaktif',
  'Nusakala',
  'Arsitektur Frontend',
  'Aman QR',
  'KasirLoka SaaS',
  'Optimasi Performa',
  'Keamanan Tautan & Anti-Hoaks',
];

const MARQUEE_ITEMS_EN = [
  'Modern Web Engineering',
  'ClipForge AI',
  'Interactive Interfaces',
  'Nusakala 3D',
  'Frontend Architecture',
  'Aman QR',
  'KasirLoka SaaS',
  'Performance Optimization',
  'Link Safety & Anti-Hoax',
];

export function getMarqueeItems(lang: PortfolioLang) {
  return lang === 'en' ? MARQUEE_ITEMS_EN : MARQUEE_ITEMS;
}
