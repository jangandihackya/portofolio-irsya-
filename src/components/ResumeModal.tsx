import { useEffect } from 'react';
import { Copy, Mail, MessageCircle, Printer, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  getDeveloperProfile,
  getProcessSteps,
  getProjects,
  getSkillGroups,
} from '../data/portfolioData';
import { useLanguage } from '../contexts/LanguageContext';
import { playClick, playSuccess } from '../utils/sound';

interface ResumeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onShowToast: (message: string, type?: 'success' | 'info') => void;
}

export function ResumeModal({ isOpen, onClose, onShowToast }: ResumeModalProps) {
  const { lang, t } = useLanguage();
  const profile = getDeveloperProfile(lang);
  const projects = getProjects(lang);
  const skillGroups = getSkillGroups(lang);
  const processSteps = getProcessSteps(lang);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        playClick();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const handlePrint = () => {
    playSuccess();
    onShowToast(
      t('Membuka pratinjau cetak / simpan sebagai PDF.', 'Opening print preview / Save as PDF.'),
      'info',
    );
    window.setTimeout(() => {
      window.print();
    }, 150);
  };

  const handleCopySummary = () => {
    const text = [
      `${profile.fullName} — ${profile.role}`,
      `Email: ${profile.email}`,
      `WhatsApp: ${profile.whatsappDisplay}`,
      `${t('Lokasi', 'Location')}: ${profile.location}`,
      '',
      t('Fokus Kerja:', 'Core Focus:'),
      ...profile.focusAreas.map((area) => `- ${area}`),
      '',
      t('Bahasa:', 'Languages:'),
      ...profile.languages.map((item) => `- ${item.name} (${item.level})`),
      '',
      t('Proyek Utama:', 'Selected Projects:'),
      ...projects.map((p) => `- ${p.title} (${p.year}): ${p.tagline}`),
      '',
      t('Alur Kolaborasi:', 'Collaboration:'),
      profile.collaborationSummary,
    ].join('\n');

    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        playSuccess();
        onShowToast(
          t('Ringkasan profil disalin ke papan klip.', 'Profile summary copied to clipboard.'),
          'success',
        );
      });
    } else {
      playClick();
      onShowToast(t('Tidak dapat menyalin secara otomatis.', 'Unable to copy automatically.'), 'info');
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 print:static print:inset-auto print:block print:p-0"
          role="dialog"
          aria-modal="true"
          aria-label={t('Ringkasan CV Irsya Wahyudi Rangkuti', 'Resume Summary — Irsya Wahyudi Rangkuti')}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => {
              playClick();
              onClose();
            }}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs print:hidden"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl print:static print:max-h-none print:max-w-none print:w-full print:overflow-visible print:rounded-none print:border-0 print:bg-white print:text-zinc-900 print:shadow-none will-change-transform"
          >
            {/* Header bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 px-6 py-4 print:hidden">
              <div>
                <h2 className="font-display text-lg font-medium text-[var(--text-primary)]">
                  {t('Ringkasan Profil & CV', 'Profile & Resume Summary')}
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  {t(
                    'Data proyek terverifikasi — siap cetak atau simpan sebagai PDF.',
                    'Verified project profile — ready to print or save as PDF.',
                  )}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                  {t('Salin Teks', 'Copy Text')}
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)] cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" strokeWidth={1.75} />
                  {t('Cetak / PDF', 'Print / PDF')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    onClose();
                  }}
                  aria-label={t('Tutup pratinjau CV', 'Close resume preview')}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  <X className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </div>
            </div>

            {/* Printable Resume Body */}
            <div className="overflow-y-auto px-6 py-7 sm:px-9 sm:py-8 space-y-7 text-[var(--text-primary)] print:overflow-visible print:p-0 print:space-y-6">
              <header className="border-b border-[var(--border-hairline)] pb-6 print:pb-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h1 className="font-display text-3xl font-medium tracking-[-0.02em]">
                      {profile.fullName}
                    </h1>
                    <p className="mt-1 text-base font-medium text-[var(--accent)]">{profile.role}</p>
                  </div>
                  <span className="text-xs text-[var(--text-muted)]">{profile.location}</span>
                </div>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">
                  {profile.bio}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[var(--text-secondary)]">
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.75} />
                    {profile.email}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MessageCircle
                      className="h-3.5 w-3.5 text-[var(--text-muted)]"
                      strokeWidth={1.75}
                    />
                    {profile.whatsappDisplay}
                  </span>
                </div>
              </header>

              {/* Focus Areas, Languages & Collaboration */}
              <section className="grid grid-cols-1 gap-5 border-b border-[var(--border-hairline)] pb-6 sm:grid-cols-12 print:grid-cols-12 print:break-inside-avoid print:pb-4">
                <div className="sm:col-span-6 print:col-span-6">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    {t('Fokus Kerja Utama', 'Core Focus Areas')}
                  </h3>
                  <ul className="mt-2.5 space-y-1.5 text-sm text-[var(--text-secondary)]">
                    {profile.focusAreas.map((area) => (
                      <li key={area} className="flex items-start gap-2">
                        <span
                          aria-hidden="true"
                          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]"
                        />
                        <span>{area}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="sm:col-span-6 print:col-span-6 space-y-4">
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      {t('Bahasa', 'Languages')}
                    </h3>
                    <div className="mt-2 space-y-1.5 text-xs">
                      {profile.languages.map((item) => (
                        <div key={item.name} className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="font-medium text-[var(--text-primary)]">{item.name}</span>
                          <span className="text-[var(--text-muted)]">{item.level}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="border-t border-[var(--border-hairline)] pt-3">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      {t('Ketersediaan & Kolaborasi', 'Availability & Workflow')}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {profile.collaborationSummary}
                    </p>
                  </div>
                </div>
              </section>

              {/* Selected Projects */}
              <section>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  {t('Proyek Utama', 'Selected Projects')}
                </h3>
                <div className="mt-3 space-y-4 print:space-y-3">
                  {projects.map((project) => (
                    <div
                      key={project.id}
                      className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/50 p-4 print:break-inside-avoid print:bg-white"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h4 className="font-display text-lg font-medium">{project.title}</h4>
                        <span className="text-xs text-[var(--text-muted)] tabular-nums">
                          {project.categoryLabel} · {project.year}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                        {project.summary}
                      </p>
                      <p className="mt-2.5 text-xs text-[var(--text-muted)]">
                        {t('Teknologi', 'Tech stack')}: {project.techStack.join(' · ')}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Core Skills */}
              <section className="print:break-inside-avoid">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  {t('Keahlian Teknis', 'Technical Skills')}
                </h3>
                <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 print:grid-cols-2 print:gap-3">
                  {skillGroups.map((group) => (
                    <div
                      key={group.id}
                      className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/50 p-4 print:break-inside-avoid print:bg-white"
                    >
                      <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                        {group.group}
                      </h4>
                      <ul className="mt-2 space-y-1 text-xs text-[var(--text-secondary)]">
                        {group.items.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>

              {/* Process Overview */}
              <section className="print:break-inside-avoid">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  {t('Alur Pengerjaan', 'Engineering Workflow')}
                </h3>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 print:grid-cols-2">
                  {processSteps.map((step) => (
                    <div key={step.title} className="text-sm print:break-inside-avoid">
                      <p className="font-medium text-[var(--text-primary)]">{step.title}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {step.description}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
