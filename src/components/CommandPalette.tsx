import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Bot,
  Calculator,
  Columns2,
  Copy,
  FileText,
  FolderGit2,
  Mail,
  MessageCircle,
  Moon,
  Search,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { DEVELOPER_PROFILE, getProjects } from '../data/portfolioData';
import { getNotes } from './NotesSection';
import { useLanguage } from '../contexts/LanguageContext';
import { playClick, playOpen, playTab } from '../utils/sound';

type GroupKey = 'Navigasi' | 'Proyek' | 'Catatan' | 'Aksi Cepat';

interface CommandItem {
  id: string;
  label: string;
  hint?: string;
  group: GroupKey;
  keywords: string;
  icon: typeof Search;
  onSelect: () => void;
}

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  theme: 'light' | 'dark';
  soundEnabled: boolean;
  onToggleTheme: () => void;
  onToggleSound: () => void;
  onOpenProject: (projectId: string) => void;
  onOpenNote: (noteId: string) => void;
  onOpenAssistant: () => void;
  onOpenCompare: () => void;
  onOpenContact: () => void;
  onOpenResume: () => void;
  onCopyEmail: () => void;
}

export function CommandPalette({
  isOpen,
  onClose,
  theme,
  soundEnabled,
  onToggleTheme,
  onToggleSound,
  onOpenProject,
  onOpenNote,
  onOpenAssistant,
  onOpenCompare,
  onOpenContact,
  onOpenResume,
  onCopyEmail,
}: CommandPaletteProps) {
  const { lang, t } = useLanguage();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const projects = useMemo(() => getProjects(lang), [lang]);
  const notes = useMemo(() => getNotes(lang), [lang]);

  const items: CommandItem[] = useMemo(() => {
    const navigateTo = (id: string) => {
      playTab();
      onClose();
      window.setTimeout(() => {
        const el = document.querySelector(id);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
    };

    const projectItems: CommandItem[] = projects.map((project) => ({
      id: `proj-${project.id}`,
      label: project.title,
      hint: `${project.categoryLabel} · ${project.year}`,
      group: 'Proyek',
      keywords: `${project.title} ${project.categoryLabel} ${project.techStack.join(' ')} ${project.tagline}`,
      icon: FolderGit2,
      onSelect: () => {
        onClose();
        onOpenProject(project.id);
      },
    }));

    return [
      {
        id: 'nav-beranda',
        label: t('Beranda', 'Home'),
        hint: t('Bagian atas & objek 3D', 'Hero & 3D showcase'),
        group: 'Navigasi',
        keywords: 'home beranda atas hero 3d',
        icon: Sparkles,
        onSelect: () => navigateTo('#beranda'),
      },
      {
        id: 'nav-karya',
        label: t('Karya Pilihan', 'Selected Work'),
        hint: t('Daftar proyek & filter', 'Projects & filters'),
        group: 'Navigasi',
        keywords: 'karya proyek portfolio filter work projects',
        icon: FolderGit2,
        onSelect: () => navigateTo('#karya'),
      },
      {
        id: 'nav-testimoni',
        label: t('Testimoni Klien', 'Client Reviews'),
        hint: t('Ulasan & formulir ulasan', 'Shared testimonials & form'),
        group: 'Navigasi',
        keywords: 'testimoni ulasan review klien testimonial',
        icon: MessageCircle,
        onSelect: () => navigateTo('#testimoni'),
      },
      {
        id: 'nav-tentang',
        label: t('Tentang & Proses Kerja', 'About & Process'),
        hint: t('Pendekatan pengembangan', 'Engineering workflow'),
        group: 'Navigasi',
        keywords: 'tentang about proses kerja workflow',
        icon: ArrowRight,
        onSelect: () => navigateTo('#tentang'),
      },
      {
        id: 'nav-keahlian',
        label: t('Keahlian Teknis', 'Technical Skills'),
        hint: t('Teknologi inti & praktik', 'Core stack & practices'),
        group: 'Navigasi',
        keywords: 'keahlian skill stack teknologi',
        icon: ArrowRight,
        onSelect: () => navigateTo('#keahlian'),
      },
      {
        id: 'nav-catatan',
        label: t('Catatan Teknis', 'Engineering Notes'),
        hint: t('Artikel & ruang diskusi', 'Essays & discussion'),
        group: 'Navigasi',
        keywords: 'catatan blog artikel tulisan notes engineering',
        icon: BookOpen,
        onSelect: () => navigateTo('#catatan'),
      },
      {
        id: 'nav-kontak',
        label: t('Kontak & Estimasi Proyek', 'Contact & Project Estimator'),
        hint: t('Pesan cepat & hitung biaya', 'Quick message & budget estimate'),
        group: 'Navigasi',
        keywords: 'kontak contact kalkulator estimasi harga biaya estimator',
        icon: Calculator,
        onSelect: () => navigateTo('#kontak'),
      },
      ...projectItems,
      ...notes.map((note) => ({
        id: `note-${note.id}`,
        label: note.title,
        hint: `${note.categoryLabel} · ${note.readTime}`,
        group: 'Catatan' as const,
        keywords: `catatan artikel ${note.title} ${note.categoryLabel} ${note.excerpt}`,
        icon: BookOpen,
        onSelect: () => {
          playOpen();
          onClose();
          onOpenNote(note.id);
        },
      })),
      {
        id: 'act-ai',
        label: t('Tanya Asisten AI Portofolio', 'Ask Portfolio AI Assistant'),
        hint: t('Tanya proyek, stack, & ketersediaan', 'Ask about projects, stack, & availability'),
        group: 'Aksi Cepat',
        keywords: 'tanya ai asisten chatbot hologram portfolio gemini',
        icon: Bot,
        onSelect: () => {
          playOpen();
          onClose();
          onOpenAssistant();
        },
      },
      {
        id: 'act-compare',
        label: t('Bandingkan Proyek', 'Compare Projects'),
        hint: t('Perbandingan metrik & teknologi', 'Side-by-side metrics & stack'),
        group: 'Aksi Cepat',
        keywords: 'bandingkan compare matriks perbandingan proyek',
        icon: Columns2,
        onSelect: () => {
          playOpen();
          onClose();
          onOpenCompare();
        },
      },
      {
        id: 'act-resume',
        label: t('Lihat & Cetak CV (PDF)', 'View & Print CV (PDF)'),
        hint: t('Ringkasan profil & proyek', 'Profile & project summary'),
        group: 'Aksi Cepat',
        keywords: 'cv resume pdf cetak download unduh',
        icon: FileText,
        onSelect: () => {
          playOpen();
          onClose();
          onOpenResume();
        },
      },
      {
        id: 'act-contact',
        label: t('Kirim Pesan ke Irsya', 'Send a Message to Irsya'),
        hint: t('Gulir ke Kontak & Estimator', 'Jump to Contact & Estimator'),
        group: 'Aksi Cepat',
        keywords: 'pesan kontak email whatsapp message hubungi',
        icon: Mail,
        onSelect: () => {
          playTab();
          onClose();
          onOpenContact();
        },
      },
      {
        id: 'act-copy-email',
        label: t('Salin Alamat Email', 'Copy Email Address'),
        hint: DEVELOPER_PROFILE.email,
        group: 'Aksi Cepat',
        keywords: 'salin copy email gmail',
        icon: Copy,
        onSelect: () => {
          onCopyEmail();
          onClose();
        },
      },
      {
        id: 'act-theme',
        label:
          theme === 'dark'
            ? t('Ubah ke Mode Terang', 'Switch to Light Mode')
            : t('Ubah ke Mode Gelap', 'Switch to Dark Mode'),
        hint: t(
          `Saat ini: ${theme === 'dark' ? 'Gelap' : 'Terang'}`,
          `Current: ${theme === 'dark' ? 'Dark' : 'Light'}`,
        ),
        group: 'Aksi Cepat',
        keywords: 'tema theme terang gelap light dark mode',
        icon: theme === 'dark' ? Sun : Moon,
        onSelect: () => {
          playTab();
          onToggleTheme();
          onClose();
        },
      },
      {
        id: 'act-sound',
        label: soundEnabled
          ? t('Bisukan Efek Suara', 'Mute Sound Effects')
          : t('Aktifkan Efek Suara', 'Enable Sound Effects'),
        hint: t(
          `Saat ini: ${soundEnabled ? 'Aktif' : 'Bisu'}`,
          `Current: ${soundEnabled ? 'On' : 'Muted'}`,
        ),
        group: 'Aksi Cepat',
        keywords: 'suara audio sound mute bisu',
        icon: soundEnabled ? VolumeX : Volume2,
        onSelect: () => {
          onToggleSound();
          onClose();
        },
      },
    ];
  }, [
    projects,
    notes,
    t,
    theme,
    soundEnabled,
    onClose,
    onOpenProject,
    onOpenNote,
    onOpenAssistant,
    onOpenCompare,
    onOpenContact,
    onOpenResume,
    onCopyEmail,
    onToggleTheme,
    onToggleSound,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q),
    );
  }, [items, query]);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        playClick();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (filtered.length > 0 ? (prev + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          filtered.length > 0 ? (prev - 1 + filtered.length) % filtered.length : 0,
        );
      } else if (e.key === 'Enter' && filtered[activeIndex]) {
        e.preventDefault();
        filtered[activeIndex].onSelect();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, filtered, activeIndex, onClose]);

  const groups: Array<{ key: GroupKey; label: string }> = [
    { key: 'Aksi Cepat', label: t('Aksi Cepat', 'Quick Actions') },
    { key: 'Proyek', label: t('Proyek', 'Projects') },
    { key: 'Catatan', label: t('Catatan Teknis', 'Engineering Notes') },
    { key: 'Navigasi', label: t('Navigasi', 'Navigation') },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]"
          role="dialog"
          aria-modal="true"
          aria-label={t('Menu perintah cepat', 'Quick command menu')}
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
            className="fixed inset-0 bg-black/55 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.965 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.975 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl will-change-transform"
          >
            <div className="flex items-center gap-3 border-b border-[var(--border-hairline)] px-4 py-3.5">
              <Search className="h-4 w-4 text-[var(--text-muted)] shrink-0" strokeWidth={1.75} />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t(
                  'Cari proyek, artikel catatan, atau aksi cepat...',
                  'Search projects, notes, or quick actions...',
                )}
                className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  playClick();
                  onClose();
                }}
                aria-label={t('Tutup pencarian cepat', 'Close quick search')}
                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-hairline)] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            </div>

            <div className="max-h-[58vh] overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <div className="py-10 text-center text-sm text-[var(--text-muted)]">
                  {t(
                    `Tidak ada hasil untuk “${query}”.`,
                    `No results for “${query}”.`,
                  )}
                </div>
              ) : (
                groups.map(({ key, label }) => {
                  const groupItems = filtered.filter((i) => i.group === key);
                  if (groupItems.length === 0) return null;
                  return (
                    <div key={key} className="mb-2 last:mb-0">
                      <p className="px-3 pb-1 pt-2 text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                        {label}
                      </p>
                      {groupItems.map((item) => {
                        const globalIdx = filtered.findIndex((f) => f.id === item.id);
                        const isSelected = globalIdx === activeIndex;
                        const Icon = item.icon;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onMouseEnter={() => setActiveIndex(globalIdx)}
                            onClick={item.onSelect}
                            className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-[var(--accent)] text-white'
                                : 'text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                            }`}
                          >
                            <span className="flex items-center gap-3 min-w-0">
                              <Icon
                                className={`h-4 w-4 shrink-0 ${
                                  isSelected ? 'text-white' : 'text-[var(--text-muted)]'
                                }`}
                                strokeWidth={1.75}
                              />
                              <span className="truncate text-sm font-medium">{item.label}</span>
                            </span>
                            {item.hint && (
                              <span
                                className={`hidden sm:inline shrink-0 text-xs ${
                                  isSelected ? 'text-white/80' : 'text-[var(--text-muted)]'
                                }`}
                              >
                                {item.hint}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  );
                })
              )}
            </div>

            <div className="flex items-center justify-between border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)]/60 px-4 py-2 text-[11px] text-[var(--text-muted)]">
              <div className="flex items-center gap-3">
                <span>↑↓ {t('navigasi', 'navigate')}</span>
                <span>↵ {t('pilih', 'select')}</span>
              </div>
              <span>ESC {t('tutup', 'close')}</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
