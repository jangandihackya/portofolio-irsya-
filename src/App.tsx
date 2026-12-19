/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  type PointerEvent,
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Calculator,
  CalendarCheck,
  AlignJustify,
  ArrowUpRight,
  Box,
  Check,
  ChevronDown,
  Clock,
  Columns2,
  Copy,
  Image as ImageIcon,
  Inbox,
  LayoutGrid,
  List,
  MessageSquare,
  Moon,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  AnimatePresence,
  LayoutGroup,
  MotionConfig,
  motion,
  useMotionTemplate,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import {
  PROJECTS,
  SKILL_GROUPS,
  getDeveloperProfile,
  getFilterOptions,
  getMarqueeItems,
  getProcessSteps,
  getProjects,
  getSkillGroups,
  getTechFilterOptions,
  type ProjectCategory,
  type ProjectItem,
  type TechFilter,
} from './data/portfolioData';
import { Navbar } from './components/Navbar';
import { ProjectModal } from './components/ProjectModal';
import { SpotlightTiltCard } from './components/SpotlightTiltCard';
import { AnimatedCounter } from './components/AnimatedCounter';
import { ScrollReveal, ScrollStagger, ScrollStaggerItem } from './components/ScrollReveal';
import { HeroCanvasBackground } from './components/HeroCanvasBackground';
import { TypingRoleText } from './components/TypingRoleText';
import { CustomCursor } from './components/CustomCursor';
import { getNotes, NotesSection } from './components/NotesSection';
import { ProjectEstimator } from './components/ProjectEstimator';
import { TestimonialSection } from './components/TestimonialSection';
import { CommandPalette } from './components/CommandPalette';
import { ResumeModal } from './components/ResumeModal';
import { QuickContactForm } from './components/QuickContactForm';
import { CollaborationFaq } from './components/CollaborationFaq';
import { CompareProjectsModal } from './components/CompareProjectsModal';
import { LocalClockBadge } from './components/LocalClockBadge';
import { BackToTopButton } from './components/BackToTopButton';
import { AdminInboxModal } from './components/AdminInboxModal';
import { HologramAssistantPanel } from './components/HologramAssistantPanel';
import { Toast, type ToastData } from './components/Toast';

const HeroStudio3D = lazy(() =>
  import('./components/HeroStudio3D').then((mod) => ({ default: mod.HeroStudio3D })),
);
import { useCollab } from './contexts/CollabContext';
import { useLanguage } from './contexts/LanguageContext';
import { ADMIN_EMAIL } from './lib/firebase';
import {
  isSoundEnabled,
  playClick,
  playOpen,
  playSuccess,
  playTab,
  setSoundEnabledPreference,
} from './utils/sound';

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    if (typeof window === 'undefined') return 'dark';
    const saved = window.localStorage.getItem('irsya_portfolio_theme');
    return saved === 'light' ? 'light' : 'dark';
  });
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => isSoundEnabled());
  const [activeFilter, setActiveFilter] = useState<ProjectCategory>('semua');
  const [activeTech, setActiveTech] = useState<TechFilter>('semua');
  const [viewMode, setViewMode] = useState<'grid' | 'list' | 'compact'>('grid');
  const [expandedStep, setExpandedStep] = useState<string>('01');
  const [activeSkillId, setActiveSkillId] = useState<string>(SKILL_GROUPS[0].id);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const { lang, t } = useLanguage();
  const profile = useMemo(() => getDeveloperProfile(lang), [lang]);
  const localizedProjects = useMemo(() => getProjects(lang), [lang]);
  const filterOptions = useMemo(() => getFilterOptions(lang), [lang]);
  const techFilterOptions = useMemo(() => getTechFilterOptions(lang), [lang]);
  const processSteps = useMemo(() => getProcessSteps(lang), [lang]);
  const skillGroups = useMemo(() => getSkillGroups(lang), [lang]);
  const marqueeItems = useMemo(() => getMarqueeItems(lang), [lang]);

  const [contactTab, setContactTab] = useState<'message' | 'estimator'>('message');
  const [prefilledEstimate, setPrefilledEstimate] = useState<{
    message: string;
    type: string;
    nonce: number;
  } | null>(null);
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [isResumeOpen, setIsResumeOpen] = useState(false);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [isInboxOpen, setIsInboxOpen] = useState(false);
  const { user, authReady } = useCollab();
  const isVerifiedAdmin = Boolean(
    authReady && user && user.emailVerified && user.email === ADMIN_EMAIL,
  );
  const [toast, setToast] = useState<ToastData | null>(null);
  const [emailCopied, setEmailCopied] = useState(false);
  const [heroMediaMode, setHeroMediaMode] = useState<'3d' | 'photo'>('3d');
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [isHologramMsgOpen, setIsHologramMsgOpen] = useState(false);
  const [hologramMsgIndex, setHologramMsgIndex] = useState(0);
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
  const hologramAreaRef = useRef<HTMLDivElement | null>(null);
  const hologramInteractedRef = useRef(false);
  const toastTimerRef = useRef<number | null>(null);

  // Scroll-linked parallax for hero visual
  const heroRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress: heroScrollProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroImageY = useTransform(heroScrollProgress, [0, 1], ['0%', '12%']);
  const heroImageScale = useTransform(heroScrollProgress, [0, 1], [1, 1.07]);

  // Subtle scroll-linked parallax for About workspace visual
  const aboutImgRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress: aboutImgProgress } = useScroll({
    target: aboutImgRef,
    offset: ['start end', 'end start'],
  });
  const aboutImgY = useTransform(aboutImgProgress, [0, 1], ['-4%', '4%']);
  const aboutImgScale = useTransform(aboutImgProgress, [0, 1], [1.05, 1]);

  // Ambient cursor glow inside hero dot grid
  const heroMouseX = useMotionValue(500);
  const heroMouseY = useMotionValue(240);
  const smoothHeroX = useSpring(heroMouseX, { stiffness: 120, damping: 24 });
  const smoothHeroY = useSpring(heroMouseY, { stiffness: 120, damping: 24 });
  const heroSpotlight = useMotionTemplate`radial-gradient(520px circle at ${smoothHeroX}px ${smoothHeroY}px, rgba(59, 130, 246, 0.12), transparent 65%)`;
  const hologramOffsetX = useTransform(smoothHeroX, [0, 1200], [10, -10]);
  const hologramOffsetY = useTransform(smoothHeroY, [0, 600], [6, -6]);

  const handleHeroPointerMove = (event: PointerEvent<HTMLElement>) => {
    const el = heroRef.current;
    if (!el || event.pointerType === 'touch') return;
    const rect = el.getBoundingClientRect();
    heroMouseX.set(event.clientX - rect.left);
    heroMouseY.set(event.clientY - rect.top);
  };

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('irsya_portfolio_theme', theme);
    } catch {
      // Ignore storage errors in private browsing
    }
  }, [theme]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((message: string, type: 'success' | 'info' = 'success') => {
    setToast({ message, type });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2600);
  }, []);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      setSoundEnabledPreference(next);
      if (next) {
        playClick();
      }
      showToast(
        next
          ? t('Efek suara diaktifkan.', 'Sound effects enabled.')
          : t('Efek suara dibisukan.', 'Sound effects muted.'),
        'info',
      );
      return next;
    });
  }, [showToast, t]);

  const scrollToContact = useCallback(
    (prefill?: { message: string; type: string }) => {
      playTab();
      setContactTab('message');
      if (prefill) {
        setPrefilledEstimate({ ...prefill, nonce: Date.now() });
      }
      window.setTimeout(() => {
        document.getElementById('kontak')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        window.setTimeout(() => {
          document.getElementById('quick-contact-name')?.focus({ preventScroll: true });
        }, 420);
      }, 40);
    },
    [],
  );

  const handleOpenProjectModal = useCallback((projectId: string) => {
    playOpen();
    setSelectedProjectId(projectId);
  }, []);

  const handleOpenNoteModal = useCallback((noteId: string) => {
    playOpen();
    setSelectedNoteId(noteId);
    window.setTimeout(() => {
      document.getElementById('catatan')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  }, []);

  // Read ?project= and ?note= deep-links on initial load
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const linkedProjectId = params.get('project');
    const linkedNoteId = params.get('note');
    if (linkedProjectId && PROJECTS.some((p) => p.id === linkedProjectId)) {
      setSelectedProjectId(linkedProjectId);
    } else if (linkedNoteId && getNotes('id').some((n) => n.id === linkedNoteId)) {
      setSelectedNoteId(linkedNoteId);
    }
  }, []);

  // Sync ?project= and ?note= URL params when modals open/close
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (selectedProjectId) {
      url.searchParams.set('project', selectedProjectId);
    } else {
      url.searchParams.delete('project');
    }
    if (selectedNoteId) {
      url.searchParams.set('note', selectedNoteId);
    } else {
      url.searchParams.delete('note');
    }
    window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
  }, [selectedProjectId, selectedNoteId]);

  // Auto-open hologram greeting bubble once after hero entrance settles
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (!hologramInteractedRef.current) {
        setIsHologramMsgOpen(true);
      }
    }, 900);
    return () => window.clearTimeout(timer);
  }, []);

  // Close hologram message pop-up on outside click or Escape
  useEffect(() => {
    if (!isHologramMsgOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (hologramAreaRef.current && !hologramAreaRef.current.contains(e.target as Node)) {
        setIsHologramMsgOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsHologramMsgOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isHologramMsgOpen]);

  // Global keyboard shortcut for Command Palette (Ctrl+K / Cmd+K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandOpen((prev) => {
          const next = !prev;
          if (next) playOpen();
          else playClick();
          return next;
        });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleCopyEmail = useCallback(() => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(profile.email)
        .then(() => {
          playSuccess();
          setEmailCopied(true);
          showToast(
            t('Alamat email disalin ke papan klip.', 'Email address copied to clipboard.'),
            'success',
          );
          window.setTimeout(() => setEmailCopied(false), 2000);
        })
        .catch(() => {
          playClick();
          showToast(`Email: ${profile.email}`, 'info');
        });
    } else {
      playClick();
      showToast(`Email: ${profile.email}`, 'info');
    }
  }, [profile.email, showToast, t]);

  const filteredProjects = useMemo(() => {
    return localizedProjects.filter((project) => {
      const matchCategory = activeFilter === 'semua' || project.category === activeFilter;
      const matchTech = activeTech === 'semua' || project.techTags.includes(activeTech);
      return matchCategory && matchTech;
    });
  }, [localizedProjects, activeFilter, activeTech]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const option of filterOptions) {
      counts[option.id] = localizedProjects.filter((project) => {
        const matchCategory = option.id === 'semua' || project.category === option.id;
        const matchTech = activeTech === 'semua' || project.techTags.includes(activeTech);
        return matchCategory && matchTech;
      }).length;
    }
    return counts;
  }, [filterOptions, localizedProjects, activeTech]);

  const selectedProject: ProjectItem | null = useMemo(() => {
    if (!selectedProjectId) return null;
    return localizedProjects.find((p) => p.id === selectedProjectId) ?? null;
  }, [localizedProjects, selectedProjectId]);

  const hologramMessages = useMemo(
    () => [
      t(
        'Halo! Punya ide web yang mau dibangun bareng?',
        'Hi! Got a web project you want to build together?',
      ),
      t(
        'Semua proyek di bawah bisa dicoba simulasinya.',
        'Every project below has a live interactive demo.',
      ),
      t(
        'Cek tab Estimasi Biaya atau kirim pesan di bawah.',
        'Check the Cost Estimator tab or message me below.',
      ),
    ],
    [t],
  );

  const handleToggleHologramMsg = useCallback(() => {
    hologramInteractedRef.current = true;
    setIsHologramMsgOpen((prev) => {
      const next = !prev;
      if (next) {
        playOpen();
        setHologramMsgIndex((idx) => (idx + 1) % hologramMessages.length);
      } else {
        playClick();
      }
      return next;
    });
  }, [hologramMessages.length]);

  const activeSkillGroup = useMemo(() => {
    return skillGroups.find((g) => g.id === activeSkillId) ?? skillGroups[0];
  }, [skillGroups, activeSkillId]);

  const handleSelectPrevProject = useCallback(() => {
    if (!selectedProjectId) return;
    const idx = localizedProjects.findIndex((p) => p.id === selectedProjectId);
    const prevIdx = (idx - 1 + localizedProjects.length) % localizedProjects.length;
    setSelectedProjectId(localizedProjects[prevIdx].id);
  }, [localizedProjects, selectedProjectId]);

  const handleSelectNextProject = useCallback(() => {
    if (!selectedProjectId) return;
    const idx = localizedProjects.findIndex((p) => p.id === selectedProjectId);
    const nextIdx = (idx + 1) % localizedProjects.length;
    setSelectedProjectId(localizedProjects[nextIdx].id);
  }, [localizedProjects, selectedProjectId]);

  const markImageBroken = (key: string) => {
    setBrokenImages((prev) => ({ ...prev, [key]: true }));
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] transition-colors duration-200">
        <CustomCursor />
        <Navbar
          onOpenContact={() => scrollToContact()}
          onOpenCommandPalette={() => setIsCommandOpen(true)}
          onOpenResume={() => setIsResumeOpen(true)}
          onOpenAssistant={() => {
            setIsHologramMsgOpen(false);
            setIsAssistantOpen(true);
          }}
        />

        <motion.main
          animate={
            selectedProject ||
            isCommandOpen ||
            isResumeOpen ||
            isCompareOpen ||
            isInboxOpen
              ? { scale: 0.985, opacity: 0.9 }
              : { scale: 1, opacity: 1 }
          }
          transition={{ duration: 0.32, ease: EASE_OUT_EXPO }}
          className="origin-top will-change-transform print:hidden"
        >
          {/* 1. HERO SPLIT-SCREEN WITH DOT-GRID SPOTLIGHT & PARALLAX */}
          <section
            ref={heroRef}
            id="beranda"
            onPointerMove={handleHeroPointerMove}
            className="relative overflow-hidden"
          >
            <div
              aria-hidden="true"
              className="bg-dot-grid pointer-events-none absolute inset-0 opacity-60"
            />
            <HeroCanvasBackground theme={theme} mode="constellation" />
            <motion.div
              aria-hidden="true"
              style={{ background: heroSpotlight }}
              className="pointer-events-none absolute inset-0"
            />

            <div className="relative z-10 mx-auto max-w-6xl px-6 pb-12 pt-12 md:px-10 md:pb-16 md:pt-14">
              <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
                <div
                  ref={hologramAreaRef}
                  className="relative flex flex-col justify-between lg:col-span-6"
                >
                  {/* Interactive extracted semi-hologram silhouette integrated behind Hero text */}
                  {!brokenImages['hero-avatar'] && (
                    <motion.div
                      style={{ x: hologramOffsetX, y: hologramOffsetY }}
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.85, delay: 0.18, ease: EASE_OUT_EXPO }}
                      className="pointer-events-none select-none absolute -right-4 sm:-right-2 lg:-right-3 -bottom-4 z-10 h-[295px] sm:h-[345px] lg:h-[400px] w-auto will-change-transform"
                    >
                      <motion.button
                        type="button"
                        onClick={handleToggleHologramMsg}
                        aria-expanded={isHologramMsgOpen}
                        aria-label={t('Buka pesan sapaan dari Irsya', 'Open greeting message from Irsya')}
                        whileHover={{ scale: 1.03, y: -3 }}
                        whileTap={{ scale: 0.98 }}
                        animate={{ y: [0, -5, 0] }}
                        transition={{
                          y: { duration: 5.2, repeat: Infinity, ease: 'easeInOut' },
                          scale: { type: 'spring', stiffness: 360, damping: 24 },
                        }}
                        className="pointer-events-auto relative h-full w-auto cursor-pointer rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                      >
                        <img
                          src="/assets/avatar-hologram.webp"
                          alt={t('Hologram interaktif Irsya Wahyudi', 'Interactive hologram of Irsya Wahyudi')}
                          referrerPolicy="no-referrer"
                          onError={() => markImageBroken('hero-avatar')}
                          style={{
                            WebkitMaskImage:
                              'linear-gradient(to top, transparent 0%, rgba(0,0,0,0.9) 18%, #000 92%)',
                            maskImage:
                              'linear-gradient(to top, transparent 0%, rgba(0,0,0,0.9) 18%, #000 92%)',
                          }}
                          className="h-full w-auto object-contain opacity-[0.34] transition-opacity duration-200 hover:opacity-[0.5] dark:opacity-[0.52] dark:hover:opacity-[0.72] dark:mix-blend-screen drop-shadow-[0_0_20px_rgba(37,99,235,0.24)] dark:drop-shadow-[0_0_26px_rgba(56,189,248,0.38)]"
                        />
                      </motion.button>
                    </motion.div>
                  )}

                  {/* Chat Speech-Bubble Pop-up raised above headline & beside hologram head */}
                  <AnimatePresence>
                    {isHologramMsgOpen && (
                      <motion.div
                        role="dialog"
                        aria-label={t('Pesan singkat dari Irsya', 'Quick note from Irsya')}
                        initial={{ opacity: 0, scale: 0.88, x: 8, y: 4 }}
                        animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9, x: 6, y: 3 }}
                        transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                        className="pointer-events-auto absolute -top-9 right-1 sm:-top-8 sm:right-[156px] lg:-top-9 lg:right-[172px] z-30 w-[min(184px,calc(100%-0.5rem))] sm:w-[186px] lg:w-[192px] origin-bottom-right sm:origin-bottom-right rounded-xl rounded-br-xs sm:rounded-br-xl border border-[var(--accent)]/45 bg-[var(--bg-surface)] px-2.5 py-1.5 shadow-[0_10px_24px_-8px_rgba(15,23,42,0.25)] dark:shadow-[0_12px_28px_-8px_rgba(0,0,0,0.6)]"
                      >
                        {/* Speech-bubble pointer tail pointing toward hologram head */}
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute -bottom-[5px] right-12 h-2.5 w-2.5 rotate-45 border-r border-b border-[var(--accent)]/45 bg-[var(--bg-surface)] sm:bottom-3 sm:-right-[5px] sm:border-t sm:border-b-0"
                        />

                        <div className="flex items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1">
                            <span
                              aria-hidden="true"
                              className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]"
                            />
                            <span className="text-[10px] font-semibold tracking-tight text-[var(--text-primary)]">
                              Irsya
                            </span>
                            <span className="font-mono text-[9px] text-[var(--text-muted)]">
                              {hologramMsgIndex + 1}/{hologramMessages.length}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              hologramInteractedRef.current = true;
                              playClick();
                              setIsHologramMsgOpen(false);
                            }}
                            aria-label={t('Tutup pesan', 'Close message')}
                            className="inline-flex h-4 w-4 items-center justify-center rounded-full text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                          >
                            <X className="h-2.5 w-2.5" strokeWidth={1.75} />
                          </button>
                        </div>

                        <p className="mt-1 text-[10.5px] leading-[1.35] text-[var(--text-secondary)]">
                          {hologramMessages[hologramMsgIndex]}
                        </p>

                        <div className="mt-1.5 flex items-center justify-between gap-1.5">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                hologramInteractedRef.current = true;
                                playTab();
                                setHologramMsgIndex((idx) => (idx + 1) % hologramMessages.length);
                              }}
                              className="text-[10px] font-medium text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors cursor-pointer"
                            >
                              {t('Lainnya', 'Next')}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                hologramInteractedRef.current = true;
                                playOpen();
                                setIsHologramMsgOpen(false);
                                setIsAssistantOpen(true);
                              }}
                              className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[var(--accent)] hover:underline cursor-pointer"
                            >
                              <Sparkles className="h-2.5 w-2.5" strokeWidth={1.75} />
                              {t('Tanya AI', 'Ask AI')}
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              hologramInteractedRef.current = true;
                              setIsHologramMsgOpen(false);
                              scrollToContact();
                            }}
                            className="inline-flex items-center gap-0.5 rounded-full bg-[var(--accent)] px-2 py-0.5 text-[10px] font-medium text-white transition-colors hover:bg-[var(--accent-hover)] cursor-pointer"
                          >
                            {t('Diskusi', 'Let’s talk')}
                            <ArrowUpRight className="h-2.5 w-2.5" strokeWidth={1.75} />
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="relative z-20 pointer-events-none">
                    <motion.button
                      type="button"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                      transition={{ duration: 0.4, ease: EASE_OUT_EXPO }}
                      onClick={() => scrollToContact()}
                      className="pointer-events-auto animate-availability-float inline-flex items-center gap-2.5 rounded-full border border-[var(--accent)]/35 bg-[var(--bg-surface)]/90 px-3.5 py-1.5 text-sm font-medium text-[var(--text-primary)] backdrop-blur-xs transition-colors hover:border-[var(--accent)]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
                    >
                      <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                      </span>
                      <span>{t('Tersedia untuk kolaborasi', 'Available for collaboration')}</span>
                    </motion.button>

                    <motion.p
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4, delay: 0.04, ease: EASE_OUT_EXPO }}
                      className="mt-4 flex flex-wrap items-center gap-x-2 text-sm font-medium text-[var(--text-muted)]"
                    >
                      <TypingRoleText
                        phrases={[
                          'Web Developer',
                          'Frontend Engineer',
                          t('Perancang Antarmuka Interaktif', 'Interactive UI Designer'),
                          t('Pengembang Produk AI', 'AI Product Developer'),
                        ]}
                        className="text-[var(--text-primary)]"
                      />
                      <span aria-hidden="true">·</span>
                      <span>{profile.location}</span>
                    </motion.p>

                    <div className="mt-3 overflow-hidden">
                      <motion.h1
                        initial={{ opacity: 0, y: '100%' }}
                        animate={{ opacity: 1, y: '0%' }}
                        transition={{ duration: 0.65, delay: 0.08, ease: EASE_OUT_EXPO }}
                        className="font-display text-[clamp(2.6rem,5vw,4.25rem)] font-medium leading-[1.06] tracking-[-0.025em] text-[var(--text-primary)] [text-wrap:balance]"
                      >
                        {profile.fullName}
                      </motion.h1>
                    </div>

                    <motion.p
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.55, delay: 0.22, ease: EASE_OUT_EXPO }}
                      className="mt-5 max-w-xl text-base leading-[1.7] text-[var(--text-secondary)]"
                    >
                      {profile.bio}
                    </motion.p>
                  </div>

                  <motion.div
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, delay: 0.34, ease: EASE_OUT_EXPO }}
                    className="pointer-events-none relative z-20 mt-8 flex flex-wrap items-center gap-3"
                  >
                    <motion.a
                      href="#karya"
                      data-magnetic
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => playClick()}
                      transition={{ type: 'spring', stiffness: 400, damping: 24 }}
                      className="pointer-events-auto inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white whitespace-nowrap transition-colors duration-150 hover:bg-[var(--accent-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-canvas)]"
                    >
                      {t('Lihat Karya', 'View Work')}
                      <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />
                    </motion.a>
                    <motion.button
                      type="button"
                      data-magnetic
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.97 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 24 }}
                      onClick={() => scrollToContact()}
                      className="pointer-events-auto inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)]/80 backdrop-blur-xs px-5 py-2.5 text-sm font-medium text-[var(--text-primary)] whitespace-nowrap transition-colors duration-150 hover:bg-[var(--bg-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
                    >
                      {t('Kirim Pesan', 'Send Message')}
                    </motion.button>
                  </motion.div>
                </div>

                <motion.div
                  initial={{ opacity: 0, scale: 0.96, y: 16 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ duration: 0.7, delay: 0.14, ease: EASE_OUT_EXPO }}
                  className="lg:col-span-6"
                >
                  <div className="relative h-full min-h-[300px] overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] aspect-[4/3] lg:aspect-auto lg:min-h-[380px] shadow-lg">
                    {/* Solid rgba mode switcher (no backdrop-filter over WebGL) */}
                    <div
                      role="group"
                      aria-label={t('Pilih tampilan visual hero', 'Select hero visual mode')}
                      className={`absolute left-3 top-3 z-20 flex items-center gap-1 rounded-xl border p-1 shadow-sm ${
                        theme === 'dark'
                          ? 'border-white/12 bg-[rgba(24,24,27,0.88)]'
                          : 'border-zinc-900/10 bg-[rgba(255,255,255,0.92)]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          playTab();
                          setHeroMediaMode('3d');
                        }}
                        aria-pressed={heroMediaMode === '3d'}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                          heroMediaMode === '3d'
                            ? 'bg-[var(--accent)] text-white'
                            : theme === 'dark'
                              ? 'text-zinc-300 hover:bg-white/10'
                              : 'text-zinc-700 hover:bg-zinc-900/6'
                        }`}
                      >
                        <Box className="h-3.5 w-3.5" strokeWidth={1.75} />
                        {t('Karya 3D', '3D Showcase')}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          playTab();
                          setHeroMediaMode('photo');
                        }}
                        aria-pressed={heroMediaMode === 'photo'}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                          heroMediaMode === 'photo'
                            ? 'bg-[var(--accent)] text-white'
                            : theme === 'dark'
                              ? 'text-zinc-300 hover:bg-white/10'
                              : 'text-zinc-700 hover:bg-zinc-900/6'
                        }`}
                      >
                        <ImageIcon className="h-3.5 w-3.5" strokeWidth={1.75} />
                        {t('Foto', 'Photo')}
                      </button>
                    </div>

                    {heroMediaMode === '3d' ? (
                      <Suspense
                        fallback={
                          <div className="flex h-full min-h-[300px] lg:min-h-[380px] flex-col items-center justify-center gap-2.5 bg-[var(--bg-surface)] px-6 text-center">
                            <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--border-strong)] border-t-[var(--accent)]" />
                            <p className="text-xs text-[var(--text-muted)]">
                              {t('Memuat kanvas 3D...', 'Loading 3D showcase...')}
                            </p>
                          </div>
                        }
                      >
                        <HeroStudio3D
                          theme={theme}
                          onSelectProject={handleOpenProjectModal}
                        />
                      </Suspense>
                    ) : (
                      <>
                        {!brokenImages['hero'] ? (
                          <motion.img
                            style={{ y: heroImageY, scale: heroImageScale }}
                            src={profile.heroImage}
                            alt={profile.heroImageAlt}
                            referrerPolicy="no-referrer"
                            onError={() => markImageBroken('hero')}
                            className="h-full w-full object-cover will-change-transform"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-[var(--bg-subtle)] px-6 text-center text-sm text-[var(--text-secondary)]">
                            {t('Ruang Kerja', 'Workspace')} {profile.shortName}
                          </div>
                        )}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/65 via-black/20 to-transparent"
                        />
                        <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-xs text-zinc-200">
                          <span className="font-medium">
                            {t('Ruang Pengembangan', 'Development Studio')}
                          </span>
                          <span className="font-mono-num text-zinc-300">2026</span>
                        </div>
                      </>
                    )}
                  </div>
                </motion.div>
              </div>

              {/* Full-width summary strip below split — balanced stats + utility bar */}
              <motion.div
                initial="hidden"
                animate="visible"
                variants={{
                  hidden: {},
                  visible: {
                    transition: {
                      delayChildren: 0.32,
                      staggerChildren: 0.09,
                    },
                  },
                }}
                className="mt-10 flex flex-col gap-6 border-t border-[var(--border-hairline)] pt-6 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="grid grid-cols-3 gap-6 sm:gap-10">
                  <motion.div
                    variants={{
                      hidden: { opacity: 0, y: 16 },
                      visible: {
                        opacity: 1,
                        y: 0,
                        transition: { duration: 0.48, ease: EASE_OUT_EXPO },
                      },
                    }}
                  >
                    <p className="font-display text-3xl font-medium text-[var(--text-primary)]">
                      <AnimatedCounter value={PROJECTS.length} delay={0.34} />
                    </p>
                    <p className="mt-1 text-xs sm:text-sm text-[var(--text-muted)]">
                      {t('Proyek utama', 'Core projects')}
                    </p>
                  </motion.div>
                  <motion.div
                    variants={{
                      hidden: { opacity: 0, y: 16 },
                      visible: {
                        opacity: 1,
                        y: 0,
                        transition: { duration: 0.48, ease: EASE_OUT_EXPO },
                      },
                    }}
                  >
                    <p className="font-display text-3xl font-medium text-[var(--text-primary)]">
                      <AnimatedCounter value={PROJECTS.length} delay={0.43} />
                    </p>
                    <p className="mt-1 text-xs sm:text-sm text-[var(--text-muted)]">
                      {t('Simulasi interaktif', 'Interactive demos')}
                    </p>
                  </motion.div>
                  <motion.div
                    variants={{
                      hidden: { opacity: 0, y: 16 },
                      visible: {
                        opacity: 1,
                        y: 0,
                        transition: { duration: 0.48, ease: EASE_OUT_EXPO },
                      },
                    }}
                  >
                    <p className="font-display text-3xl font-medium text-[var(--text-primary)]">
                      <AnimatedCounter value={6} suffix="+" delay={0.52} />
                    </p>
                    <p className="mt-1 text-xs sm:text-sm text-[var(--text-muted)]">
                      {t('Teknologi web inti', 'Core web stack')}
                    </p>
                  </motion.div>
                </div>

                <motion.div
                  variants={{
                    hidden: { opacity: 0, y: 16 },
                    visible: {
                      opacity: 1,
                      y: 0,
                      transition: { duration: 0.48, ease: EASE_OUT_EXPO },
                    },
                  }}
                  className="flex flex-wrap items-center gap-2 lg:justify-end"
                >
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => {
                      playTab();
                      setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
                    }}
                    className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] whitespace-nowrap transition-colors hover:bg-[var(--bg-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
                  >
                    {theme === 'dark' ? (
                      <>
                        <Sun className="h-3.5 w-3.5" strokeWidth={1.75} />
                        {t('Terang', 'Light')}
                      </>
                    ) : (
                      <>
                        <Moon className="h-3.5 w-3.5" strokeWidth={1.75} />
                        {t('Gelap', 'Dark')}
                      </>
                    )}
                  </motion.button>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={handleToggleSound}
                    aria-label={
                      soundEnabled
                        ? t('Bisukan efek suara', 'Mute sound effects')
                        : t('Aktifkan efek suara', 'Enable sound effects')
                    }
                    aria-pressed={soundEnabled}
                    className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] whitespace-nowrap transition-colors hover:bg-[var(--bg-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
                  >
                    {soundEnabled ? (
                      <>
                        <Volume2 className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.75} />
                        {t('Suara', 'Sound')}
                      </>
                    ) : (
                      <>
                        <VolumeX className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.75} />
                        {t('Bisu', 'Muted')}
                      </>
                    )}
                  </motion.button>
                </motion.div>
              </motion.div>
            </div>
          </section>

          {/* 2. EDITORIAL MARQUEE DIVIDER */}
          <div
            aria-hidden="true"
            className="overflow-hidden border-y border-[var(--border-hairline)] bg-[var(--bg-surface)] py-3"
          >
            <div className="animate-marquee">
              {[...marqueeItems, ...marqueeItems].map((item, idx) => (
                <span
                  key={`${item}-${idx}`}
                  className="mx-6 flex items-center gap-6 text-xs font-medium tracking-wide text-[var(--text-secondary)] whitespace-nowrap"
                >
                  <span>{item}</span>
                  <span className="text-[var(--text-muted)]">·</span>
                </span>
              ))}
            </div>
          </div>

          {/* 3. SELECTED WORKS — GRID & EDITORIAL LIST TOGGLE */}
          <section
            id="karya"
            className="mx-auto max-w-6xl scroll-mt-20 px-6 py-16 md:px-10 md:py-20"
          >
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.5, ease: EASE_OUT_EXPO }}
              className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between"
            >
              <div>
                <p className="text-sm font-medium text-[var(--text-muted)]">
                  {t('Karya Pilihan', 'Selected Work')}
                </p>
                <h2 className="mt-1.5 font-display text-3xl font-medium tracking-[-0.02em] text-[var(--text-primary)] sm:text-4xl [text-wrap:balance]">
                  {t('Proyek yang telah dirancang dan dibangun', 'Projects designed and built')}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
                {/* Interactive filter tabs */}
                <div
                  role="tablist"
                  aria-label={t('Filter kategori proyek', 'Filter project categories')}
                  className="flex flex-wrap items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1"
                >
                  {filterOptions.map((option) => {
                    const isActive = activeFilter === option.id;
                    const count = categoryCounts[option.id] ?? 0;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => {
                          playTab();
                          setActiveFilter(option.id);
                        }}
                        className={`relative inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                          isActive
                            ? 'text-white'
                            : count === 0
                              ? 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="projectFilterActive"
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                            className="absolute inset-0 rounded-lg bg-[var(--accent)]"
                          />
                        )}
                        <span className="relative z-10">{option.label}</span>
                        <motion.span
                          key={`${option.id}-${count}`}
                          initial={{ scale: 0.78, opacity: 0.6 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                          className={`relative z-10 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-md px-1 font-mono-num text-[11px] leading-none transition-colors duration-150 ${
                            isActive
                              ? 'bg-white/20 text-white'
                              : count === 0
                                ? 'bg-[var(--bg-subtle)]/70 text-[var(--text-muted)]'
                                : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                          }`}
                        >
                          {count}
                        </motion.span>
                      </button>
                    );
                  })}
                </div>

                {/* Grid / List view switcher */}
                <div
                  role="group"
                  aria-label={t('Ubah tampilan proyek', 'Change project layout')}
                  className="flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1"
                >
                  <button
                    type="button"
                    onClick={() => {
                      playTab();
                      setViewMode('grid');
                    }}
                    aria-label={t('Tampilan Grid', 'Grid View')}
                    aria-pressed={viewMode === 'grid'}
                    className={`rounded-lg p-2 transition-colors cursor-pointer ${
                      viewMode === 'grid'
                        ? 'bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <LayoutGrid className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playTab();
                      setViewMode('list');
                    }}
                    aria-label={t('Tampilan Daftar', 'List View')}
                    aria-pressed={viewMode === 'list'}
                    className={`rounded-lg p-2 transition-colors cursor-pointer ${
                      viewMode === 'list'
                        ? 'bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <List className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playTab();
                      setViewMode('compact');
                    }}
                    aria-label={t('Tampilan Daftar Kompak', 'Compact Table View')}
                    aria-pressed={viewMode === 'compact'}
                    title={t('Daftar Kompak', 'Compact View')}
                    className={`rounded-lg p-2 transition-colors cursor-pointer ${
                      viewMode === 'compact'
                        ? 'bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <AlignJustify className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    playOpen();
                    setIsCompareOpen(true);
                  }}
                  className="inline-flex h-[38px] items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] whitespace-nowrap transition-colors hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  <Columns2 className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.75} />
                  {t('Bandingkan', 'Compare')}
                </button>
              </div>
            </motion.div>

            {/* Secondary technology filter bar */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm text-[var(--text-muted)] mr-1">
                  {t('Teknologi:', 'Tech Stack:')}
                </span>
                {techFilterOptions.map((tech) => {
                  const isActive = activeTech === tech.id;
                  return (
                    <button
                      key={tech.id}
                      type="button"
                      onClick={() => {
                        playTab();
                        setActiveTech(tech.id);
                      }}
                      aria-pressed={isActive}
                      className={`relative rounded-lg px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                        isActive
                          ? 'text-[var(--text-primary)]'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="techFilterActive"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)]"
                        />
                      )}
                      <span className="relative z-10">{tech.label}</span>
                    </button>
                  );
                })}
              </div>

              {(activeFilter !== 'semua' || activeTech !== 'semua') && (
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setActiveFilter('semua');
                    setActiveTech('semua');
                  }}
                  className="text-sm font-medium text-[var(--accent)] hover:underline cursor-pointer whitespace-nowrap"
                >
                  {t('Reset filter', 'Reset filters')} ({filteredProjects.length})
                </button>
              )}
            </div>

            {filteredProjects.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-8 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-12 text-center"
              >
                <h3 className="font-display text-2xl font-medium text-[var(--text-primary)]">
                  {t('Tidak ada proyek yang cocok', 'No matching projects found')}
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm text-[var(--text-secondary)]">
                  {t(
                    'Kombinasi kategori dan teknologi yang dipilih belum memiliki studi kasus. Coba tampilkan kembali semua proyek.',
                    'No project matches this combination of category and technology filters. Try resetting back to all projects.',
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setActiveFilter('semua');
                    setActiveTech('semua');
                  }}
                  className="mt-5 inline-flex items-center justify-center rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)] cursor-pointer"
                >
                  {t('Tampilkan Semua Proyek', 'Show All Projects')}
                </button>
              </motion.div>
            ) : (
              <LayoutGroup id="projects-showcase">
                <AnimatePresence mode="wait">
                  {viewMode === 'grid' ? (
                    <motion.div
                      key="grid-view"
                      layout
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
                      className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2"
                    >
                      <AnimatePresence mode="popLayout">
                        {filteredProjects.map((project, idx) => {
                          const isHeroCard =
                            activeFilter === 'semua' &&
                            activeTech === 'semua' &&
                            (idx === 0 || (filteredProjects.length === 4 && idx === 3));
                          const staggerDelay = Math.min(idx * 0.1, 0.4);
                          return (
                            <motion.article
                              layout
                              key={project.id}
                              initial={{ opacity: 0, scale: 0.96, y: 22 }}
                              whileInView={{ opacity: 1, scale: 1, y: 0 }}
                              viewport={{ once: true, amount: 0.12 }}
                              exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.16, delay: 0 } }}
                              transition={{
                                layout: { type: 'spring', stiffness: 300, damping: 28, mass: 0.75, delay: 0 },
                                opacity: { duration: 0.44, delay: staggerDelay, ease: EASE_OUT_EXPO },
                                scale: { duration: 0.46, delay: staggerDelay, ease: EASE_OUT_EXPO },
                                y: { duration: 0.48, delay: staggerDelay, ease: EASE_OUT_EXPO },
                              }}
                              className={isHeroCard ? 'md:col-span-2' : 'md:col-span-1'}
                            >
                        <SpotlightTiltCard onClick={() => handleOpenProjectModal(project.id)}>
                          <div
                            className={`relative w-full overflow-hidden bg-[var(--bg-subtle)] ${
                              isHeroCard ? 'aspect-[16/9] md:aspect-[21/9]' : 'aspect-[4/3]'
                            }`}
                          >
                            {!brokenImages[project.id] ? (
                              <img
                                src={project.imageUrl}
                                alt={project.imageAlt}
                                referrerPolicy="no-referrer"
                                onError={() => markImageBroken(project.id)}
                                className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-sm font-medium text-[var(--text-secondary)]">
                                {project.title}
                              </div>
                            )}
                          </div>

                          <div className="relative z-10 flex flex-1 flex-col justify-between p-6">
                            <div>
                              <div className="flex items-center gap-2 text-sm text-[var(--text-muted)]">
                                <span>{project.categoryLabel}</span>
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums">{project.year}</span>
                              </div>

                              <div className="mt-2 flex items-start justify-between gap-4">
                                <h3 className="font-display text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                                  {project.title}
                                </h3>
                                <ArrowUpRight
                                  className="mt-1 h-5 w-5 text-[var(--text-muted)] shrink-0 transition-transform duration-200 group-hover:translate-x-1 group-hover:-translate-y-1 group-hover:text-[var(--accent)]"
                                  strokeWidth={1.75}
                                />
                              </div>

                              <p className="mt-2 max-w-2xl text-sm sm:text-[15px] leading-relaxed text-[var(--text-secondary)]">
                                {project.tagline}
                              </p>
                            </div>

                            <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-hairline)] pt-4 text-sm text-[var(--text-muted)]">
                              <span>{project.techStack.slice(0, 3).join(' · ')}</span>
                              <span className="font-medium text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                                {t('Buka detail & simulasi', 'Open details & demo')}
                              </span>
                            </div>
                          </div>
                        </SpotlightTiltCard>
                      </motion.article>
                        );
                      })}
                      </AnimatePresence>
                    </motion.div>
                  ) : viewMode === 'list' ? (
                    <motion.div
                      key="list-view"
                      layout
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
                      className="mt-8 divide-y divide-[var(--border-hairline)] overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                    >
                      <AnimatePresence mode="popLayout">
                        {filteredProjects.map((project, idx) => {
                          const staggerDelay = Math.min(idx * 0.08, 0.32);
                          return (
                          <motion.button
                            layout
                            key={project.id}
                            type="button"
                            initial={{ opacity: 0, y: 16 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, amount: 0.15 }}
                            exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.16, delay: 0 } }}
                            whileHover={{ x: 4 }}
                            whileTap={{ scale: 0.99 }}
                            transition={{
                              layout: { type: 'spring', stiffness: 320, damping: 30, mass: 0.7, delay: 0 },
                              opacity: { duration: 0.36, delay: staggerDelay, ease: EASE_OUT_EXPO },
                              y: { duration: 0.38, delay: staggerDelay, ease: EASE_OUT_EXPO },
                              scale: { duration: 0.18 },
                            }}
                            onClick={() => handleOpenProjectModal(project.id)}
                            className="group flex w-full flex-col gap-5 p-5 text-left transition-colors hover:bg-[var(--bg-subtle)]/55 sm:flex-row sm:items-center cursor-pointer"
                          >
                      <div className="h-28 w-full shrink-0 overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] sm:h-24 sm:w-40">
                        {!brokenImages[project.id] ? (
                          <img
                            src={project.imageUrl}
                            alt={project.imageAlt}
                            referrerPolicy="no-referrer"
                            onError={() => markImageBroken(project.id)}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-xs text-[var(--text-muted)]">
                            {project.title}
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 text-sm text-[var(--text-muted)]">
                          <span>{project.categoryLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{project.year}</span>
                        </div>
                        <h3 className="mt-1 font-display text-2xl font-medium text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                          {project.title}
                        </h3>
                        <p className="mt-1 text-sm text-[var(--text-secondary)] line-clamp-2">
                          {project.tagline}
                        </p>
                      </div>

                      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-primary)] group-hover:text-[var(--accent)] whitespace-nowrap shrink-0">
                        {t('Lihat Proyek', 'View Project')}
                        <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" strokeWidth={1.75} />
                      </span>
                          </motion.button>
                          );
                        })}
                      </AnimatePresence>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="compact-view"
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                      className="mt-8 overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                    >
                      <div className="hidden sm:grid sm:grid-cols-12 gap-4 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/60 px-5 py-2.5 text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                        <span className="col-span-4">{t('Proyek', 'Project')}</span>
                        <span className="col-span-3">{t('Kategori', 'Category')}</span>
                        <span className="col-span-3">{t('Teknologi', 'Stack')}</span>
                        <span className="col-span-2 text-right">{t('Tahun', 'Year')}</span>
                      </div>
                      <div className="divide-y divide-[var(--border-hairline)]">
                        <AnimatePresence mode="popLayout">
                          {filteredProjects.map((project, idx) => {
                            const staggerDelay = Math.min(idx * 0.05, 0.25);
                            return (
                              <motion.button
                                layout
                                key={project.id}
                                type="button"
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.14 } }}
                                transition={{
                                  layout: { type: 'spring', stiffness: 360, damping: 32, delay: 0 },
                                  opacity: { duration: 0.28, delay: staggerDelay, ease: EASE_OUT_EXPO },
                                  y: { duration: 0.3, delay: staggerDelay, ease: EASE_OUT_EXPO },
                                }}
                                onClick={() => handleOpenProjectModal(project.id)}
                                className="group grid w-full grid-cols-1 sm:grid-cols-12 items-center gap-2 sm:gap-4 px-5 py-3.5 text-left transition-colors hover:bg-[var(--bg-subtle)]/60 cursor-pointer"
                              >
                                <div className="sm:col-span-4 flex items-center gap-2.5 min-w-0">
                                  <span className="font-mono-num text-xs text-[var(--text-muted)] shrink-0">
                                    {project.index}
                                  </span>
                                  <span className="truncate font-display text-base font-medium text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                                    {project.title}
                                  </span>
                                </div>
                                <span className="sm:col-span-3 text-xs text-[var(--text-secondary)]">
                                  {project.categoryLabel}
                                </span>
                                <span className="sm:col-span-3 truncate text-xs text-[var(--text-muted)]">
                                  {project.techStack.slice(0, 2).join(' · ')}
                                </span>
                                <div className="sm:col-span-2 flex items-center sm:justify-end gap-2 text-xs text-[var(--text-muted)]">
                                  <span className="font-mono-num">{project.year}</span>
                                  <ArrowUpRight
                                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--accent)]"
                                    strokeWidth={1.75}
                                  />
                                </div>
                              </motion.button>
                            );
                          })}
                        </AnimatePresence>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </LayoutGroup>
            )}
          </section>

          {/* 3.5. INTERACTIVE CLIENT TESTIMONIALS */}
          <TestimonialSection onShowToast={showToast} />

          {/* 4. ABOUT & EXPANDABLE WORK PROCESS (WITH IMAGE) */}
          <section
            id="tentang"
            className="scroll-mt-20 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]"
          >
            <div className="mx-auto max-w-6xl px-6 py-16 md:px-10 md:py-20">
              <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
                <ScrollReveal className="lg:col-span-5 space-y-6">
                  <div>
                    <p className="text-sm font-medium text-[var(--text-muted)]">
                      {t('Tentang & Proses', 'About & Process')}
                    </p>
                    <h2 className="mt-1.5 font-display text-3xl font-medium tracking-[-0.02em] text-[var(--text-primary)] sm:text-4xl [text-wrap:balance]">
                      {t(
                        'Fokus pada antarmuka yang jelas dan fungsi yang terukur',
                        'Focused on clear interfaces and dependable engineering',
                      )}
                    </h2>
                    <p className="mt-4 text-sm sm:text-base leading-[1.7] text-[var(--text-secondary)]">
                      {t(
                        'Sebagai Web Developer, saya menikmati proses menerjemahkan ide produk menjadi aplikasi web yang ringan, rapi, dan mudah dipakai siapa saja. Mulai dari alat kreator video AI, game petualangan 3D Nusantara, pemeriksaan keamanan tautan, hingga dasbor kasir multi-cabang, setiap keputusan teknis selalu dimulai dari kenyamanan pengguna akhir.',
                        'As a Web Developer, I focus on turning product ideas into lightweight, cleanly structured web experiences. From AI creator tools and a 3D cultural browser game to link-safety checks and multi-branch POS dashboards, every engineering trade-off starts with real usability.',
                      )}
                    </p>
                    <dl className="mt-5 grid grid-cols-1 gap-3 border-t border-[var(--border-hairline)] pt-4 text-xs sm:grid-cols-2">
                      <div>
                        <dt className="font-medium text-[var(--text-muted)]">
                          {t('Fokus Utama', 'Core Focus')}
                        </dt>
                        <dd className="mt-1 leading-relaxed text-[var(--text-primary)]">
                          {t(
                            'Frontend React/TS, UI interaktif, integrasi AI, dan dasbor SaaS',
                            'React/TS frontends, interactive UI, AI workflows, and SaaS dashboards',
                          )}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-medium text-[var(--text-muted)]">
                          {t('Bahasa & Kolaborasi', 'Languages & Workflow')}
                        </dt>
                        <dd className="mt-1 leading-relaxed text-[var(--text-primary)]">
                          {t(
                            'Indonesia (asli) · English (teknis & tertulis)',
                            'Indonesian (native) · English (technical & written)',
                          )}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div
                    ref={aboutImgRef}
                    className="relative overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] aspect-[4/3]"
                  >
                    {!brokenImages['about'] ? (
                      <motion.img
                        style={{ y: aboutImgY, scale: aboutImgScale }}
                        src={profile.aboutImage}
                        alt={profile.aboutImageAlt}
                        referrerPolicy="no-referrer"
                        onError={() => markImageBroken('about')}
                        className="h-full w-full object-cover will-change-transform"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-sm text-[var(--text-secondary)]">
                        {t('Proses Perancangan Wireframe', 'Wireframe Design Process')}
                      </div>
                    )}
                  </div>
                </ScrollReveal>

                <ScrollReveal delay={0.08} className="lg:col-span-7 space-y-4">
                  {/* Interactive Roadmap / Timeline Strip */}
                  <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        {t('Roadmap Pengerjaan', 'Delivery Roadmap')}
                      </span>
                      <span className="font-mono-num text-xs text-[var(--accent)]">
                        {t('Tahap', 'Stage')} {expandedStep || '01'} / 0{processSteps.length}
                      </span>
                    </div>
                    <div className="mt-3 grid grid-cols-4 gap-2">
                      {processSteps.map((item, idx) => {
                        const activeIdx = Math.max(
                          0,
                          processSteps.findIndex((s) => s.step === expandedStep),
                        );
                        const isCurrent = item.step === expandedStep;
                        const isPassed = idx <= activeIdx;
                        return (
                          <button
                            key={item.step}
                            type="button"
                            onClick={() => {
                              playTab();
                              setExpandedStep(item.step);
                            }}
                            className="group text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-md"
                          >
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                              <motion.div
                                initial={false}
                                animate={{ width: isPassed ? '100%' : '0%' }}
                                transition={{ duration: 0.3, ease: EASE_OUT_EXPO }}
                                className="h-full rounded-full bg-[var(--accent)]"
                              />
                            </div>
                            <span
                              className={`mt-2 block font-mono-num text-[11px] font-medium transition-colors ${
                                isCurrent
                                  ? 'text-[var(--text-primary)]'
                                  : 'text-[var(--text-muted)] group-hover:text-[var(--text-secondary)]'
                              }`}
                            >
                              {item.step}
                            </span>
                            <span
                              className={`hidden sm:block truncate text-[11px] transition-colors ${
                                isCurrent
                                  ? 'text-[var(--accent)] font-medium'
                                  : 'text-[var(--text-muted)]'
                              }`}
                            >
                              {item.title}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Expandable Process Accordion */}
                  <div className="divide-y divide-[var(--border-hairline)] rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] overflow-hidden">
                    {processSteps.map((item) => {
                      const isOpen = expandedStep === item.step;
                      return (
                        <div key={item.step}>
                          <button
                            type="button"
                            onClick={() => {
                              playTab();
                              setExpandedStep(isOpen ? '' : item.step);
                            }}
                            aria-expanded={isOpen}
                            className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left transition-colors hover:bg-[var(--bg-subtle)]/60 cursor-pointer"
                          >
                            <div className="flex items-baseline gap-4 min-w-0">
                              <span className="font-mono-num text-sm font-medium text-[var(--accent)] shrink-0">
                                {item.step}.
                              </span>
                              <h3 className="font-display text-lg sm:text-xl font-semibold text-[var(--text-primary)]">
                                {item.title}
                              </h3>
                            </div>
                            <motion.span
                              animate={{ rotate: isOpen ? 180 : 0 }}
                              transition={{ duration: 0.2 }}
                              className="text-[var(--text-muted)] shrink-0"
                            >
                              <ChevronDown className="h-4 w-4" strokeWidth={1.75} />
                            </motion.span>
                          </button>

                          <AnimatePresence initial={false}>
                            {isOpen && (
                              <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
                                className="overflow-hidden"
                              >
                                <div className="px-6 pb-6 pl-14 space-y-3">
                                  <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                                    {item.description}
                                  </p>
                                  <p className="text-xs text-[var(--text-muted)]">
                                    {t('Hasil utama:', 'Key deliverables:')}{' '}
                                    <span className="text-[var(--text-primary)] font-medium">
                                      {item.deliverables}
                                    </span>
                                  </p>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })}
                  </div>
                </ScrollReveal>
              </div>
            </div>
          </section>

          {/* 5. INTERACTIVE TECHNICAL SKILLS INDEX */}
          <section
            id="keahlian"
            className="mx-auto max-w-6xl scroll-mt-20 border-t border-[var(--border-hairline)] px-6 py-16 md:px-10 md:py-20"
          >
            <ScrollReveal className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="text-sm font-medium text-[var(--text-muted)]">
                  {t('Keahlian Teknis', 'Technical Skills')}
                </p>
                <h2 className="mt-1.5 font-display text-3xl font-medium tracking-[-0.02em] text-[var(--text-primary)] sm:text-4xl">
                  {t('Perangkat kerja sehari-hari', 'Daily engineering toolkit')}
                </h2>
              </div>
              <p className="max-w-sm text-sm leading-relaxed text-[var(--text-muted)]">
                {t(
                  'Pilih salah satu kelompok untuk melihat penerapannya di dalam proyek.',
                  'Select a category below to see how it is applied across projects.',
                )}
              </p>
            </ScrollReveal>

            <LayoutGroup id="skills-showcase">
              <ScrollStagger className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {skillGroups.map((group) => {
                  const isSelected = group.id === activeSkillId;
                  return (
                    <ScrollStaggerItem key={group.id}>
                      <motion.button
                        type="button"
                        whileHover={{ y: -3 }}
                        whileTap={{ scale: 0.975 }}
                        transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                        onClick={() => {
                          playTab();
                          setActiveSkillId(group.id);
                        }}
                        className={`relative h-full w-full overflow-hidden rounded-2xl border p-5 text-left transition-colors cursor-pointer ${
                          isSelected
                            ? 'border-[var(--accent)]'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        {isSelected && (
                          <motion.span
                            layoutId="skillActiveHighlight"
                            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 rounded-2xl bg-[var(--accent-soft)]"
                          />
                        )}
                        <div className="relative z-10">
                          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                            {group.group}
                          </h3>
                          <ul className="mt-3.5 space-y-2 text-xs text-[var(--text-secondary)]">
                            {group.items.map((skill) => (
                              <li key={skill}>{skill}</li>
                            ))}
                          </ul>
                        </div>
                      </motion.button>
                    </ScrollStaggerItem>
                  );
                })}
              </ScrollStagger>
            </LayoutGroup>

            <AnimatePresence mode="wait">
              <motion.div
                key={`${activeSkillGroup.id}-${lang}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                className="mt-4 flex flex-col gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <p className="text-sm text-[var(--text-secondary)]">
                  <strong className="font-semibold text-[var(--text-primary)]">
                    {activeSkillGroup.group}:
                  </strong>{' '}
                  {activeSkillGroup.note}
                </p>
                <span className="text-xs font-medium text-[var(--accent)] whitespace-nowrap shrink-0">
                  {activeSkillGroup.appliedIn}
                </span>
              </motion.div>
            </AnimatePresence>
          </section>

          {/* 5.5 TECHNICAL NOTES / BLOG */}
          <NotesSection
            selectedNoteId={selectedNoteId}
            onSelectNoteId={setSelectedNoteId}
            onShowToast={showToast}
          />

          {/* 6. UNIFIED CONTACT & PROJECT ESTIMATOR WORKSPACE */}
          <section
            id="kontak"
            className="scroll-mt-20 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]"
          >
            <ScrollReveal className="mx-auto max-w-6xl px-6 py-16 md:px-10 md:py-20">
              <CollaborationFaq
                onOpenEstimator={() => {
                  setContactTab('estimator');
                  window.setTimeout(() => {
                    document
                      .getElementById('kontak-workspace')
                      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }, 40);
                }}
              />
              <div
                id="kontak-workspace"
                className="scroll-mt-24 overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
              >
                {/* Unified Header + Mode Switcher */}
                <div className="flex flex-col gap-4 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/65 px-6 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      {t('Kontak & Estimasi Proyek', 'Contact & Project Estimator')}
                    </p>
                    <h2 className="mt-1 font-display text-2xl font-medium tracking-[-0.02em] text-[var(--text-primary)] sm:text-3xl">
                      {t(
                        'Punya ide atau proyek yang ingin dibangun bersama?',
                        'Have an idea or project you want to build together?',
                      )}
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
                    {isVerifiedAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          playOpen();
                          setIsInboxOpen(true);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] whitespace-nowrap transition-colors hover:bg-[var(--bg-subtle)] cursor-pointer"
                      >
                        <Inbox className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.75} />
                        {t('Kotak Masuk', 'Inbox')}
                      </button>
                    )}

                    <div
                      role="tablist"
                      aria-label={t('Pilih mode kontak atau estimasi', 'Switch contact or estimator mode')}
                      className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-1"
                    >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={contactTab === 'message'}
                      onClick={() => {
                        playTab();
                        setContactTab('message');
                      }}
                      className={`relative inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        contactTab === 'message'
                          ? 'text-white'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {contactTab === 'message' && (
                        <motion.span
                          layoutId="contactModeTab"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-lg bg-[var(--accent)]"
                        />
                      )}
                      <MessageSquare className="relative z-10 h-3.5 w-3.5" strokeWidth={1.75} />
                      <span className="relative z-10">{t('Pesan Cepat', 'Quick Message')}</span>
                    </button>

                    <button
                      type="button"
                      role="tab"
                      aria-selected={contactTab === 'estimator'}
                      onClick={() => {
                        playTab();
                        setContactTab('estimator');
                      }}
                      className={`relative inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        contactTab === 'estimator'
                          ? 'text-white'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {contactTab === 'estimator' && (
                        <motion.span
                          layoutId="contactModeTab"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-lg bg-[var(--accent)]"
                        />
                      )}
                      <Calculator className="relative z-10 h-3.5 w-3.5" strokeWidth={1.75} />
                      <span className="relative z-10">{t('Estimasi Biaya', 'Cost Estimator')}</span>
                    </button>
                    </div>
                  </div>
                </div>

                <AnimatePresence mode="wait">
                  {contactTab === 'message' ? (
                    <motion.div
                      key="contact-message-tab"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                      className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12"
                    >
                      <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-6">
                        <div>
                          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                            {profile.availability}.{' '}
                            {t(
                              'Kirim pesan singkat untuk mulai berdiskusi tentang pengembangan website, antarmuka interaktif, atau kolaborasi produk.',
                              'Send a short note to start discussing web development, interactive interfaces, or product collaboration.',
                            )}
                          </p>
                          <div className="mt-5 grid grid-cols-1 gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/75 p-3.5 sm:grid-cols-2">
                            <div className="flex items-start gap-2.5">
                              <CalendarCheck
                                className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500"
                                strokeWidth={1.75}
                              />
                              <div>
                                <p className="text-[11px] font-medium text-[var(--text-muted)]">
                                  {t('Slot Bulan Ini', 'Monthly Availability')}
                                </p>
                                <p className="text-xs font-semibold text-[var(--text-primary)]">
                                  {t('2 proyek tersedia', '2 project slots open')}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-start gap-2.5">
                              <Clock
                                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]"
                                strokeWidth={1.75}
                              />
                              <div>
                                <p className="text-[11px] font-medium text-[var(--text-muted)]">
                                  {t('Estimasi Balasan', 'Response Time')}
                                </p>
                                <p className="font-mono-num text-xs font-semibold text-[var(--text-primary)]">
                                  {t('< 24 jam (hari kerja)', '< 24h (weekdays)')}
                                </p>
                              </div>
                            </div>
                          </div>

                          <div className="mt-4 space-y-2 text-sm text-[var(--text-muted)]">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                              <span>Email:</span>
                              <a
                                href={`mailto:${profile.email}`}
                                onClick={() => playClick()}
                                className="text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors break-all"
                              >
                                {profile.email}
                              </a>
                              <button
                                type="button"
                                onClick={handleCopyEmail}
                                className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                              >
                                {emailCopied ? (
                                  <>
                                    <Check className="h-3 w-3 text-[var(--accent)]" strokeWidth={2} />
                                    {t('Tersalin', 'Copied')}
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3 w-3" strokeWidth={1.75} />
                                    {t('Salin', 'Copy')}
                                  </>
                                )}
                              </button>
                            </div>
                            <p>
                              WhatsApp:{' '}
                              <a
                                href={profile.whatsappUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => playClick()}
                                className="tabular-nums text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors"
                              >
                                {profile.whatsappDisplay}
                              </a>
                            </p>
                          </div>
                        </div>

                        <QuickContactForm
                          prefilledMessage={prefilledEstimate?.message}
                          prefilledType={prefilledEstimate?.type}
                          prefillNonce={prefilledEstimate?.nonce}
                          onSent={(channel) =>
                            showToast(
                              channel === 'database'
                                ? t(
                                    'Pesan berhasil dikirim ke kotak masuk Irsya.',
                                    "Message sent to Irsya's inbox.",
                                  )
                                : channel === 'whatsapp'
                                  ? t('Membuka draf pesan WhatsApp...', 'Opening WhatsApp message draft...')
                                  : t('Membuka draf email...', 'Opening email draft...'),
                              'success',
                            )
                          }
                        />
                      </div>

                      <div className="relative min-h-[240px] lg:col-span-6 overflow-hidden bg-[var(--bg-subtle)]">
                        {!brokenImages['contact'] ? (
                          <img
                            src={profile.contactImage}
                            alt={profile.contactImageAlt}
                            referrerPolicy="no-referrer"
                            onError={() => markImageBroken('contact')}
                            className="h-full w-full object-cover transition-transform duration-700 hover:scale-[1.03]"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-sm text-[var(--text-secondary)]">
                            {profile.email}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="contact-estimator-tab"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                      className="p-6 sm:p-8"
                    >
                      <ProjectEstimator
                        embedded
                        onApplyToMessage={(summary, contactType) => {
                          setPrefilledEstimate({
                            message: summary,
                            type: contactType,
                            nonce: Date.now(),
                          });
                          setContactTab('message');
                          window.setTimeout(() => {
                            document
                              .getElementById('quick-contact-name')
                              ?.focus({ preventScroll: true });
                          }, 260);
                          showToast(
                            t(
                              'Ringkasan estimasi dimasukkan ke formulir pesan.',
                              'Estimate summary applied to the message form.',
                            ),
                            'success',
                          );
                        }}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </ScrollReveal>
          </section>
        </motion.main>

        {/* FOOTER */}
        <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] print:hidden">
          <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-7 text-xs text-[var(--text-muted)] sm:flex-row sm:items-center sm:justify-between md:px-10">
            <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-4">
              <p>
                © <span className="font-mono-num">2026</span> {profile.fullName}
              </p>
              <span aria-hidden="true" className="hidden sm:inline text-[var(--border-strong)]">
                |
              </span>
              <LocalClockBadge />
            </div>
            <div className="flex flex-wrap items-center gap-5">
              <a
                href="#karya"
                onClick={() => playTab()}
                className="hover:text-[var(--text-primary)] transition-colors"
              >
                {t('Karya', 'Work')}
              </a>
              <a
                href="#tentang"
                onClick={() => playTab()}
                className="hover:text-[var(--text-primary)] transition-colors"
              >
                {t('Tentang', 'About')}
              </a>
              <a
                href="#keahlian"
                onClick={() => playTab()}
                className="hover:text-[var(--text-primary)] transition-colors"
              >
                {t('Keahlian', 'Skills')}
              </a>
              <a
                href="#catatan"
                onClick={() => playTab()}
                className="hover:text-[var(--text-primary)] transition-colors"
              >
                {t('Catatan', 'Notes')}
              </a>
              <button
                type="button"
                onClick={() => {
                  playTab();
                  setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
                }}
                className="hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                {theme === 'dark'
                  ? t('Mode Terang', 'Light Mode')
                  : t('Mode Gelap', 'Dark Mode')}
              </button>
            </div>
          </div>
        </footer>

        {/* Interactive Modals & Toast */}
        <ProjectModal
          project={selectedProject}
          onClose={() => setSelectedProjectId(null)}
          onSelectPrev={handleSelectPrevProject}
          onSelectNext={handleSelectNextProject}
          onShareLink={() =>
            showToast(t('Tautan proyek berhasil disalin.', 'Project link copied.'), 'success')
          }
          onShowToast={showToast}
          onRequestProjectAccess={(proj) =>
            scrollToContact({
              type:
                proj.category === 'game-budaya'
                  ? t('Game Web 3D', '3D Web Game')
                  : t('Aplikasi Web', 'Web Application'),
              message: t(
                `Halo Irsya, saya ingin meminta tautan Live Demo untuk proyek ${proj.title}.`,
                `Hi Irsya, I would like to request the Live Demo link for ${proj.title}.`,
              ),
            })
          }
          onBuildSimilar={(proj) =>
            scrollToContact({
              type:
                proj.category === 'game-budaya'
                  ? t('Game Web 3D', '3D Web Game')
                  : proj.category === 'ai-video'
                    ? t('Integrasi AI / Automasi', 'AI Integration / Tooling')
                    : proj.category === 'saas-commerce'
                      ? 'Dashboard & SaaS'
                      : t('Aplikasi Web', 'Web Application'),
              message: t(
                `Halo Irsya, saya tertarik membangun proyek dengan pendekatan serupa ${proj.title} (${proj.categoryLabel}). Berikut detail kebutuhan awal saya:`,
                `Hi Irsya, I'm interested in building something similar to ${proj.title} (${proj.categoryLabel}). Here are my initial project goals:`,
              ),
            })
          }
        />

        <div className="print:hidden">
          <HologramAssistantPanel
            isOpen={isAssistantOpen}
            onClose={() => setIsAssistantOpen(false)}
            onStartProjectDiscussion={(summary) =>
              scrollToContact(
                summary
                  ? {
                      type: t('Aplikasi Web', 'Web Application'),
                      message: summary,
                    }
                  : undefined,
              )
            }
          />

          <AdminInboxModal
            isOpen={isInboxOpen}
            onClose={() => setIsInboxOpen(false)}
            onNotify={showToast}
          />

          <CompareProjectsModal
            isOpen={isCompareOpen}
            onClose={() => setIsCompareOpen(false)}
            onOpenProject={handleOpenProjectModal}
          />

          <CommandPalette
            isOpen={isCommandOpen}
            onClose={() => setIsCommandOpen(false)}
            theme={theme}
            soundEnabled={soundEnabled}
            onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
            onToggleSound={handleToggleSound}
            onOpenProject={handleOpenProjectModal}
            onOpenNote={handleOpenNoteModal}
            onOpenAssistant={() => setIsAssistantOpen(true)}
            onOpenCompare={() => setIsCompareOpen(true)}
            onOpenContact={() => scrollToContact()}
            onOpenResume={() => setIsResumeOpen(true)}
            onCopyEmail={handleCopyEmail}
          />
        </div>

        <ResumeModal
          isOpen={isResumeOpen}
          onClose={() => setIsResumeOpen(false)}
          onShowToast={showToast}
        />

        <div className="print:hidden">
          <BackToTopButton />
          <Toast toast={toast} />
        </div>
      </div>
    </MotionConfig>
  );
}
