import { useEffect, useState } from 'react';
import { Columns2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { getProjects } from '../data/portfolioData';
import { useLanguage } from '../contexts/LanguageContext';
import { playClick, playTab } from '../utils/sound';

interface CompareProjectsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenProject: (projectId: string) => void;
}

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function CompareProjectsModal({
  isOpen,
  onClose,
  onOpenProject,
}: CompareProjectsModalProps) {
  const { lang, t } = useLanguage();
  const projects = getProjects(lang);
  const [leftId, setLeftId] = useState(projects[0]?.id ?? '');
  const [rightId, setRightId] = useState(projects[1]?.id ?? projects[0]?.id ?? '');

  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  const leftProject = projects.find((p) => p.id === leftId) ?? projects[0];
  const rightProject = projects.find((p) => p.id === rightId) ?? projects[1] ?? projects[0];

  const rows: {
    label: string;
    render: (p: (typeof projects)[number]) => string;
  }[] = [
    { label: t('Kategori', 'Category'), render: (p) => p.categoryLabel },
    { label: t('Tahun', 'Year'), render: (p) => String(p.year) },
    { label: t('Peran', 'Role'), render: (p) => p.role },
    { label: t('Ringkasan', 'Summary'), render: (p) => p.tagline },
    { label: t('Teknologi Utama', 'Tech Stack'), render: (p) => p.techStack.join(' · ') },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={t('Bandingkan dua proyek', 'Compare two projects')}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => {
              playClick();
              onClose();
            }}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.26, ease: EASE_OUT_EXPO }}
            className="relative z-10 flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl will-change-transform"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-4 border-b border-[var(--border-hairline)] px-6 py-4 sm:px-8">
              <div className="flex items-center gap-2.5">
                <Columns2 className="h-4 w-4 text-[var(--accent)]" strokeWidth={1.75} />
                <h2 className="font-display text-xl font-medium text-[var(--text-primary)]">
                  {t('Bandingkan Proyek', 'Compare Projects')}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  playClick();
                  onClose();
                }}
                aria-label={t('Tutup perbandingan', 'Close comparison')}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto px-6 py-6 sm:px-8 space-y-6">
              {/* Selectors */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]">
                    {t('Proyek A', 'Project A')}
                  </label>
                  <select
                    value={leftId}
                    onChange={(e) => {
                      playTab();
                      setLeftId(e.target.value);
                    }}
                    className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-sm font-medium text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  >
                    {projects.map((p) => (
                      <option
                        key={p.id}
                        value={p.id}
                        className="bg-[var(--bg-surface)] text-[var(--text-primary)]"
                      >
                        {p.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]">
                    {t('Proyek B', 'Project B')}
                  </label>
                  <select
                    value={rightId}
                    onChange={(e) => {
                      playTab();
                      setRightId(e.target.value);
                    }}
                    className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-sm font-medium text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  >
                    {projects.map((p) => (
                      <option
                        key={p.id}
                        value={p.id}
                        className="bg-[var(--bg-surface)] text-[var(--text-primary)]"
                      >
                        {p.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Comparison Table */}
              <div className="divide-y divide-[var(--border-hairline)] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/60">
                {rows.map((row) => (
                  <div
                    key={row.label}
                    className="grid grid-cols-1 gap-2 p-4 sm:grid-cols-12 sm:items-start sm:gap-4"
                  >
                    <div className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)] sm:col-span-2">
                      {row.label}
                    </div>
                    <div className="text-sm text-[var(--text-primary)] sm:col-span-5">
                      {row.render(leftProject)}
                    </div>
                    <div className="text-sm text-[var(--text-primary)] sm:col-span-5 border-t border-[var(--border-hairline)] pt-2 sm:border-t-0 sm:border-l sm:pl-4 sm:pt-0">
                      {row.render(rightProject)}
                    </div>
                  </div>
                ))}

                {/* Highlights side by side */}
                <div className="grid grid-cols-1 gap-2 p-4 sm:grid-cols-12 sm:items-start sm:gap-4">
                  <div className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)] sm:col-span-2">
                    {t('Sorotan Utama', 'Highlights')}
                  </div>
                  <ul className="space-y-1.5 text-xs leading-relaxed text-[var(--text-secondary)] sm:col-span-5">
                    {leftProject.highlights.slice(0, 3).map((item) => (
                      <li key={item}>— {item}</li>
                    ))}
                  </ul>
                  <ul className="space-y-1.5 text-xs leading-relaxed text-[var(--text-secondary)] sm:col-span-5 border-t border-[var(--border-hairline)] pt-2 sm:border-t-0 sm:border-l sm:pl-4 sm:pt-0">
                    {rightProject.highlights.slice(0, 3).map((item) => (
                      <li key={item}>— {item}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Quick open buttons */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    onClose();
                    onOpenProject(leftProject.id);
                  }}
                  className="inline-flex items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 py-2.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  {t(`Buka Detail ${leftProject.title}`, `Open ${leftProject.title} Details`)}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    onClose();
                    onOpenProject(rightProject.id);
                  }}
                  className="inline-flex items-center justify-center rounded-lg bg-[var(--accent)] px-4 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)] cursor-pointer"
                >
                  {t(`Buka Detail ${rightProject.title}`, `Open ${rightProject.title} Details`)}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
