import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ExternalLink,
  GitBranch,
  Layers,
  Link2,
  MessageSquare,
  Monitor,
  Play,
  Smartphone,
  Tablet,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { ProjectItem } from '../data/portfolioData';
import { ProjectDemoPanel } from './ProjectDemos';
import { ProjectArchitectureBoard } from './ProjectArchitectureBoard';
import { KasirLokaDiagram } from './KasirLokaDiagram';
import { CollaborationPanel } from './CollaborationPanel';
import { useCollab, type CollabRoomId } from '../contexts/CollabContext';
import { useLanguage } from '../contexts/LanguageContext';
import { playClick, playTab } from '../utils/sound';

interface ProjectModalProps {
  project: ProjectItem | null;
  onClose: () => void;
  onSelectPrev: () => void;
  onSelectNext: () => void;
  onShareLink?: (projectId: string) => void;
  onRequestProjectAccess?: (project: ProjectItem) => void;
  onBuildSimilar?: (project: ProjectItem) => void;
  onShowToast?: (message: string, type?: 'success' | 'info') => void;
}

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function ProjectModal({
  project,
  onClose,
  onSelectPrev,
  onSelectNext,
  onShareLink,
  onRequestProjectAccess,
  onBuildSimilar,
  onShowToast,
}: ProjectModalProps) {
  const { lang, t } = useLanguage();
  const { getRoomNoteCount } = useCollab();
  const [activeTab, setActiveTab] = useState<'ringkasan' | 'arsitektur' | 'simulasi' | 'kolaborasi'>(
    'ringkasan',
  );
  const [imageError, setImageError] = useState(false);
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [linkCopied, setLinkCopied] = useState(false);

  const collabRoomId = project ? (`project:${project.id}` as CollabRoomId) : null;
  const collabCount = collabRoomId ? getRoomNoteCount(collabRoomId) : 0;

  useEffect(() => {
    setActiveTab('ringkasan');
    setImageError(false);
    setPreviewViewport('desktop');
    setLinkCopied(false);
  }, [project?.id]);

  useEffect(() => {
    if (!project) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowLeft') onSelectPrev();
      if (event.key === 'ArrowRight') onSelectNext();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [project, onClose, onSelectPrev, onSelectNext]);

  return (
    <AnimatePresence>
      {project && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 print:hidden"
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/72 backdrop-blur-sm"
          />

          {/* Modal Shell */}
          <motion.div
            key="project-modal-shell"
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
            className="relative z-10 flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl will-change-transform"
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 border-b border-[var(--border-hairline)] px-6 py-5 sm:px-8">
              <AnimatePresence mode="wait">
                <motion.div
                  key={project.id}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                  className="min-w-0"
                >
                  <div className="flex flex-wrap items-center gap-2 text-sm text-[var(--text-muted)]">
                    <span>{project.categoryLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{project.year}</span>
                  </div>
                  <h2
                    id="project-modal-title"
                    className="mt-1 font-display text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-[var(--text-primary)]"
                  >
                    {project.title}
                  </h2>
                </motion.div>
              </AnimatePresence>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (!project) return;
                    playClick();
                    const url = `${window.location.origin}${window.location.pathname}?project=${encodeURIComponent(project.id)}`;
                    navigator.clipboard?.writeText(url).catch(() => {});
                    setLinkCopied(true);
                    onShareLink?.(project.id);
                    window.setTimeout(() => setLinkCopied(false), 2000);
                  }}
                  aria-label={t('Salin tautan langsung ke proyek ini', 'Copy direct link to this project')}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer whitespace-nowrap"
                >
                  {linkCopied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={2} />
                      <span className="hidden sm:inline">{t('Tersalin', 'Copied')}</span>
                    </>
                  ) : (
                    <>
                      <Link2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span className="hidden sm:inline">{t('Salin Tautan', 'Copy Link')}</span>
                    </>
                  )}
                </button>

                <motion.button
                  type="button"
                  whileHover={{ rotate: 90, scale: 1.05 }}
                  whileTap={{ scale: 0.92 }}
                  transition={{ duration: 0.18 }}
                  onClick={() => {
                    playClick();
                    onClose();
                  }}
                  aria-label={t('Tutup detail proyek', 'Close project details')}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer shrink-0"
                >
                  <X className="h-5 w-5" strokeWidth={1.75} />
                </motion.button>
              </div>
            </div>

            {/* Modal Tab Switcher */}
            <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border-hairline)] px-6 py-3 sm:px-8">
              <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-[var(--bg-canvas)] p-1 border border-[var(--border-hairline)]">
                {(['ringkasan', 'arsitektur', 'simulasi', 'kolaborasi'] as const).map((tab) => {
                  const isActive = activeTab === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => {
                        playTab();
                        setActiveTab(tab);
                      }}
                      className={`relative inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        isActive
                          ? 'text-[var(--text-primary)]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="modalTabIndicator"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-md bg-[var(--bg-surface)] shadow-xs border border-[var(--border-hairline)]"
                        />
                      )}
                      <span className="relative z-10 inline-flex items-center gap-1.5">
                        {tab === 'ringkasan' && (
                          <>
                            <Layers className="h-3.5 w-3.5" strokeWidth={1.75} />
                            {t('Ringkasan', 'Overview')}
                          </>
                        )}
                        {tab === 'arsitektur' && (
                          <>
                            <GitBranch className="h-3.5 w-3.5" strokeWidth={1.75} />
                            {t('Arsitektur', 'Architecture')}
                          </>
                        )}
                        {tab === 'simulasi' && (
                          <>
                            <Play className="h-3.5 w-3.5" strokeWidth={1.75} />
                            {t('Coba Simulasi', 'Interactive Demo')}
                          </>
                        )}
                        {tab === 'kolaborasi' && (
                          <>
                            <MessageSquare className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.75} />
                            {t('Kolaborasi', 'Collaborate')}
                            {collabCount > 0 && (
                              <span className="ml-0.5 rounded bg-[var(--accent-soft)] px-1.5 py-0.5 font-mono-num text-[10px] leading-none text-[var(--accent)]">
                                {collabCount}
                              </span>
                            )}
                          </>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
              <span className="hidden sm:inline text-xs text-[var(--text-muted)] ml-auto">
                {t('Peran:', 'Role:')} {project.role}
              </span>
            </div>

            {/* Scrollable Modal Body */}
            <div className="flex-1 overflow-y-auto px-6 py-6 sm:px-8">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${project.id}-${activeTab}`}
                  initial={{ opacity: 0, y: 10, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.99 }}
                  transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
                >
                  {activeTab === 'ringkasan' ? (
                    <div className="space-y-6">
                      <div className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] aspect-[16/9]">
                        {!imageError ? (
                          <motion.img
                            initial={{ scale: 1.05 }}
                            animate={{ scale: 1 }}
                            transition={{ duration: 0.55, ease: EASE_OUT_EXPO }}
                            src={project.imageUrl}
                            alt={project.imageAlt}
                            referrerPolicy="no-referrer"
                            onError={() => setImageError(true)}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-[var(--bg-subtle)] text-sm font-medium text-[var(--text-secondary)]">
                            {project.title}
                          </div>
                        )}
                      </div>

                      <p className="text-base leading-relaxed text-[var(--text-primary)]">
                        {project.summary}
                      </p>

                      <div className="grid grid-cols-1 gap-6 border-y border-[var(--border-hairline)] py-5 sm:grid-cols-2">
                        <div>
                          <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                            {t('Tantangan', 'Challenge')}
                          </h3>
                          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                            {project.challenge}
                          </p>
                        </div>
                        <div>
                          <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                            {t('Solusi', 'Solution')}
                          </h3>
                          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                            {project.solution}
                          </p>
                        </div>
                      </div>

                      {project.demoType === 'kasirloka' && (
                        <button
                          type="button"
                          onClick={() => {
                            playTab();
                            setActiveTab('arsitektur');
                          }}
                          className="group flex w-full flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-500/35 bg-teal-500/[0.06] px-4 py-3.5 text-left transition-colors hover:border-teal-500/60 hover:bg-teal-500/[0.1] cursor-pointer"
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <GitBranch
                              className="mt-0.5 h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400"
                              strokeWidth={1.75}
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-[var(--text-primary)]">
                                {t(
                                  'Diagram Arsitektur Multi-Cabang KasirLoka',
                                  'KasirLoka Multi-Branch Architecture Diagram',
                                )}
                              </p>
                              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                                {t(
                                  'Telusuri alur POS cabang, buku besar stok atomik, pemicu isi ulang, dan contoh payload data.',
                                  'Explore branch POS flows, atomic stock ledger, restock triggers, and live payload contracts.',
                                )}
                              </p>
                            </div>
                          </div>
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-teal-600 dark:text-teal-400 whitespace-nowrap shrink-0">
                            {t('Buka Diagram', 'Open Diagram')}
                            <ArrowRight
                              className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                              strokeWidth={1.75}
                            />
                          </span>
                        </button>
                      )}

                      <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
                        <div className="md:col-span-7">
                          <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                            {t('Fitur Utama', 'Key Highlights')}
                          </h3>
                          <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                            {project.highlights.map((item, idx) => (
                              <motion.li
                                key={item}
                                initial={{ opacity: 0, x: -8 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{
                                  duration: 0.25,
                                  delay: 0.05 + idx * 0.06,
                                  ease: EASE_OUT_EXPO,
                                }}
                                className="flex items-start gap-2.5"
                              >
                                <span
                                  aria-hidden="true"
                                  className="mt-2 h-1.5 w-1.5 rounded-full bg-[var(--accent)] shrink-0"
                                />
                                <span>{item}</span>
                              </motion.li>
                            ))}
                          </ul>
                        </div>

                        <div className="md:col-span-5 space-y-5">
                          <div>
                            <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                              {t('Ringkasan Teknis', 'Tech Stack')}
                            </h3>
                            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                              {project.techStack.join(' · ')}
                            </p>
                          </div>

                          <div className="space-y-2 border-t border-[var(--border-hairline)] pt-4">
                            {project.metrics.map((metric) => (
                              <div
                                key={metric.label}
                                className="flex items-center justify-between text-xs"
                              >
                                <span className="text-[var(--text-muted)]">{metric.label}</span>
                                <span className="font-mono-num font-medium text-[var(--text-primary)]">
                                  {metric.value}
                                </span>
                              </div>
                            ))}
                          </div>

                          <div className="space-y-2.5 border-t border-[var(--border-hairline)] pt-4">
                            <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                              {t('Akses Proyek', 'Project Access')}
                            </h3>
                            <div className="flex flex-wrap gap-2">
                              {(() => {
                                if (!project.liveUrl) return null;
                                try {
                                  const parsed = new URL(project.liveUrl);
                                  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
                                    return null;
                                  }
                                  return (
                                    <a
                                      href={parsed.toString()}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      onClick={() => playClick()}
                                      className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
                                    >
                                      <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                                      {t('Buka Live Demo', 'Live Demo')}
                                    </a>
                                  );
                                } catch {
                                  return null;
                                }
                              })() || (
                                <button
                                  type="button"
                                  onClick={() => {
                                    playClick();
                                    onClose();
                                    onRequestProjectAccess?.(project);
                                  }}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)] cursor-pointer"
                                >
                                  <ExternalLink className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.75} />
                                  {t('Minta Akses Live Demo', 'Request Live Demo')}
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => {
                                  playTab();
                                  setActiveTab('simulasi');
                                }}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                              >
                                <Play className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.75} />
                                {t('Coba Simulasi', 'Try Demo')}
                              </button>

                              {onBuildSimilar && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    playClick();
                                    onClose();
                                    onBuildSimilar(project);
                                  }}
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)] cursor-pointer"
                                >
                                  {t('Bangun Proyek Serupa', 'Build Similar')}
                                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : activeTab === 'arsitektur' ? (
                    project.demoType === 'kasirloka' ? (
                      <KasirLokaDiagram />
                    ) : (
                      <ProjectArchitectureBoard project={project} />
                    )
                  ) : activeTab === 'simulasi' ? (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                          {t(
                            'Pratinjau interaktif ini berjalan langsung di peramban untuk memperlihatkan alur utama dari',
                            'This interactive preview runs directly in your browser to demonstrate the core flow of',
                          )}{' '}
                          <strong className="font-medium text-[var(--text-primary)]">
                            {project.title}
                          </strong>
                          .
                        </p>
                        <div
                          role="group"
                          aria-label={t('Ukuran layar pratinjau', 'Preview viewport size')}
                          className="inline-flex items-center gap-0.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5 text-xs shrink-0"
                        >
                          {(
                            [
                              { id: 'desktop', label: 'Desktop', icon: Monitor },
                              { id: 'tablet', label: 'Tablet', icon: Tablet },
                              { id: 'mobile', label: 'Mobile', icon: Smartphone },
                            ] as const
                          ).map(({ id, label, icon: Icon }) => {
                            const active = previewViewport === id;
                            return (
                              <button
                                key={id}
                                type="button"
                                onClick={() => {
                                  playTab();
                                  setPreviewViewport(id);
                                }}
                                aria-pressed={active}
                                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                                  active
                                    ? 'bg-[var(--accent)] text-white'
                                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                                }`}
                              >
                                <Icon className="h-3 w-3" strokeWidth={1.75} />
                                <span className="hidden sm:inline">{label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 p-3 sm:p-4 transition-all duration-300">
                        <div
                          className={`w-full transition-all duration-300 ${
                            previewViewport === 'mobile'
                              ? 'max-w-[390px] rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-2 shadow-md'
                              : previewViewport === 'tablet'
                                ? 'max-w-[640px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-2 shadow-sm'
                                : 'max-w-full'
                          }`}
                        >
                          <ProjectDemoPanel demoType={project.demoType} />
                        </div>
                      </div>
                    </div>
                  ) : collabRoomId ? (
                    <CollaborationPanel
                      roomId={collabRoomId}
                      activeSectionLabel={t('Tab Kolaborasi', 'Collaboration Tab')}
                      sectionOptions={
                        lang === 'en'
                          ? [
                              'Overview & Impact',
                              'Challenge & Solution',
                              'System Architecture',
                              'Interactive Demo',
                            ]
                          : [
                              'Ringkasan & Dampak',
                              'Tantangan & Solusi',
                              'Arsitektur Sistem',
                              'Simulasi Interaktif',
                            ]
                      }
                      onNotify={onShowToast}
                    />
                  ) : null}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Modal Footer: Prev / Conversion CTA / Next */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-6 py-3.5 sm:px-8">
              <motion.button
                type="button"
                whileHover={{ x: -3 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  playTab();
                  onSelectPrev();
                }}
                className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
                {t('Proyek Sebelumnya', 'Previous Project')}
              </motion.button>

              {onBuildSimilar && (
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    onClose();
                    onBuildSimilar(project);
                  }}
                  className="order-3 sm:order-2 inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)] cursor-pointer whitespace-nowrap"
                >
                  {t('Diskusi Proyek Serupa', 'Discuss Similar Project')}
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              )}

              <motion.button
                type="button"
                whileHover={{ x: 3 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  playTab();
                  onSelectNext();
                }}
                className="order-2 sm:order-3 inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] cursor-pointer whitespace-nowrap"
              >
                {t('Proyek Berikutnya', 'Next Project')}
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </motion.button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
