import { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  BellRing,
  Database,
  PackagePlus,
  Server,
  Store,
  Tablet,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useLanguage } from '../contexts/LanguageContext';
import { playClick, playTab } from '../utils/sound';

type FlowScenario = 'all' | 'checkout' | 'lowstock' | 'summary';

interface DiagramNode {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  x: number;
  y: number;
  w: number;
  h: number;
  icon: typeof Tablet;
  accent: string;
  dotClass: string;
  role: string;
  tradeoff: string;
  payload: string;
  scenarios: FlowScenario[];
}

interface DiagramEdge {
  id: string;
  from: string;
  to: string;
  d: string;
  label: string;
  dashed?: boolean;
  scenarios: FlowScenario[];
  duration: number;
}

const VIEW_W = 760;
const VIEW_H = 340;
const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function KasirLokaDiagram() {
  const { lang, t } = useLanguage();
  const [scenario, setScenario] = useState<FlowScenario>('all');
  const [selectedId, setSelectedId] = useState<string>('stock-ledger');

  const nodes: DiagramNode[] = useMemo(() => {
    const isEn = lang === 'en';
    return [
      {
        id: 'branch-a',
        title: isEn ? 'Main Branch POS' : 'Kasir Cabang Pusat',
        subtitle: isEn ? 'Tablet checkout UI' : 'Antarmuka kasir tablet',
        badge: 'POS · A',
        x: 16,
        y: 44,
        w: 178,
        h: 90,
        icon: Tablet,
        accent: 'border-sky-500/70',
        dotClass: 'bg-sky-500',
        role: isEn
          ? 'Logs dine-in and takeaway orders with optimistic local cart state so rush-hour queues stay fast.'
          : 'Mencatat pesanan ritel dan F&B dengan keranjang lokal optimistis agar antrean jam sibuk tetap lancar.',
        tradeoff: isEn
          ? 'Queues order payloads briefly with a client-generated idempotency key to prevent duplicate charges on flaky Wi-Fi.'
          : 'Mengirim payload dengan kunci idempoten agar transaksi tidak ganda saat jaringan Wi-Fi toko sempat tersendat.',
        payload: `{
  "branchId": "PST-01",
  "txId": "tx_9482a",
  "items": [{ "sku": "KOP-ARAB", "qty": 2 }],
  "total": 56000
}`,
        scenarios: ['all', 'checkout'],
      },
      {
        id: 'branch-b',
        title: isEn ? 'West Branch POS' : 'Kasir Cabang Barat',
        subtitle: isEn ? 'Desktop & mobile POS' : 'Kasir desktop & ponsel',
        badge: 'POS · B',
        x: 16,
        y: 206,
        w: 178,
        h: 90,
        icon: Store,
        accent: 'border-sky-500/70',
        dotClass: 'bg-sky-500',
        role: isEn
          ? 'Operates independently with branch-scoped catalog pricing and separate stock thresholds.'
          : 'Berjalan terpisah dengan cakupan cabang sendiri serta batas stok minimum berbeda tiap outlet.',
        tradeoff: isEn
          ? 'Shares the exact same React component schema as Main Branch while swapping branch context automatically.'
          : 'Memakai ulang skema komponen React yang sama dengan Cabang Pusat hanya dengan mengganti konteks cabang.',
        payload: `{
  "branchId": "BRT-02",
  "txId": "tx_9482b",
  "items": [{ "sku": "SUSU-OAT", "qty": 4 }],
  "total": 72000
}`,
        scenarios: ['all', 'checkout'],
      },
      {
        id: 'api-gateway',
        title: isEn ? 'REST API & Guard' : 'API REST & Validasi',
        subtitle: isEn ? 'Auth & idempotent sync' : 'Validasi & antrean sinkron',
        badge: 'API',
        x: 276,
        y: 20,
        w: 204,
        h: 84,
        icon: Server,
        accent: 'border-[var(--accent)]',
        dotClass: 'bg-[var(--accent)]',
        role: isEn
          ? 'Validates SKU prices, cashier permissions, and duplicate request keys before committing ledger entries.'
          : 'Memvalidasi harga SKU, hak akses kasir, dan kunci transaksi duplikat sebelum dicatat ke buku besar.',
        tradeoff: isEn
          ? 'Rejects stale client price totals and recomputes net amounts server-side so margins never drift.'
          : 'Menghitung ulang total bersih di server agar angka omzet tidak bergeser akibat data klien yang kedaluwarsa.',
        payload: `{
  "status": "validated",
  "branchId": "BRT-02",
  "dedupeKey": "tx_9482b",
  "serverTotal": 72000
}`,
        scenarios: ['all', 'checkout', 'lowstock', 'summary'],
      },
      {
        id: 'stock-ledger',
        title: isEn ? 'Atomic Stock Ledger' : 'Buku Besar Stok SKU',
        subtitle: isEn ? 'Immutable delta log' : 'Catatan delta atomik',
        badge: 'CORE',
        x: 276,
        y: 128,
        w: 204,
        h: 88,
        icon: Database,
        accent: 'border-emerald-500/70',
        dotClass: 'bg-emerald-500',
        role: isEn
          ? 'Appends positive restock or negative sale deltas per SKU and prevents negative stock drift across outlets.'
          : 'Mencatat penambahan maupun pengurangan delta stok per SKU secara berurutan agar stok antar cabang tetap konsisten.',
        tradeoff: isEn
          ? 'Stores movement deltas instead of overwriting raw stock totals so concurrent checkouts never erase each other.'
          : 'Menyimpan delta pergerakan dibanding menimpa angka total supaya transaksi bersamaan tidak saling menimpa.',
        payload: `{
  "sku": "SUSU-OAT",
  "branch": "BRT-02",
  "delta": -4,
  "remaining": 6,
  "minThreshold": 8
}`,
        scenarios: ['all', 'checkout', 'lowstock', 'summary'],
      },
      {
        id: 'alert-engine',
        title: isEn ? 'Low-Stock Trigger' : 'Pemicu Stok Menipis',
        subtitle: isEn ? 'Min threshold rules' : 'Aturan batas minimum',
        badge: 'EVENT',
        x: 276,
        y: 240,
        w: 204,
        h: 80,
        icon: BellRing,
        accent: 'border-amber-500/70',
        dotClass: 'bg-amber-500',
        role: isEn
          ? 'Compares remaining branch stock against each SKU threshold immediately after every checkout delta.'
          : 'Membandingkan sisa stok cabang terhadap ambang batas minimum SKU tepat setelah transaksi selesai.',
        tradeoff: isEn
          ? 'Debounces repeat alerts per SKU until restocked so managers only receive actionable replenishment signals.'
          : 'Menahan peringatan berulang per SKU sampai diisi ulang agar manajer hanya melihat daftar yang benar-benar mendesak.',
        payload: `{
  "alert": "LOW_STOCK",
  "branch": "BRT-02",
  "sku": "SUSU-OAT",
  "remaining": 6,
  "suggestedRestock": 20
}`,
        scenarios: ['all', 'lowstock'],
      },
      {
        id: 'owner-dash',
        title: isEn ? 'Revenue & Margin' : 'Dasbor Omzet & Margin',
        subtitle: isEn ? '7 / 30-day live rollup' : 'Rekap 7 / 30 hari',
        badge: 'VIEW',
        x: 562,
        y: 56,
        w: 182,
        h: 96,
        icon: BarChart3,
        accent: 'border-teal-500/70',
        dotClass: 'bg-teal-500',
        role: isEn
          ? 'Aggregates net revenue, unit volume, and margin ratios straight from verified ledger events.'
          : 'Menyajikan total pendapatan bersih, volume terjual, dan rasio margin langsung dari transaksi terverifikasi.',
        tradeoff: isEn
          ? 'Formats all KPI numbers with tabular monospace figures so live updates never shift column alignment.'
          : 'Memakai angka monospace sejajar (tabular) agar perubahan angka tidak menggeser tata letak kartu ringkasan.',
        payload: `{
  "window": "7d",
  "netRevenue": 18450000,
  "orders": 342,
  "marginPct": 34.8
}`,
        scenarios: ['all', 'checkout', 'summary'],
      },
      {
        id: 'restock-ui',
        title: isEn ? 'Quick Restock Panel' : 'Panel Isi Ulang SKU',
        subtitle: isEn ? 'One-tap branch refill' : 'Isi ulang cepat cabang',
        badge: 'LOOP',
        x: 562,
        y: 204,
        w: 182,
        h: 92,
        icon: PackagePlus,
        accent: 'border-emerald-500/70',
        dotClass: 'bg-emerald-500',
        role: isEn
          ? 'Lets store leads approve replenishment orders and feed positive restock deltas straight back into the ledger.'
          : 'Memungkinkan manajer menyetujui isi ulang dan mengirim delta stok positif kembali ke buku besar stok.',
        tradeoff: isEn
          ? 'Closes the operational loop in one screen without exporting CSV sheets between store staff and purchasing.'
          : 'Menutup siklus operasional dalam satu layar tanpa perlu bertukar file spreadsheet antar staf dan pemilik.',
        payload: `{
  "action": "RESTOCK",
  "branch": "BRT-02",
  "sku": "SUSU-OAT",
  "delta": +20
}`,
        scenarios: ['all', 'lowstock'],
      },
    ];
  }, [lang]);

  const edges: DiagramEdge[] = useMemo(() => {
    const isEn = lang === 'en';
    return [
      {
        id: 'a-api',
        from: 'branch-a',
        to: 'api-gateway',
        d: 'M 194 89 C 235 89, 235 58, 276 58',
        label: isEn ? 'Order POST' : 'Kirim order',
        scenarios: ['all', 'checkout'],
        duration: 2.1,
      },
      {
        id: 'b-api',
        from: 'branch-b',
        to: 'api-gateway',
        d: 'M 194 251 C 242 251, 226 76, 276 76',
        label: isEn ? 'Order POST' : 'Kirim order',
        scenarios: ['all', 'checkout'],
        duration: 2.6,
      },
      {
        id: 'api-ledger',
        from: 'api-gateway',
        to: 'stock-ledger',
        d: 'M 378 104 L 378 128',
        label: isEn ? 'Validated tx' : 'Delta valid',
        scenarios: ['all', 'checkout', 'lowstock'],
        duration: 1.4,
      },
      {
        id: 'ledger-alert',
        from: 'stock-ledger',
        to: 'alert-engine',
        d: 'M 378 216 L 378 240',
        label: isEn ? 'Check min' : 'Cek batas',
        scenarios: ['all', 'lowstock'],
        duration: 1.4,
      },
      {
        id: 'api-dash',
        from: 'api-gateway',
        to: 'owner-dash',
        d: 'M 480 62 C 520 62, 520 88, 562 88',
        label: isEn ? 'Sales summary' : 'Rekap omzet',
        scenarios: ['all', 'summary'],
        duration: 2.2,
      },
      {
        id: 'ledger-dash',
        from: 'stock-ledger',
        to: 'owner-dash',
        d: 'M 480 156 C 522 156, 522 114, 562 114',
        label: isEn ? 'Margin rollup' : 'Hitung margin',
        scenarios: ['all', 'checkout', 'summary'],
        duration: 2.0,
      },
      {
        id: 'alert-restock',
        from: 'alert-engine',
        to: 'restock-ui',
        d: 'M 480 280 C 522 280, 522 256, 562 256',
        label: isEn ? 'Alert flag' : 'Sinyal habis',
        scenarios: ['all', 'lowstock'],
        duration: 1.9,
      },
      {
        id: 'restock-ledger',
        from: 'restock-ui',
        to: 'stock-ledger',
        d: 'M 562 224 C 520 224, 520 190, 480 190',
        label: isEn ? '+Refill delta' : '+Delta isi ulang',
        dashed: true,
        scenarios: ['all', 'lowstock'],
        duration: 2.3,
      },
    ];
  }, [lang]);

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedId) ?? nodes[3],
    [nodes, selectedId],
  );

  const scenarioOptions: { id: FlowScenario; label: string }[] = [
    { id: 'all', label: t('Semua Jalur', 'All Paths') },
    { id: 'checkout', label: t('Transaksi Kasir', 'POS Checkout') },
    { id: 'lowstock', label: t('Stok Menipis', 'Low Stock Loop') },
    { id: 'summary', label: t('Rekap Omzet', 'Revenue Rollup') },
  ];

  const handleSelectScenario = (next: FlowScenario) => {
    playTab();
    setScenario(next);
    if (next === 'checkout') setSelectedId('api-gateway');
    else if (next === 'lowstock') setSelectedId('alert-engine');
    else if (next === 'summary') setSelectedId('owner-dash');
  };

  return (
    <div className="space-y-4">
      {/* Header & Interactive Flow Simulator Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-teal-600 dark:text-teal-400">
            <Activity className="h-3.5 w-3.5" strokeWidth={1.75} />
            {t('Diagram Arsitektur Interaktif · KasirLoka', 'Interactive Architecture Diagram · KasirLoka')}
          </p>
          <h3 className="mt-1 font-display text-xl font-medium tracking-[-0.015em] text-[var(--text-primary)]">
            {t(
              'Topologi sinkronisasi multi-cabang dan siklus isi ulang stok',
              'Multi-branch sync topology and automated restock loop',
            )}
          </h3>
        </div>

        <div
          role="group"
          aria-label={t('Simulasi jalur data KasirLoka', 'Simulate KasirLoka data flow')}
          className="flex flex-wrap items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-1 shrink-0"
        >
          {scenarioOptions.map((option) => {
            const active = scenario === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleSelectScenario(option.id)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-teal-600 text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Connected SVG + Interactive HTML Nodes Canvas */}
      <div className="overflow-x-auto rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 sm:p-4">
        <div className="relative mx-auto min-w-[680px] w-full max-w-[760px] aspect-[760/340]">
          <div
            aria-hidden="true"
            className="bg-dot-grid pointer-events-none absolute inset-0 rounded-xl opacity-50"
          />

          {/* SVG Topology Connectors + Live Flow Pulses */}
          <svg
            viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            <defs>
              <marker
                id="kl-arrow-idle"
                viewBox="0 0 8 8"
                refX="7"
                refY="4"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto-start-reverse"
              >
                <path d="M 1 1 L 7 4 L 1 7 z" fill="currentColor" className="text-[var(--border-strong)]" />
              </marker>
              <marker
                id="kl-arrow-active"
                viewBox="0 0 8 8"
                refX="7"
                refY="4"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 1 1 L 7 4 L 1 7 z" fill="#0d9488" />
              </marker>
            </defs>

            {/* Subtle Column Headers */}
            <text
              x="105"
              y="14"
              textAnchor="middle"
              className="fill-[var(--text-muted)] text-[9.5px] font-semibold uppercase tracking-widest"
            >
              {t('Cabang POS', 'POS Branches')}
            </text>
            <text
              x="378"
              y="12"
              textAnchor="middle"
              className="fill-[var(--text-muted)] text-[9.5px] font-semibold uppercase tracking-widest"
            >
              {t('Mesin Inti & Stok', 'Core & Ledger')}
            </text>
            <text
              x="653"
              y="14"
              textAnchor="middle"
              className="fill-[var(--text-muted)] text-[9.5px] font-semibold uppercase tracking-widest"
            >
              {t('Kendali Pemilik', 'Owner Console')}
            </text>

            {/* Connector Paths */}
            {edges.map((edge) => {
              const inScenario = edge.scenarios.includes(scenario);
              const touchesSelected = edge.from === selectedNode.id || edge.to === selectedNode.id;
              const isHighlighted = inScenario && (scenario !== 'all' || touchesSelected);

              return (
                <g key={edge.id}>
                  <path
                    id={`kl-edge-${edge.id}`}
                    d={edge.d}
                    fill="none"
                    stroke={isHighlighted ? '#0d9488' : 'currentColor'}
                    strokeWidth={isHighlighted ? 2.1 : 1.3}
                    strokeDasharray={edge.dashed ? '5 4' : undefined}
                    markerEnd={isHighlighted ? 'url(#kl-arrow-active)' : 'url(#kl-arrow-idle)'}
                    className={`transition-all duration-200 ${
                      isHighlighted
                        ? 'opacity-100'
                        : inScenario
                          ? 'text-[var(--border-strong)] opacity-60'
                          : 'text-[var(--border-hairline)] opacity-25'
                    }`}
                  />

                  {isHighlighted && (
                    <circle r="3.4" fill="#0d9488" className="drop-shadow-[0_0_5px_rgba(13,148,136,0.7)]">
                      <animateMotion
                        dur={`${edge.duration}s`}
                        repeatCount="indefinite"
                        rotate="auto"
                      >
                        <mpath href={`#kl-edge-${edge.id}`} />
                      </animateMotion>
                    </circle>
                  )}
                </g>
              );
            })}
          </svg>

          {/* Interactive Node Cards positioned in exact % coordinates */}
          {nodes.map((node) => {
            const Icon = node.icon;
            const isSelected = node.id === selectedNode.id;
            const inScenario = node.scenarios.includes(scenario);
            const dimmed = !inScenario;

            return (
              <button
                key={node.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  playClick();
                  setSelectedId(node.id);
                }}
                style={{
                  left: `${(node.x / VIEW_W) * 100}%`,
                  top: `${(node.y / VIEW_H) * 100}%`,
                  width: `${(node.w / VIEW_W) * 100}%`,
                  height: `${(node.h / VIEW_H) * 100}%`,
                }}
                className={`absolute flex flex-col justify-between rounded-xl border p-2.5 text-left transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 ${
                  isSelected
                    ? `${node.accent} bg-[var(--bg-surface)] shadow-md ring-1 ring-teal-500/35`
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 hover:border-[var(--border-strong)] hover:shadow-sm'
                } ${dimmed ? 'opacity-35 hover:opacity-80' : 'opacity-100'}`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="inline-flex items-center gap-1 font-mono-num text-[9.5px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                    <span className={`h-1.5 w-1.5 rounded-full ${node.dotClass}`} aria-hidden="true" />
                    {node.badge}
                  </span>
                  <Icon
                    className={`h-3.5 w-3.5 shrink-0 ${
                      isSelected ? 'text-teal-600 dark:text-teal-400' : 'text-[var(--text-muted)]'
                    }`}
                    strokeWidth={1.75}
                  />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[12px] font-semibold leading-tight text-[var(--text-primary)]">
                    {node.title}
                  </p>
                  <p className="mt-0.5 truncate text-[10px] text-[var(--text-secondary)]">
                    {node.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <p className="mt-2 flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)] sm:hidden">
          <span>{t('Geser ke samping untuk melihat seluruh diagram →', 'Swipe horizontally to explore the full diagram →')}</span>
        </p>
      </div>

      {/* Selected Node Inspector & Payload Sample */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`${selectedNode.id}-${lang}`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
          className="grid grid-cols-1 gap-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/60 p-5 md:grid-cols-12"
        >
          <div className="md:col-span-7 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono-num text-[10.5px] font-semibold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                <span className={`h-2 w-2 rounded-full ${selectedNode.dotClass}`} aria-hidden="true" />
                {selectedNode.badge}
              </span>
              <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
              <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                {selectedNode.title}
              </h4>
            </div>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              {selectedNode.role}
            </p>
            <p className="pt-1 text-xs leading-relaxed text-[var(--text-muted)]">
              <strong className="font-medium text-[var(--text-primary)]">
                {t('Keputusan teknis:', 'Trade-off:')}{' '}
              </strong>
              {selectedNode.tradeoff}
            </p>
          </div>

          <div className="md:col-span-5 md:border-l md:border-[var(--border-hairline)] md:pl-4">
            <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              {t('Contoh Payload Data', 'Sample Data Payload')}
            </p>
            <pre className="mt-2 overflow-x-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 font-mono text-[11px] leading-relaxed text-[var(--text-primary)]">
              <code>{selectedNode.payload}</code>
            </pre>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
