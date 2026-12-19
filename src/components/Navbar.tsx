import { useEffect, useState } from 'react';
import { FileText, Globe, Menu, Search, Sparkles, X } from 'lucide-react';
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring, useTransform } from 'motion/react';
import { DEVELOPER_PROFILE } from '../data/portfolioData';
import { useLanguage } from '../contexts/LanguageContext';
import { playClick, playOpen, playTab } from '../utils/sound';

interface NavbarProps {
  onOpenContact: () => void;
  onOpenCommandPalette: () => void;
  onOpenResume: () => void;
  onOpenAssistant: () => void;
}

const SECTION_IDS = ['beranda', 'karya', 'tentang', 'keahlian', 'catatan', 'kontak'] as const;

export function Navbar({
  onOpenContact,
  onOpenCommandPalette,
  onOpenResume,
  onOpenAssistant,
}: NavbarProps) {
  const { lang, toggleLang, t } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('beranda');
  const [scrollPercent, setScrollPercent] = useState(0);

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 32,
    restDelta: 0.001,
  });
  const tipLeft = useTransform(smoothProgress, (v) => `${(v * 100).toFixed(2)}%`);
  const barOpacity = useTransform(smoothProgress, [0, 0.015], [0, 1]);

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    setScrollPercent(Math.min(100, Math.max(0, Math.round(latest * 100))));
  });

  useEffect(() => {
    const updateActiveSection = () => {
      const scrollMarker = window.scrollY + window.innerHeight * 0.32;
      let current: string = 'beranda';

      for (const id of SECTION_IDS) {
        const el = document.getElementById(id);
        if (!el) continue;
        if (el.offsetTop <= scrollMarker) {
          current = id;
        }
      }

      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 48) {
        current = 'kontak';
      }

      setActiveSection(current);
    };

    updateActiveSection();
    window.addEventListener('scroll', updateActiveSection, { passive: true });
    window.addEventListener('resize', updateActiveSection, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateActiveSection);
      window.removeEventListener('resize', updateActiveSection);
    };
  }, []);

  const navLinks = [
    { id: 'karya', href: '#karya', label: t('Karya', 'Work') },
    { id: 'tentang', href: '#tentang', label: t('Tentang', 'About') },
    { id: 'keahlian', href: '#keahlian', label: t('Keahlian', 'Skills') },
    { id: 'catatan', href: '#catatan', label: t('Catatan', 'Notes') },
    { id: 'kontak', href: '#kontak', label: t('Kontak', 'Contact') },
  ];

  const handleLinkClick = () => {
    playTab();
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/88 backdrop-blur-md print:hidden">
      {/* Top-edge precision scroll progress rail */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 right-0 h-[2.5px] overflow-hidden bg-[var(--border-hairline)]/40"
      >
        <motion.div
          style={{ scaleX: smoothProgress, opacity: barOpacity }}
          className="h-full w-full origin-left bg-gradient-to-r from-[var(--accent)]/75 via-[var(--accent)] to-sky-400"
        />
        <motion.div
          style={{ left: tipLeft, opacity: barOpacity }}
          className="absolute top-1/2 h-2 w-4 -translate-x-full -translate-y-1/2 rounded-full bg-sky-300/80 blur-[3px]"
        />
      </div>

      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 lg:gap-8 px-6 md:px-10">
        {/* Zone 1: Single-line wordmark + subtle scroll depth readout */}
        <div className="flex items-center gap-3 shrink-0">
          <a
            href="#beranda"
            onClick={() => playTab()}
            className="font-display text-lg font-semibold tracking-tight text-[var(--text-primary)] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-sm"
          >
            {DEVELOPER_PROFILE.shortName}
          </a>
          <span
            aria-hidden="true"
            className={`hidden xl:inline-flex items-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono tabular-nums text-[10px] leading-none text-[var(--text-muted)] transition-opacity duration-200 ${
              scrollPercent > 1 ? 'opacity-100' : 'opacity-0'
            }`}
          >
            {scrollPercent}%
          </span>
        </div>

        {/* Zone 2: 5 single-line text links with live scrollspy indicator */}
        <nav
          aria-label={t('Navigasi utama', 'Primary navigation')}
          className="hidden md:flex items-center gap-4 lg:gap-6 text-sm font-medium text-[var(--text-secondary)]"
        >
          {navLinks.map((link) => {
            const isActive = activeSection === link.id;
            return (
              <a
                key={link.href}
                href={link.href}
                onClick={() => playTab()}
                aria-current={isActive ? 'location' : undefined}
                className={`relative py-1.5 whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-sm ${
                  isActive
                    ? 'text-[var(--text-primary)]'
                    : 'hover:text-[var(--text-primary)]'
                }`}
              >
                {link.label}
                {isActive && (
                  <motion.span
                    layoutId="navbarActiveUnderline"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute bottom-0 left-0 right-0 h-[1.75px] rounded-full bg-[var(--accent)]"
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Quick tools + Tanya AI + primary action */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              playOpen();
              onOpenCommandPalette();
            }}
            aria-label={t('Buka pencarian cepat (Ctrl+K)', 'Open quick search (Ctrl+K)')}
            className="hidden sm:inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-secondary)] whitespace-nowrap transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <Search className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span className="hidden xl:inline">{t('Cari', 'Search')}</span>
            <kbd className="hidden xl:inline rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-1.5 py-0.5 font-mono-num text-[10px] leading-none text-[var(--text-muted)]">
              ⌘K
            </kbd>
          </button>

          <button
            type="button"
            onClick={() => {
              playOpen();
              onOpenAssistant();
            }}
            aria-label={t('Tanya asisten AI portofolio', 'Ask portfolio AI assistant')}
            className="hidden sm:inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-2.5 text-xs font-medium text-[var(--accent)] whitespace-nowrap transition-colors hover:border-[var(--accent)]/70 hover:bg-[var(--accent)]/15 cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>{t('Tanya AI', 'Ask AI')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playTab();
              toggleLang();
            }}
            title={t('Ganti bahasa ke English', 'Switch language to Indonesian')}
            aria-label={t('Ganti bahasa ID / EN', 'Switch language ID / EN')}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 text-[11px] font-medium font-mono uppercase text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            <Globe className="h-3 w-3 text-[var(--text-muted)]" strokeWidth={1.75} />
            {lang}
          </button>

          <button
            type="button"
            onClick={() => {
              playOpen();
              onOpenResume();
            }}
            aria-label={t('Lihat dan cetak CV', 'View and print CV')}
            className="hidden lg:inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-primary)] whitespace-nowrap transition-colors hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            <FileText className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.75} />
            CV
          </button>

          <button
            type="button"
            data-magnetic
            onClick={() => {
              playClick();
              onOpenContact();
            }}
            className="hidden sm:inline-flex h-8 items-center justify-center rounded-lg bg-[var(--accent)] px-3.5 text-xs font-medium text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[var(--accent-hover)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-canvas)] cursor-pointer"
          >
            {t('Hubungi', 'Contact')}
          </button>

          <button
            type="button"
            onClick={() => {
              playTab();
              setMobileOpen((prev) => !prev);
            }}
            aria-label={mobileOpen ? t('Tutup menu navigasi', 'Close navigation menu') : t('Buka menu navigasi', 'Open navigation menu')}
            aria-expanded={mobileOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-primary)] md:hidden transition-colors hover:bg-[var(--bg-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" strokeWidth={1.75} /> : <Menu className="h-5 w-5" strokeWidth={1.75} />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            aria-label={t('Navigasi seluler', 'Mobile navigation')}
            className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-4 md:hidden"
          >
            <div className="flex flex-col gap-1">
              {navLinks.map((link) => {
                const isActive = activeSection === link.id;
                return (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={handleLinkClick}
                    aria-current={isActive ? 'location' : undefined}
                    className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span>{link.label}</span>
                    {isActive && <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />}
                  </a>
                );
              })}
              <div className="mt-2 grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playOpen();
                    setMobileOpen(false);
                    onOpenCommandPalette();
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs font-medium text-[var(--text-primary)] cursor-pointer"
                >
                  <Search className="h-3.5 w-3.5" strokeWidth={1.75} />
                  {t('Cari', 'Search')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playOpen();
                    setMobileOpen(false);
                    onOpenAssistant();
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-2.5 py-2 text-xs font-medium text-[var(--accent)] cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
                  {t('Tanya AI', 'Ask AI')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playOpen();
                    setMobileOpen(false);
                    onOpenResume();
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs font-medium text-[var(--text-primary)] cursor-pointer"
                >
                  <FileText className="h-3.5 w-3.5" strokeWidth={1.75} />
                  CV
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setMobileOpen(false);
                  onOpenContact();
                }}
                className="mt-2 inline-flex w-full items-center justify-center rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)] cursor-pointer"
              >
                {t('Hubungi Saya', 'Contact Me')}
              </button>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
