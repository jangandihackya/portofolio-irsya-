import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Film,
  Globe,
  Loader2,
  PackageCheck,
  Plus,
  QrCode,
  RefreshCw,
  Scissors,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useLanguage, type PortfolioLang } from '../contexts/LanguageContext';
import { playClick, playTab } from '../utils/sound';

/* -------------------------------------------------------------------------- */
/* 1. CLIPFORGE AI                                                            */
/* -------------------------------------------------------------------------- */

type ClipStyle = 'podcast' | 'highlight' | 'sinematik';
type AspectKey = '9:16' | '1:1' | '16:9';

interface ClipStylePreset {
  id: ClipStyle;
  label: string;
  caption: string;
  pacing: string;
  colorTone: string;
  segments: { range: string; title: string; duration: string }[];
}

function getClipStyles(lang: PortfolioLang): ClipStylePreset[] {
  if (lang === 'en') {
    return [
      {
        id: 'podcast',
        label: 'Dynamic Podcast',
        caption: '“The hardest part is not writing code, it is keeping the flow clear.”',
        pacing: 'Automatic speaker cuts every 4–6 seconds paired with crisp subtitles.',
        colorTone: 'Warm neutral contrast focused on speaker clarity.',
        segments: [
          { range: '04:12 – 04:58', title: 'Main topic opening', duration: '46s' },
          { range: '18:05 – 19:02', title: 'Technical case study', duration: '57s' },
          { range: '31:40 – 32:18', title: 'Closing recap', duration: '38s' },
        ],
      },
      {
        id: 'highlight',
        label: 'Fast Highlight',
        caption: '“3 steps to turn a 1-hour stream into sharp clips in minutes.”',
        pacing: 'Tight 1–2 second pacing with silence gaps automatically trimmed.',
        colorTone: 'Punchy contrast tuned for vertical feed retention.',
        segments: [
          { range: '00:45 – 01:12', title: 'Rapid opening hook', duration: '27s' },
          { range: '12:30 – 13:00', title: 'Key point & demo', duration: '30s' },
          { range: '27:15 – 27:49', title: 'Concise takeaway', duration: '34s' },
        ],
      },
      {
        id: 'sinematik',
        label: 'Cinematic',
        caption: '“Small rhythm edits change how a story lands with viewers.”',
        pacing: 'Smooth editorial cuts timed to audio peaks and natural pauses.',
        colorTone: 'Measured film tone with balanced visual breathing room.',
        segments: [
          { range: '07:20 – 08:25', title: 'Scene introduction', duration: '65s' },
          { range: '22:10 – 23:04', title: 'Narrative peak moment', duration: '54s' },
          { range: '41:00 – 41:52', title: 'Reflective closer', duration: '52s' },
        ],
      },
    ];
  }

  return [
    {
      id: 'podcast',
      label: 'Podcast Dinamis',
      caption: '“Bagian tersulit bukan memulai kode, tapi menjaga alur tetap jelas.”',
      pacing: 'Pergantian kamera otomatis setiap 4–6 detik dengan subtitle tegas.',
      colorTone: 'Kontras netral hangat, fokus ke ekspresi pembicara.',
      segments: [
        { range: '04:12 – 04:58', title: 'Pembuka topik utama', duration: '46 dtk' },
        { range: '18:05 – 19:02', title: 'Studi kasus teknis', duration: '57 dtk' },
        { range: '31:40 – 32:18', title: 'Rangkuman penutup', duration: '38 dtk' },
      ],
    },
    {
      id: 'highlight',
      label: 'Highlight Cepat',
      caption: '“3 langkah memotong video 1 jam jadi klip tajam dalam hitungan menit.”',
      pacing: 'Transisi rapat 1–2 detik, jeda hening dipangkas otomatis.',
      colorTone: 'Tajam dan bersih untuk retensi tinggi di feed vertikal.',
      segments: [
        { range: '00:45 – 01:12', title: 'Hook pembuka cepat', duration: '27 dtk' },
        { range: '12:30 – 13:00', title: 'Poin inti & demo', duration: '30 dtk' },
        { range: '27:15 – 27:49', title: 'Kesimpulan ringkas', duration: '34 dtk' },
      ],
    },
    {
      id: 'sinematik',
      label: 'Sinematik',
      caption: '“Detail kecil di ritme potongan mengubah cara cerita dirasakan.”',
      pacing: 'Potongan mengalir lembut mengikuti puncak audio dan jeda alami.',
      colorTone: 'Nuansa film tenang dengan rasio ruang bernapas lega.',
      segments: [
        { range: '07:20 – 08:25', title: 'Pengantar suasana', duration: '65 dtk' },
        { range: '22:10 – 23:04', title: 'Momen puncak narasi', duration: '54 dtk' },
        { range: '41:00 – 41:52', title: 'Penutup reflektif', duration: '52 dtk' },
      ],
    },
  ];
}

function ClipForgeDemo() {
  const { lang, t } = useLanguage();
  const [styleId, setStyleId] = useState<ClipStyle>('podcast');
  const [aspect, setAspect] = useState<AspectKey>('9:16');
  const [activeSeg, setActiveSeg] = useState(0);

  const clipStyles = getClipStyles(lang);
  const currentStyle = clipStyles.find((s) => s.id === styleId) ?? clipStyles[0];
  const currentSegment = currentStyle.segments[activeSeg] ?? currentStyle.segments[0];

  const previewFrameClass =
    aspect === '9:16'
      ? 'w-44 aspect-[9/16]'
      : aspect === '1:1'
        ? 'w-56 aspect-square'
        : 'w-full max-w-sm aspect-video';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-1">
          {clipStyles.map((style) => {
            const isActive = styleId === style.id;
            return (
              <button
                key={style.id}
                type="button"
                onClick={() => {
                  playTab();
                  setStyleId(style.id);
                  setActiveSeg(0);
                }}
                className={`relative rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="clipforgeStylePill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-md bg-[var(--bg-surface)] shadow-xs border border-[var(--border-hairline)]"
                  />
                )}
                <span className="relative z-10">{style.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-1">
          {(['9:16', '1:1', '16:9'] as AspectKey[]).map((ratio) => {
            const isActive = aspect === ratio;
            return (
              <button
                key={ratio}
                type="button"
                onClick={() => {
                  playTab();
                  setAspect(ratio);
                }}
                className={`relative font-mono-num rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  isActive ? 'text-white' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="clipforgeRatioPill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-md bg-[var(--accent)]"
                  />
                )}
                <span className="relative z-10">{ratio}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-12 items-center">
        <div className="md:col-span-6 flex items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-6 min-h-[260px]">
          <motion.div
            layout
            transition={{ type: 'spring', stiffness: 300, damping: 28 }}
            className={`${previewFrameClass} relative flex flex-col justify-between overflow-hidden rounded-xl border border-white/15 bg-zinc-900 p-4 text-white shadow-lg`}
          >
            <motion.div
              key={`${styleId}-${activeSeg}`}
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: styleId === 'highlight' ? 2.4 : 4.2, ease: 'linear' }}
              className="pointer-events-none absolute top-0 left-0 right-0 h-[2px] origin-left bg-[var(--accent)]"
            />

            <div className="flex items-center justify-between text-xs tabular-nums text-zinc-300">
              <span>{currentSegment.range}</span>
              <span>{aspect}</span>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={`${styleId}-${activeSeg}-center`}
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.04 }}
                transition={{ duration: 0.2 }}
                className="my-auto flex flex-col items-center text-center gap-2"
              >
                <Film className="h-6 w-6 text-zinc-400" strokeWidth={1.5} />
                <span className="text-xs text-zinc-300">{currentSegment.title}</span>
              </motion.div>
            </AnimatePresence>

            <AnimatePresence mode="wait">
              <motion.p
                key={`${styleId}-${lang}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22 }}
                className="rounded-md bg-black/70 px-2.5 py-1.5 text-center text-xs font-medium leading-snug text-white"
              >
                {currentStyle.caption}
              </motion.p>
            </AnimatePresence>
          </motion.div>
        </div>

        <div className="md:col-span-6 space-y-4">
          <div>
            <h4 className="text-sm font-semibold text-[var(--text-primary)]">
              {t('Pilih Potongan Klip', 'Select Clip Segment')}
            </h4>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              {currentStyle.pacing} {currentStyle.colorTone}
            </p>
          </div>

          <div className="divide-y divide-[var(--border-hairline)] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] overflow-hidden">
            {currentStyle.segments.map((seg, idx) => {
              const selected = idx === activeSeg;
              return (
                <motion.button
                  key={seg.range}
                  type="button"
                  whileHover={{ x: 2 }}
                  onClick={() => {
                    playTab();
                    setActiveSeg(idx);
                  }}
                  className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[var(--accent-soft)] text-[var(--text-primary)]'
                      : 'hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Scissors
                      className={`h-3.5 w-3.5 shrink-0 ${
                        selected ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                      }`}
                      strokeWidth={1.75}
                    />
                    <span className="text-xs font-medium truncate">{seg.title}</span>
                  </div>
                  <span className="tabular-nums text-xs text-[var(--text-muted)] shrink-0">
                    {seg.duration}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. NUSAKALA                                                                */
/* -------------------------------------------------------------------------- */

function getNusakalaRegions(lang: PortfolioLang) {
  if (lang === 'en') {
    return [
      { name: 'Alun-Alun Tengah', area: 'Archipelago Center', detail: 'Starting hub with fast-travel access connecting all ancient temple island paths.' },
      { name: 'Taman Beban', area: 'West', detail: 'Environmental push-block puzzle aligning ancient stone weights onto pressure plates.' },
      { name: 'Pelataran Cermin Surya', area: 'East', detail: 'Solar mirror reflection puzzle restoring energy to the Surya Crown.' },
      { name: 'Tebing Gema', area: 'South', detail: 'Timed Echo Crystal ignition challenge across vertical cliff platforms.' },
      { name: 'Kawah Krakatau', area: 'Northeast', detail: 'Volcanic caldera housing three Krakatau Light Prisms and upward wind geysers.' },
      { name: 'Benteng Utara & Puncak Agung', area: 'North', detail: '2-phase boss arena against mechanical warlord Patih Kala & 3-wave Boss Rush trial.' },
      { name: 'Kampung Nelayan', area: 'Outer Island', detail: 'Mbok Sari herbal Jamu shop and pier fishing mini-game featuring 8 fish species.' },
      { name: 'Goa Kalpataru', area: 'Outer Island', detail: 'Sacred Firefly chase challenge alongside Pendekar Banyu.' },
      { name: 'Tanjung Mercusuar', area: 'Outer Island', detail: 'Pelog Gamelan bell memory-rhythm challenge with Empu Laras.' },
    ];
  }
  return [
    { name: 'Alun-Alun Tengah', area: 'Pusat Kepulauan', detail: 'Titik awal eksplorasi, akses cepat (fast travel), dan jalur menuju seluruh penjuru kepulauan candi.' },
    { name: 'Taman Beban', area: 'Barat', detail: 'Teka-teki lingkungan dorong batu ke pelat tekan untuk membuka gerbang batu kuno.' },
    { name: 'Pelataran Cermin Surya', area: 'Timur', detail: 'Teka-teki pemantulan sinar cermin surya untuk membangkitkan energi Mahkota Surya.' },
    { name: 'Tebing Gema', area: 'Selatan', detail: 'Tantangan penyalaan Kristal Gema berjangka waktu dengan navigasi ketinggian.' },
    { name: 'Kawah Krakatau', area: 'Timur Laut', detail: 'Kaldera vulkanik dengan tiga Prisma Cahaya Krakatau serta arus semburan angin (geyser).' },
    { name: 'Benteng Utara & Puncak Agung', area: 'Utara', detail: 'Arena pertarungan 2 fase melawan panglima mekanik Patih Kala & Ujian Boss Rush 3 gelombang.' },
    { name: 'Kampung Nelayan', area: 'Pulau Terluar', detail: 'Interaksi Mbok Sari (Jamu Nusantara) dan dermaga memancing 8 spesies ikan Nusantara.' },
    { name: 'Goa Kalpataru', area: 'Pulau Terluar', detail: 'Tantangan mengejar Kunang-Kunang Suci bersama Pendekar Banyu.' },
    { name: 'Tanjung Mercusuar', area: 'Pulau Terluar', detail: 'Mini-game ritme memori Simfoni Lonceng Gamelan Pelog bersama Empu Laras.' },
  ];
}

function getNusakalaKeris(lang: PortfolioLang) {
  if (lang === 'en') {
    return [
      { tier: 'Tier 1', name: 'Keris Kalamisani', source: 'Initial forge at the Temple Brazier' },
      { tier: 'Tier 2', name: 'Pamor Surya', source: 'Echo Crystals & Temple Shards' },
      { tier: 'Tier 3', name: 'Naga Sapta', source: 'Advanced heirloom resonance upgrade' },
      { tier: 'Tier 4', name: 'Keris Agung Nusakala', source: 'Peak form to confront Patih Kala' },
    ];
  }
  return [
    { tier: 'Tingkat 1', name: 'Keris Kalamisani', source: 'Penempaan awal di Tungku Kuil' },
    { tier: 'Tingkat 2', name: 'Pamor Surya', source: 'Kristal Gema & Pecahan Kuil' },
    { tier: 'Tingkat 3', name: 'Naga Sapta', source: 'Peningkatan lanjut resonansi pusaka' },
    { tier: 'Tingkat 4', name: 'Keris Agung Nusakala', source: 'Bentuk puncak menghadapi Patih Kala' },
  ];
}

function getNusakalaWeathers(lang: PortfolioLang) {
  if (lang === 'en') {
    return [
      { id: 'cerah', label: 'Clear', effect: 'Full visibility for glider navigation and solar mirror reflection puzzles.' },
      { id: 'kelopak', label: 'Petals', effect: 'Floating blossom particles accompanied by serene gamelan ambience.' },
      { id: 'gerimis', label: 'Drizzle', effect: 'Humidity rises and gentle raindrop audio loops fade in.' },
      { id: 'hujan', label: 'Rain', effect: 'Triggers elemental Shock (chain lightning) reactions during combat.' },
      { id: 'badai', label: 'Storm', effect: 'Maximum Shock chaining paired with heightened Pelog/Slendro music intensity.' },
    ];
  }
  return [
    { id: 'cerah', label: 'Cerah', effect: 'Jarak pandang penuh untuk navigasi glider dan pemantulan cermin surya.' },
    { id: 'kelopak', label: 'Kelopak', effect: 'Partikel kelopak melayang dengan nuansa gamelan tenang.' },
    { id: 'gerimis', label: 'Gerimis', effect: 'Kelembapan mulai naik; audio ambient rintik air aktif.' },
    { id: 'hujan', label: 'Hujan', effect: 'Memicu reaksi elemental Setrum (petir berantai) saat menyerang musuh.' },
    { id: 'badai', label: 'Badai', effect: 'Reaksi Setrum maksimal dan intensitas musik Pelog/Slendro meningkat.' },
  ];
}

function NusakalaDemo() {
  const { lang, t } = useLanguage();
  const [regionIdx, setRegionIdx] = useState(0);
  const [kerisIdx, setKerisIdx] = useState(0);
  const [weatherId, setWeatherId] = useState('cerah');

  const regions = getNusakalaRegions(lang);
  const kerisTiers = getNusakalaKeris(lang);
  const weathers = getNusakalaWeathers(lang);

  const activeRegion = regions[regionIdx];
  const activeKeris = kerisTiers[kerisIdx];
  const activeWeather = weathers.find((w) => w.id === weatherId) ?? weathers[0];

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {t('Peta 9 Wilayah Terhubung', '9 Interconnected Regions Map')}
          </span>
          <span className="font-mono-num text-xs text-[var(--accent)]">
            {regionIdx + 1} / {regions.length}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {regions.map((region, idx) => {
            const isActive = idx === regionIdx;
            return (
              <button
                key={region.name}
                type="button"
                onClick={() => {
                  playTab();
                  setRegionIdx(idx);
                }}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {region.name}
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={`${activeRegion.name}-${lang}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="mt-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-display text-base font-medium text-[var(--text-primary)]">
                {activeRegion.name}
              </h4>
              <span className="text-[11px] font-medium text-[var(--accent)]">
                {activeRegion.area}
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              {activeRegion.detail}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {t('Penempaan Keris Pusaka', 'Heirloom Keris Forging')}
          </span>
          <div className="mt-3 grid grid-cols-4 gap-1.5">
            {kerisTiers.map((k, idx) => (
              <button
                key={k.name}
                type="button"
                onClick={() => {
                  playClick();
                  setKerisIdx(idx);
                }}
                className={`rounded-lg border py-1.5 font-mono-num text-xs font-medium transition-colors cursor-pointer ${
                  idx <= kerisIdx
                    ? 'border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
                }`}
              >
                T{idx + 1}
              </button>
            ))}
          </div>
          <p className="mt-3 text-sm font-semibold text-[var(--text-primary)]">
            {activeKeris.tier}: {activeKeris.name}
          </p>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{activeKeris.source}</p>
        </div>

        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {t('5 Kondisi Cuaca Dinamis', '5 Dynamic Weather States')}
          </span>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {weathers.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => {
                  playTab();
                  setWeatherId(w.id);
                }}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  w.id === weatherId
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {w.label}
              </button>
            ))}
          </div>
          <p className="mt-3 text-xs leading-relaxed text-[var(--text-secondary)]">
            <strong className="font-medium text-[var(--text-primary)]">{activeWeather.label}:</strong>{' '}
            {activeWeather.effect}
          </p>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. AMAN QR                                                                 */
/* -------------------------------------------------------------------------- */

interface ScanReport {
  url: string;
  level: 'aman' | 'waspada' | 'risiko';
  title: string;
  checks: { label: string; ok: boolean; note: string }[];
  antiHoaxTips: string[];
}

function getPresetUrls(lang: PortfolioLang) {
  if (lang === 'en') {
    return [
      { label: 'Official Site (.go.id)', value: 'https://kominfo.go.id/berita' },
      { label: 'Shortened Link', value: 'https://bit.ly/klaim-hadiah-cepat' },
      { label: 'Spoofed HTTP Domain', value: 'http://login-bank-verifikasi.xyz/update' },
    ];
  }
  return [
    { label: 'Situs Resmi (.go.id)', value: 'https://kominfo.go.id/berita' },
    { label: 'Tautan Dipendekkan', value: 'https://bit.ly/klaim-hadiah-cepat' },
    { label: 'Domain Tiruan HTTP', value: 'http://login-bank-verifikasi.xyz/update' },
  ];
}

function analyzeUrl(raw: string, lang: PortfolioLang): ScanReport {
  const input = raw.trim();
  const normalized = /^https?:\/\//i.test(input) ? input : `https://${input}`;
  let parsed: URL | null = null;
  try {
    parsed = new URL(normalized);
  } catch {
    parsed = null;
  }

  const lower = input.toLowerCase();
  const isHttps = /^https:\/\//i.test(input);
  const host = parsed ? parsed.hostname.toLowerCase() : lower;
  const isShortener = /(bit\.ly|tinyurl\.com|s\.id|cutt\.ly|t\.co|rb\.gy)/i.test(host);
  const hasSuspiciousTld = /\.(xyz|top|click|zip|mov|icu|buzz|info)$/i.test(host);
  const hasBaitKeyword =
    /(hadiah|klaim|bonus|login|verifikasi|pinjaman|gratis|darurat|transfer|prize|claim|verify|urgent)/i.test(
      lower,
    );
  const isOfficialTld = /\.(go\.id|ac\.id|or\.id|gov)$/i.test(host);

  let riskScore = 0;
  if (!parsed) riskScore += 3;
  if (!isHttps) riskScore += 2;
  if (isShortener) riskScore += 1;
  if (hasSuspiciousTld) riskScore += 2;
  if (hasBaitKeyword) riskScore += 2;
  if (isOfficialTld) riskScore = Math.max(0, riskScore - 1);

  const level: ScanReport['level'] =
    riskScore >= 3 ? 'risiko' : riskScore >= 1 ? 'waspada' : 'aman';

  if (lang === 'en') {
    const title =
      level === 'risiko'
        ? 'High Risk — Do Not Enter Personal Credentials'
        : level === 'waspada'
          ? 'Caution Advised — Verify True Destination'
          : 'URL Structure Appears Safe';

    return {
      url: input,
      level,
      title,
      checks: [
        {
          label: 'Encryption Protocol',
          ok: isHttps,
          note: isHttps
            ? 'Uses encrypted HTTPS connection.'
            : 'Missing HTTPS prefix; traffic is unencrypted.',
        },
        {
          label: 'Domain Clarity',
          ok: !isShortener && !hasSuspiciousTld && Boolean(parsed),
          note: !parsed
            ? 'URL format appears malformed or incomplete.'
            : isShortener
              ? 'Uses a link shortener hiding the final destination.'
              : hasSuspiciousTld
                ? 'Top-level domain is frequently associated with phishing lures.'
                : `Verified hostname: ${host}`,
        },
        {
          label: 'Bait Keyword Patterns',
          ok: !hasBaitKeyword,
          note: hasBaitKeyword
            ? 'Contains urgency or prize keywords common in phishing links.'
            : 'No suspicious bait keywords detected in the URL string.',
        },
      ],
      antiHoaxTips: [
        'Cross-check forwarded claims against official organization or verified news channels.',
        'Be skeptical of urgent messages pressuring you to click or forward links immediately.',
      ],
    };
  }

  const title =
    level === 'risiko'
      ? 'Berisiko Tinggi — Jangan Masukkan Data Pribadi'
      : level === 'waspada'
        ? 'Perlu Waspada — Periksa Tujuan Asli Tautan'
        : 'Struktur Tautan Terlihat Aman';

  return {
    url: input,
    level,
    title,
    checks: [
      {
        label: 'Protokol Enkripsi',
        ok: isHttps,
        note: isHttps
          ? 'Menggunakan koneksi terenkripsi (HTTPS).'
          : 'Tidak diawali HTTPS; data rentan disadap.',
      },
      {
        label: 'Kejelasan Domain',
        ok: !isShortener && !hasSuspiciousTld && Boolean(parsed),
        note: !parsed
          ? 'Format tautan tidak lengkap atau sulit dibaca.'
          : isShortener
            ? 'Tautan dipendekkan sehingga tujuan akhir tersembunyi.'
            : hasSuspiciousTld
              ? 'Ekstensi domain kerap dipakai pada kampanye phishing.'
              : `Domain terbaca jelas: ${host}`,
      },
      {
        label: 'Pola Kalimat Pancingan',
        ok: !hasBaitKeyword,
        note: hasBaitKeyword
          ? 'Memuat kata pemicu urgensi/hadiah yang sering muncul pada penipuan.'
          : 'Tidak ditemukan kata pancingan mencurigakan pada teks URL.',
      },
    ],
    antiHoaxTips: [
      'Bandingkan informasi dengan kanal resmi instansi atau media terverifikasi.',
      'Waspadai pesan berantai yang mendesak agar tautan segera dibuka atau disebarkan.',
    ],
  };
}

interface LiveInspectResult {
  reachable: boolean;
  httpStatus: number;
  finalUrl: string;
  finalHost: string;
  httpsEnforced: boolean;
  redirectCount: number;
  redirectChain: Array<{ url: string; status: number }>;
  crossedDomain: boolean;
  usedShortener: boolean;
  pageTitle: string;
  contentType: string;
  error?: string;
}

function AmanQrDemo() {
  const { lang, t } = useLanguage();
  const presets = getPresetUrls(lang);
  const [urlInput, setUrlInput] = useState(presets[0].value);
  const [report, setReport] = useState<ScanReport>(() => analyzeUrl(presets[0].value, lang));
  const [scanning, setScanning] = useState(false);
  const [liveChecking, setLiveChecking] = useState(false);
  const [liveResult, setLiveResult] = useState<LiveInspectResult | null>(null);

  useEffect(() => {
    setReport(analyzeUrl(urlInput, lang));
  }, [lang, urlInput]);

  useEffect(() => {
    if (!scanning) return;
    const timer = window.setTimeout(() => {
      setScanning(false);
    }, 420);
    return () => window.clearTimeout(timer);
  }, [scanning]);

  const runLiveInspect = async (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    setLiveChecking(true);
    setLiveResult(null);
    try {
      const response = await fetch('/api/amanqr/inspect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: trimmed }),
      });
      const data = (await response.json()) as LiveInspectResult & { error?: string };
      if (!response.ok && data.error) {
        setLiveResult({
          reachable: false,
          httpStatus: response.status,
          finalUrl: trimmed,
          finalHost: '',
          httpsEnforced: false,
          redirectCount: 0,
          redirectChain: [],
          crossedDomain: false,
          usedShortener: false,
          pageTitle: '',
          contentType: '',
          error: data.error,
        });
        return;
      }
      setLiveResult(data);
    } catch {
      setLiveResult({
        reachable: false,
        httpStatus: 0,
        finalUrl: trimmed,
        finalHost: '',
        httpsEnforced: false,
        redirectCount: 0,
        redirectChain: [],
        crossedDomain: false,
        usedShortener: false,
        pageTitle: '',
        contentType: '',
        error: t(
          'Gagal menghubungi layanan pemeriksa tautan.',
          'Unable to reach the live URL verification service.',
        ),
      });
    } finally {
      setLiveChecking(false);
    }
  };

  const handleCheck = (value: string, withLive = true) => {
    setUrlInput(value);
    if (!value.trim()) return;
    playClick();
    setScanning(true);
    setReport(analyzeUrl(value, lang));
    if (withLive) {
      void runLiveInspect(value);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        {presets.map((preset) => (
          <motion.button
            key={preset.value}
            type="button"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => handleCheck(preset.value, true)}
            className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            {preset.label}
          </motion.button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleCheck(urlInput, true);
        }}
        className="flex flex-col gap-2.5 sm:flex-row"
      >
        <div className="relative flex-1">
          <QrCode
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            strokeWidth={1.75}
          />
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder={t('Tempel tautan atau hasil scan QR...', 'Paste link or decoded QR URL...')}
            aria-label={t('Tautan untuk diperiksa', 'URL to inspect')}
            className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-2.5 pl-9 pr-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
          />
        </div>
        <motion.button
          type="submit"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
          className="inline-flex items-center justify-center rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[var(--accent-hover)] cursor-pointer"
        >
          {t('Periksa & Lacak Tautan', 'Inspect & Trace Link')}
        </motion.button>
      </form>

      <div className="relative overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-5 space-y-4">
        <AnimatePresence>
          {scanning && (
            <motion.div
              aria-hidden="true"
              initial={{ x: '-100%', opacity: 0.9 }}
              animate={{ x: '200%', opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45, ease: 'easeInOut' }}
              className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-[var(--accent)]/20 to-transparent"
            />
          )}
        </AnimatePresence>

        <motion.div
          key={`${report.url}-${report.level}-${lang}`}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="flex items-start gap-3"
        >
          <motion.span
            initial={{ scale: 0.7 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 420, damping: 22 }}
          >
            {report.level === 'aman' ? (
              <ShieldCheck className="mt-0.5 h-5 w-5 text-emerald-500 shrink-0" strokeWidth={2} />
            ) : report.level === 'waspada' ? (
              <AlertTriangle className="mt-0.5 h-5 w-5 text-amber-500 shrink-0" strokeWidth={2} />
            ) : (
              <ShieldAlert className="mt-0.5 h-5 w-5 text-red-500 shrink-0" strokeWidth={2} />
            )}
          </motion.span>
          <div className="min-w-0">
            <h4 className="text-sm font-semibold text-[var(--text-primary)]">{report.title}</h4>
            <p className="mt-0.5 break-all font-mono-num text-xs text-[var(--text-muted)]">
              {report.url}
            </p>
          </div>
        </motion.div>

        <div className="divide-y divide-[var(--border-hairline)] border-t border-[var(--border-hairline)]">
          {report.checks.map((item, idx) => (
            <motion.div
              key={`${report.url}-${item.label}`}
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.2, delay: idx * 0.06 }}
              className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
            >
              <span className="text-xs font-medium text-[var(--text-primary)]">{item.label}</span>
              <span className="text-xs text-[var(--text-secondary)]">
                {item.ok ? t('Lolos · ', 'Pass · ') : t('Catatan · ', 'Note · ')}
                {item.note}
              </span>
            </motion.div>
          ))}
        </div>

        {/* Real Server-Side Redirect & Live Destination Trace */}
        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
              <Globe className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.75} />
              {t('Verifikasi Tujuan Asli (Server-Side)', 'Live Destination Verification')}
            </span>
            {!liveChecking && (
              <button
                type="button"
                onClick={() => void runLiveInspect(urlInput)}
                className="text-[11px] font-medium text-[var(--accent)] hover:underline cursor-pointer"
              >
                {liveResult ? t('Periksa ulang', 'Re-verify') : t('Lacak sekarang', 'Trace now')}
              </button>
            )}
          </div>

          {liveChecking ? (
            <p className="inline-flex items-center gap-2 text-xs text-[var(--text-muted)]">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent)]" />
              {t('Menelusuri pengalihan & status domain...', 'Tracing redirects & domain headers...')}
            </p>
          ) : liveResult ? (
            liveResult.error ? (
              <p className="text-xs text-red-500">{liveResult.error}</p>
            ) : (
              <div className="space-y-1.5 text-xs text-[var(--text-secondary)]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    {t('Status:', 'Status:')}{' '}
                    <strong className="font-mono-num text-[var(--text-primary)]">
                      {liveResult.reachable
                        ? `HTTP ${liveResult.httpStatus}`
                        : t('Tidak terjangkau / Domain tidak aktif', 'Unreachable / Inactive domain')}
                    </strong>
                  </span>
                  {liveResult.finalHost && (
                    <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
                      {liveResult.httpsEnforced ? 'HTTPS' : 'HTTP'} · {liveResult.finalHost}
                    </span>
                  )}
                </div>

                {liveResult.pageTitle && (
                  <p className="truncate text-[11.5px] text-[var(--text-primary)]">
                    {t('Judul halaman:', 'Page title:')} {liveResult.pageTitle}
                  </p>
                )}

                {liveResult.redirectChain.length > 0 && (
                  <div className="space-y-1 pt-1">
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {t(
                        `Jalur tujuan (${liveResult.redirectCount} pengalihan):`,
                        `Destination trace (${liveResult.redirectCount} redirects):`,
                      )}
                    </p>
                    {liveResult.redirectChain.map((hop, idx) => (
                      <div
                        key={`${hop.url}-${idx}`}
                        className="flex items-center justify-between gap-2 font-mono-num text-[11px]"
                      >
                        <span className="truncate text-[var(--text-secondary)]">
                          {idx + 1}. {hop.url}
                        </span>
                        <span className="shrink-0 text-[var(--text-muted)]">{hop.status}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          ) : (
            <p className="text-xs text-[var(--text-muted)]">
              {t(
                'Klik "Periksa & Lacak Tautan" atau pilih contoh tautan untuk mengecek tujuan asli dan rantai redirect langsung dari server.',
                'Click "Inspect & Trace Link" or choose a preset to verify the live destination and redirect chain.',
              )}
            </p>
          )}
        </div>

        <div className="border-t border-[var(--border-hairline)] pt-3">
          <p className="text-xs font-semibold text-[var(--text-primary)]">
            {t('Checklist Anti-Hoaks', 'Anti-Hoax Checklist')}
          </p>
          <ul className="mt-1.5 space-y-1 text-xs text-[var(--text-secondary)] leading-relaxed">
            {report.antiHoaxTips.map((tip) => (
              <li key={tip}>— {tip}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. KASIRLOKA DASHBOARD & POS                                               */
/* -------------------------------------------------------------------------- */

type KasirPeriod = '7d' | '30d';
type KasirSkuCategory = 'semua' | 'minuman' | 'makanan' | 'merch';

interface KasirSkuItem {
  id: string;
  name: string;
  category: Exclude<KasirSkuCategory, 'semua'>;
  price: number;
  stock: number;
  minStock: number;
  sold: number;
}

const INITIAL_KASIR_SKUS: KasirSkuItem[] = [
  { id: 'kopi-gula-aren', name: 'Kopi Susu Gula Aren', category: 'minuman', price: 24000, stock: 18, minStock: 10, sold: 64 },
  { id: 'matcha-oat', name: 'Matcha Oat Latte', category: 'minuman', price: 32000, stock: 7, minStock: 10, sold: 41 },
  { id: 'croissant-mentega', name: 'Croissant Mentega', category: 'makanan', price: 28000, stock: 14, minStock: 8, sold: 52 },
  { id: 'tumbler-kasir', name: 'Tumbler Matte 350ml', category: 'merch', price: 115000, stock: 5, minStock: 6, sold: 11 },
];

function formatIdr(amount: number): string {
  return `Rp ${amount.toLocaleString('id-ID')}`;
}

function KasirLokaDemo() {
  const { lang, t } = useLanguage();
  const [period, setPeriod] = useState<KasirPeriod>('7d');
  const [category, setCategory] = useState<KasirSkuCategory>('semua');
  const [skus, setSkus] = useState<KasirSkuItem[]>(INITIAL_KASIR_SKUS);
  const [recentLog, setRecentLog] = useState<string[]>([]);

  const multiplier = period === '30d' ? 4 : 1;
  const totalRevenue = skus.reduce((sum, item) => sum + item.price * item.sold * multiplier, 0);
  const totalOrders = skus.reduce((sum, item) => sum + item.sold * multiplier, 0);
  const lowStockCount = skus.filter((item) => item.stock <= item.minStock).length;

  const visibleSkus =
    category === 'semua' ? skus : skus.filter((item) => item.category === category);

  const handleCheckoutSku = (sku: KasirSkuItem) => {
    if (sku.stock <= 0) return;
    playClick();
    setSkus((prev) =>
      prev.map((item) =>
        item.id === sku.id ? { ...item, stock: item.stock - 1, sold: item.sold + 1 } : item,
      ),
    );
    const note =
      lang === 'en'
        ? `Sold 1x ${sku.name} (${formatIdr(sku.price)})`
        : `Terjual 1x ${sku.name} (${formatIdr(sku.price)})`;
    setRecentLog((prev) => [note, ...prev].slice(0, 3));
  };

  const handleRestockLow = () => {
    playTab();
    setSkus((prev) =>
      prev.map((item) =>
        item.stock <= item.minStock ? { ...item, stock: item.stock + 12 } : item,
      ),
    );
    const note =
      lang === 'en'
        ? 'Restocked low-inventory SKUs (+12 units)'
        : 'Stok SKU menipis diisi ulang (+12 unit)';
    setRecentLog((prev) => [note, ...prev].slice(0, 3));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-1">
          {(
            [
              { id: 'semua', label: t('Semua SKU', 'All SKUs') },
              { id: 'minuman', label: t('Minuman', 'Beverages') },
              { id: 'makanan', label: t('Pastry', 'Pastry') },
              { id: 'merch', label: 'Merch' },
            ] as const
          ).map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  playTab();
                  setCategory(cat.id);
                }}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--accent)] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-1">
          {(
            [
              { id: '7d', label: t('7 Hari', '7 Days') },
              { id: '30d', label: t('30 Hari', '30 Days') },
            ] as const
          ).map((p) => {
            const active = period === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  playTab();
                  setPeriod(p.id);
                }}
                className={`font-mono-num rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-hairline)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Summary KPI Row */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5">
          <p className="text-[11px] font-medium text-[var(--text-muted)]">
            {t('Omzet Periode', 'Period Revenue')}
          </p>
          <p className="mt-1 font-mono-num text-base font-semibold text-[var(--text-primary)]">
            {formatIdr(totalRevenue)}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5">
          <p className="text-[11px] font-medium text-[var(--text-muted)]">
            {t('Total Item Terjual', 'Units Sold')}
          </p>
          <p className="mt-1 font-mono-num text-base font-semibold text-[var(--text-primary)]">
            {totalOrders.toLocaleString('id-ID')}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-medium text-[var(--text-muted)]">
              {t('Peringatan Stok', 'Low Stock Alerts')}
            </p>
            <p
              className={`mt-1 font-mono-num text-base font-semibold ${
                lowStockCount > 0 ? 'text-amber-500' : 'text-emerald-500'
              }`}
            >
              {lowStockCount} SKU
            </p>
          </div>
          {lowStockCount > 0 && (
            <button
              type="button"
              onClick={handleRestockLow}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--accent)] hover:bg-[var(--bg-subtle)] cursor-pointer shrink-0"
            >
              <RefreshCw className="h-3 w-3" strokeWidth={1.75} />
              {t('Isi Ulang', 'Restock')}
            </button>
          )}
        </div>
      </div>

      {/* Live Inventory & Quick POS Checkout */}
      <div className="divide-y divide-[var(--border-hairline)] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] overflow-hidden">
        {visibleSkus.map((sku) => {
          const isLow = sku.stock <= sku.minStock;
          const fillPct = Math.min(100, Math.round((sku.stock / 25) * 100));
          return (
            <div
              key={sku.id}
              className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-[var(--text-primary)]">{sku.name}</span>
                  <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
                    {formatIdr(sku.price)}
                  </span>
                  {isLow && (
                    <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-500">
                      {t('Stok menipis', 'Low stock')}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <div className="h-1.5 w-32 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isLow ? 'bg-amber-500' : 'bg-[var(--accent)]'
                      }`}
                      style={{ width: `${fillPct}%` }}
                    />
                  </div>
                  <span className="font-mono-num text-[11px] text-[var(--text-secondary)]">
                    {t('Sisa:', 'Left:')} {sku.stock}
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={sku.stock <= 0}
                onClick={() => handleCheckoutSku(sku)}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-45 cursor-pointer shrink-0"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                {t('Catat +1 Terjual', 'Log +1 Sale')}
              </button>
            </div>
          );
        })}
      </div>

      {recentLog.length > 0 && (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-3 space-y-1">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-muted)]">
            <ShoppingBag className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.75} />
            {t('Aktivitas Kasir Terbaru', 'Recent POS Activity')}
          </p>
          {recentLog.map((entry, idx) => (
            <p key={`${entry}-${idx}`} className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
              <PackageCheck className="h-3 w-3 text-emerald-500 shrink-0" strokeWidth={2} />
              <span>{entry}</span>
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

export function ProjectDemoPanel({
  demoType,
}: {
  demoType: 'clipforge' | 'nusakala' | 'amanqr' | 'kasirloka';
}) {
  if (demoType === 'clipforge') return <ClipForgeDemo />;
  if (demoType === 'nusakala') return <NusakalaDemo />;
  if (demoType === 'kasirloka') return <KasirLokaDemo />;
  return <AmanQrDemo />;
}
