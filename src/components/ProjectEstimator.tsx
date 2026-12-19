import { useMemo, useState } from 'react';
import { ArrowRight, Building2, Calculator, Check, Clock, MessageCircle, RotateCcw, ShieldCheck } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { DEVELOPER_PROFILE } from '../data/portfolioData';
import { useLanguage } from '../contexts/LanguageContext';
import { playClick, playTab } from '../utils/sound';

type ServiceTierId = 'standard' | 'enterprise';
type ProjectTypeId = 'landing' | 'portfolio' | 'webapp' | 'saas' | 'game';
type ScaleId = 'ringkas' | 'menengah' | 'lengkap';
type SpeedId = 'standar' | 'prioritas';

interface ServiceTierOption {
  id: ServiceTierId;
  labelId: string;
  labelEn: string;
  hintId: string;
  hintEn: string;
  multiplier: number;
  extraWeeks: number;
}

interface ProjectTypeOption {
  id: ProjectTypeId;
  labelId: string;
  labelEn: string;
  contactTypeId: string;
  contactTypeEn: string;
  baseMin: number;
  baseMax: number;
  baseWeeksMin: number;
  baseWeeksMax: number;
}

interface ScaleOption {
  id: ScaleId;
  labelId: string;
  labelEn: string;
  multiplier: number;
  extraWeeks: number;
}

interface AddonOption {
  id: string;
  labelId: string;
  labelEn: string;
  priceMin: number;
  priceMax: number;
  extraWeeks: number;
}

const SERVICE_TIERS: ServiceTierOption[] = [
  {
    id: 'standard',
    labelId: 'Standar',
    labelEn: 'Standard',
    hintId: 'Berlaku umum sesuai ruang lingkup proyek',
    hintEn: 'Open scope-based web engineering',
    multiplier: 1,
    extraWeeks: 0,
  },
  {
    id: 'enterprise',
    labelId: 'Enterprise',
    labelEn: 'Enterprise',
    hintId: 'Korporat: audit, SLA, RBAC & dokumentasi',
    hintEn: 'Corporate: audit, SLA, RBAC & docs',
    multiplier: 1.65,
    extraWeeks: 1,
  },
];

const ENTERPRISE_INCLUSIONS_ID = [
  'Audit arsitektur, performa & keamanan sebelum rilis',
  'Dukungan multi-peran (RBAC) & integrasi sistem internal',
  'Dokumentasi teknis lengkap & serah terima tim',
  'SLA respons prioritas & pendampingan pasca-rilis',
];

const ENTERPRISE_INCLUSIONS_EN = [
  'Pre-launch architecture, performance & security audit',
  'Multi-role access (RBAC) & internal API integration',
  'Full technical documentation & team handover',
  'Priority response SLA & post-launch support',
];

const PROJECT_TYPES: ProjectTypeOption[] = [
  {
    id: 'landing',
    labelId: 'Landing Page',
    labelEn: 'Landing Page',
    contactTypeId: 'Landing Page',
    contactTypeEn: 'Landing Page',
    baseMin: 2000000,
    baseMax: 3500000,
    baseWeeksMin: 1,
    baseWeeksMax: 2,
  },
  {
    id: 'portfolio',
    labelId: 'Web Interaktif',
    labelEn: 'Interactive Website',
    contactTypeId: 'Aplikasi Web',
    contactTypeEn: 'Web Application',
    baseMin: 3500000,
    baseMax: 6000000,
    baseWeeksMin: 2,
    baseWeeksMax: 3,
  },
  {
    id: 'webapp',
    labelId: 'Aplikasi Web Kustom',
    labelEn: 'Custom Web App',
    contactTypeId: 'Aplikasi Web',
    contactTypeEn: 'Web Application',
    baseMin: 6500000,
    baseMax: 12500000,
    baseWeeksMin: 3,
    baseWeeksMax: 6,
  },
  {
    id: 'saas',
    labelId: 'Dashboard & SaaS',
    labelEn: 'Dashboard & SaaS',
    contactTypeId: 'Dashboard & SaaS',
    contactTypeEn: 'Dashboard & SaaS',
    baseMin: 6000000,
    baseMax: 11000000,
    baseWeeksMin: 3,
    baseWeeksMax: 5,
  },
  {
    id: 'game',
    labelId: 'Game Web 3D',
    labelEn: '3D Web Game',
    contactTypeId: 'Game Web 3D',
    contactTypeEn: '3D Web Game',
    baseMin: 5500000,
    baseMax: 10500000,
    baseWeeksMin: 3,
    baseWeeksMax: 5,
  },
];

const SCALE_OPTIONS: ScaleOption[] = [
  { id: 'ringkas', labelId: 'Ringkas', labelEn: 'Compact', multiplier: 1, extraWeeks: 0 },
  { id: 'menengah', labelId: 'Menengah', labelEn: 'Standard', multiplier: 1.35, extraWeeks: 1 },
  { id: 'lengkap', labelId: 'Lengkap', labelEn: 'Full Scope', multiplier: 1.75, extraWeeks: 2 },
];

const ADDONS: AddonOption[] = [
  {
    id: 'motion',
    labelId: 'Animasi Interaktif Khusus',
    labelEn: 'Custom Motion & Interactions',
    priceMin: 600000,
    priceMax: 1200000,
    extraWeeks: 0.5,
  },
  {
    id: 'theme',
    labelId: 'Mode Gelap & Terang',
    labelEn: 'Dark & Light Theme',
    priceMin: 400000,
    priceMax: 750000,
    extraWeeks: 0,
  },
  {
    id: 'api',
    labelId: 'Integrasi API / Fitur AI',
    labelEn: 'API Integration / AI Feature',
    priceMin: 1500000,
    priceMax: 3500000,
    extraWeeks: 1,
  },
  {
    id: 'seo',
    labelId: 'Optimasi SEO & Performa',
    labelEn: 'SEO & Performance Tuning',
    priceMin: 500000,
    priceMax: 1000000,
    extraWeeks: 0.5,
  },
];

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount / 50000) * 50000);
}

interface ProjectEstimatorProps {
  embedded?: boolean;
  onApplyToMessage?: (summaryText: string, contactProjectType: string) => void;
}

export function ProjectEstimator({
  embedded = false,
  onApplyToMessage,
}: ProjectEstimatorProps) {
  const { lang, t } = useLanguage();
  const [tierId, setTierId] = useState<ServiceTierId>('standard');
  const [projectTypeId, setProjectTypeId] = useState<ProjectTypeId>('portfolio');
  const [scaleId, setScaleId] = useState<ScaleId>('ringkas');
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [speed, setSpeed] = useState<SpeedId>('standar');

  const toggleAddon = (id: string) => {
    playTab();
    setSelectedAddons((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleReset = () => {
    playClick();
    setTierId('standard');
    setProjectTypeId('portfolio');
    setScaleId('ringkas');
    setSelectedAddons([]);
    setSpeed('standar');
  };

  const estimate = useMemo(() => {
    const tier = SERVICE_TIERS.find((item) => item.id === tierId) ?? SERVICE_TIERS[0];
    const projectType = PROJECT_TYPES.find((p) => p.id === projectTypeId) ?? PROJECT_TYPES[0];
    const scale = SCALE_OPTIONS.find((s) => s.id === scaleId) ?? SCALE_OPTIONS[0];
    const activeAddons = ADDONS.filter((a) => selectedAddons.includes(a.id));

    const addonMin = activeAddons.reduce((sum, a) => sum + a.priceMin, 0);
    const addonMax = activeAddons.reduce((sum, a) => sum + a.priceMax, 0);
    const addonWeeks = activeAddons.reduce((sum, a) => sum + a.extraWeeks, 0);

    const speedMultiplier = speed === 'prioritas' ? 1.25 : 1;

    const totalMin =
      (projectType.baseMin * scale.multiplier + addonMin) * tier.multiplier * speedMultiplier;
    const totalMax =
      (projectType.baseMax * scale.multiplier + addonMax) * tier.multiplier * speedMultiplier;

    const rawWeeksMin = projectType.baseWeeksMin + scale.extraWeeks + addonWeeks + tier.extraWeeks;
    const rawWeeksMax = projectType.baseWeeksMax + scale.extraWeeks + addonWeeks + tier.extraWeeks;

    const weeksMin = Math.max(
      1,
      Math.ceil(speed === 'prioritas' ? rawWeeksMin * 0.7 : rawWeeksMin),
    );
    const weeksMax = Math.max(
      weeksMin,
      Math.ceil(speed === 'prioritas' ? rawWeeksMax * 0.75 : rawWeeksMax),
    );

    const tierLabel = lang === 'en' ? tier.labelEn : tier.labelId;
    const typeLabel = lang === 'en' ? projectType.labelEn : projectType.labelId;
    const scaleLabel = lang === 'en' ? scale.labelEn : scale.labelId;
    const addonText =
      activeAddons.length > 0
        ? activeAddons.map((a) => (lang === 'en' ? a.labelEn : a.labelId)).join(', ')
        : lang === 'en'
          ? 'None'
          : 'Tidak ada';
    const durationLabel =
      lang === 'en'
        ? weeksMin === weeksMax
          ? `${weeksMin} week${weeksMin > 1 ? 's' : ''}`
          : `${weeksMin}–${weeksMax} weeks`
        : weeksMin === weeksMax
          ? `${weeksMin} minggu`
          : `${weeksMin}–${weeksMax} minggu`;

    const summaryLines =
      lang === 'en'
        ? [
            `Initial project estimate:`,
            `- Service tier: ${tierLabel}`,
            `- Type: ${typeLabel}`,
            `- Scope: ${scaleLabel}`,
            `- Add-ons: ${addonText}`,
            `- Timeline speed: ${speed === 'prioritas' ? 'Priority' : 'Standard'}`,
            ...(tier.id === 'enterprise'
              ? [`- Enterprise package: Audit, RBAC, full docs & priority SLA`]
              : []),
            `- Estimated budget: ${formatRupiah(totalMin)} – ${formatRupiah(totalMax)}`,
            `- Estimated duration: ${durationLabel}`,
          ].join('\n')
        : [
            `Estimasi awal proyek:`,
            `- Tier layanan: ${tierLabel}`,
            `- Jenis: ${typeLabel}`,
            `- Skala: ${scaleLabel}`,
            `- Fitur tambahan: ${addonText}`,
            `- Kecepatan: ${speed === 'prioritas' ? 'Prioritas' : 'Standar'}`,
            ...(tier.id === 'enterprise'
              ? [`- Cakupan Enterprise: Audit keamanan, RBAC, dokumentasi & SLA prioritas`]
              : []),
            `- Perkiraan anggaran: ${formatRupiah(totalMin)} – ${formatRupiah(totalMax)}`,
            `- Estimasi durasi: ${durationLabel}`,
          ].join('\n');

    const whatsappMessage =
      lang === 'en'
        ? `Hi Irsya, I would like to discuss a web project with this ${summaryLines}`
        : `Halo Irsya, saya ingin berdiskusi tentang proyek web dengan ${summaryLines}`;

    return {
      tierLabel,
      isEnterprise: tier.id === 'enterprise',
      totalMin,
      totalMax,
      durationLabel,
      summaryLines,
      contactType: lang === 'en' ? projectType.contactTypeEn : projectType.contactTypeId,
      whatsappHref: `${DEVELOPER_PROFILE.whatsappUrl}?text=${encodeURIComponent(whatsappMessage)}`,
    };
  }, [lang, tierId, projectTypeId, scaleId, selectedAddons, speed]);

  return (
    <div
      className={
        embedded
          ? ''
          : 'mt-8 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-6 sm:p-8'
      }
    >
      <div className="flex flex-col gap-3 border-b border-[var(--border-hairline)] pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
            <Calculator className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>{t('Estimasi Awal Proyek', 'Initial Project Estimator')}</span>
          </div>
          <h3 className="mt-1 font-display text-xl sm:text-2xl font-medium tracking-[-0.02em] text-[var(--text-primary)]">
            {t('Hitung perkiraan anggaran & durasi', 'Estimate budget & timeline')}
          </h3>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-lg border border-[var(--border-hairline)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
          Reset
        </button>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Controls */}
        <div className="space-y-5 lg:col-span-7">
          <div>
            <p className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">
              {t('Tier Layanan', 'Service Tier')}
            </p>
            <div
              role="group"
              aria-label={t('Pilih tier layanan proyek', 'Select project service tier')}
              className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
            >
              {SERVICE_TIERS.map((option) => {
                const isActive = tierId === option.id;
                const isEnterprise = option.id === 'enterprise';
                return (
                  <motion.button
                    key={option.id}
                    type="button"
                    aria-pressed={isActive}
                    whileTap={{ scale: 0.985 }}
                    onClick={() => {
                      playTab();
                      setTierId(option.id);
                    }}
                    className={`flex items-start justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                      isActive
                        ? isEnterprise
                          ? 'border-amber-500/70 bg-amber-500/[0.08]'
                          : 'border-[var(--accent)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="min-w-0">
                      <span
                        className={`flex items-center gap-1.5 text-xs font-semibold ${
                          isActive
                            ? isEnterprise
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-[var(--accent)]'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {isEnterprise && <Building2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />}
                        {lang === 'en' ? option.labelEn : option.labelId}
                      </span>
                      <span className="mt-0.5 block text-[11px] leading-snug text-[var(--text-muted)]">
                        {lang === 'en' ? option.hintEn : option.hintId}
                      </span>
                    </div>
                    {isEnterprise && (
                      <span className="shrink-0 rounded border border-amber-500/35 bg-amber-500/10 px-1.5 py-0.5 font-mono-num text-[9.5px] font-semibold uppercase tracking-wide text-amber-600 dark:text-amber-400">
                        +65%
                      </span>
                    )}
                  </motion.button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">
              {t('Jenis Proyek', 'Project Type')}
            </p>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {PROJECT_TYPES.map((option) => {
                const isActive = projectTypeId === option.id;
                return (
                  <motion.button
                    key={option.id}
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      playTab();
                      setProjectTypeId(option.id);
                    }}
                    className={`rounded-xl border px-3.5 py-2.5 text-left text-sm font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {lang === 'en' ? option.labelEn : option.labelId}
                  </motion.button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">
                {t('Skala Halaman', 'Project Scope')}
              </p>
              <div className="flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1">
                {SCALE_OPTIONS.map((option) => {
                  const isActive = scaleId === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => {
                        playTab();
                        setScaleId(option.id);
                      }}
                      className={`relative flex-1 rounded-lg py-2 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        isActive
                          ? 'text-white'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="estimatorScaleActive"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-lg bg-[var(--accent)]"
                        />
                      )}
                      <span className="relative z-10">
                        {lang === 'en' ? option.labelEn : option.labelId}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">
                {t('Jadwal Pengerjaan', 'Delivery Pace')}
              </p>
              <div className="flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1">
                {(
                  [
                    { id: 'standar', label: t('Standar', 'Standard') },
                    { id: 'prioritas', label: t('Prioritas', 'Priority') },
                  ] as const
                ).map((option) => {
                  const isActive = speed === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => {
                        playTab();
                        setSpeed(option.id);
                      }}
                      className={`relative flex-1 rounded-lg py-2 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        isActive
                          ? 'text-white'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="estimatorSpeedActive"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-lg bg-[var(--accent)]"
                        />
                      )}
                      <span className="relative z-10">{option.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">
              {t('Fitur Tambahan', 'Add-on Features')}
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {ADDONS.map((addon) => {
                const checked = selectedAddons.includes(addon.id);
                return (
                  <button
                    key={addon.id}
                    type="button"
                    onClick={() => toggleAddon(addon.id)}
                    aria-pressed={checked}
                    className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition-colors cursor-pointer ${
                      checked
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                        checked
                          ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                          : 'border-[var(--border-strong)] bg-transparent'
                      }`}
                    >
                      {checked && <Check className="h-3 w-3" strokeWidth={2.5} />}
                    </span>
                    <span className="truncate">
                      {lang === 'en' ? addon.labelEn : addon.labelId}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Summary Output Panel */}
        <div className="flex flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 lg:col-span-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-[var(--text-muted)]">
                {t('Perkiraan Anggaran', 'Estimated Budget')}
              </p>
              {estimate.isEnterprise && (
                <span className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[10.5px] font-semibold text-amber-600 dark:text-amber-400">
                  <ShieldCheck className="h-3 w-3" strokeWidth={1.75} />
                  Enterprise
                </span>
              )}
            </div>
            <motion.p
              key={`${estimate.totalMin}-${estimate.totalMax}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22 }}
              className="mt-2 font-display text-2xl sm:text-3xl font-medium tabular-nums text-[var(--text-primary)] leading-snug"
            >
              {formatRupiah(estimate.totalMin)} – {formatRupiah(estimate.totalMax)}
            </motion.p>

            <div className="mt-5 flex items-center gap-2 border-t border-[var(--border-hairline)] pt-4 text-sm text-[var(--text-secondary)]">
              <Clock className="h-4 w-4 text-[var(--accent)] shrink-0" strokeWidth={1.75} />
              <span>
                {t('Estimasi durasi:', 'Estimated timeline:')}{' '}
                <strong className="font-semibold text-[var(--text-primary)] tabular-nums">
                  {estimate.durationLabel}
                </strong>
              </span>
            </div>

            <AnimatePresence initial={false}>
              {estimate.isEnterprise && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.22 }}
                  className="overflow-hidden"
                >
                  <div className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/[0.06] p-3.5">
                    <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                      {t('Termasuk dalam Paket Enterprise:', 'Included in Enterprise Tier:')}
                    </p>
                    <ul className="mt-2 space-y-1.5 text-[11.5px] leading-snug text-[var(--text-secondary)]">
                      {(lang === 'en' ? ENTERPRISE_INCLUSIONS_EN : ENTERPRISE_INCLUSIONS_ID).map(
                        (item) => (
                          <li key={item} className="flex items-start gap-2">
                            <Check
                              className="mt-0.5 h-3 w-3 shrink-0 text-amber-600 dark:text-amber-400"
                              strokeWidth={2.25}
                            />
                            <span>{item}</span>
                          </li>
                        ),
                      )}
                    </ul>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <p className="mt-3 text-xs leading-relaxed text-[var(--text-muted)]">
              {t(
                'Estimasi ini berlaku umum untuk siapa saja sebagai acuan awal. Biaya akhir dan jadwal pembayaran menyesuaikan ruang lingkup fitur yang disepakati bersama.',
                'This estimate serves as a general starting point open to anyone. Final pricing and milestone payments follow the agreed feature scope.',
              )}
            </p>
          </div>

          <div className="mt-6 space-y-2.5">
            {onApplyToMessage && (
              <motion.button
                type="button"
                data-magnetic
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  playTab();
                  onApplyToMessage(estimate.summaryLines, estimate.contactType);
                }}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)] whitespace-nowrap cursor-pointer"
              >
                <span>{t('Lanjutkan ke Pesan Cepat', 'Apply to Quick Message')}</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </motion.button>
            )}

            <a
              href={estimate.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => playClick()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)] whitespace-nowrap"
            >
              <MessageCircle className="h-4 w-4" strokeWidth={1.75} />
              {t('Kirim Estimasi ke WhatsApp', 'Send Estimate via WhatsApp')}
            </a>

            {onApplyToMessage && (
              <p className="text-[11px] text-center text-[var(--text-muted)]">
                {t(
                  'Rincian biaya & durasi otomatis disalin ke tab Pesan Cepat.',
                  'Budget & timeline details auto-fill into the Quick Message tab.',
                )}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
