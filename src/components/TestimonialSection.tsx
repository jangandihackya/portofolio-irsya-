import { Component, type FormEvent, type ReactNode, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  type Timestamp,
} from 'firebase/firestore';
import {
  ChevronLeft,
  ChevronRight,
  Code2,
  Gauge,
  Layers,
  LogIn,
  LogOut,
  MessageSquarePlus,
  Quote,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ScrollReveal } from './ScrollReveal';
import { useLanguage } from '../contexts/LanguageContext';
import {
  ADMIN_EMAIL,
  OperationType,
  TESTIMONIAL_CONSTRAINTS,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from '../lib/firebase';
import { playClick, playOpen, playSuccess, playTab } from '../utils/sound';

interface SharedTestimonial {
  id: string;
  authorId: string;
  name: string;
  role: string;
  project: string;
  rating: number;
  message: string;
  createdAtMs: number;
}

const SLIDE_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface TestimonialSectionProps {
  onShowToast: (message: string, type?: 'success' | 'info') => void;
}

class TestimonialErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <section
          id="testimoni"
          className="scroll-mt-20 border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
        >
          <div className="mx-auto max-w-6xl px-6 py-16 md:px-10 md:py-20">
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-sm text-[var(--text-secondary)]">
              Bagian testimoni sedang memuat ulang koneksi database. Silakan muat ulang halaman beberapa saat lagi.
            </div>
          </div>
        </section>
      );
    }
    return this.props.children;
  }
}

function TestimonialSectionInner({ onShowToast }: TestimonialSectionProps) {
  const { lang, t } = useLanguage();
  const [items, setItems] = useState<SharedTestimonial[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [asyncError, setAsyncError] = useState<Error | null>(null);

  // Form fields
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [project, setProject] = useState<string>('ClipForge AI');
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  if (asyncError) {
    throw asyncError;
  }

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser?.displayName) {
        setName((prev) => prev || nextUser.displayName || '');
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    const path = 'testimonials';
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'desc'),
      limit(25),
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const next: SharedTestimonial[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          const ts = data.createdAt as Timestamp | undefined;
          return {
            id: docSnap.id,
            authorId: String(data.authorId ?? ''),
            name: String(data.name ?? ''),
            role: String(data.role ?? ''),
            project: String(data.project ?? 'ClipForge AI'),
            rating: Number(data.rating ?? 5),
            message: String(data.message ?? ''),
            createdAtMs: ts?.toMillis ? ts.toMillis() : Date.now(),
          };
        });
        setItems(next);
        setIsLoading(false);
      },
      (err) => {
        setIsLoading(false);
        try {
          handleFirestoreError(err, OperationType.LIST, path);
        } catch (structured) {
          setAsyncError(structured instanceof Error ? structured : new Error(String(structured)));
        }
      },
    );

    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!isModalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsModalOpen(false);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isModalOpen]);

  const safeIndex = items.length > 0 ? index % items.length : 0;
  const current = items[safeIndex] ?? null;

  const canDeleteCurrent = Boolean(
    current &&
      user &&
      user.emailVerified &&
      (current.authorId === user.uid || user.email === ADMIN_EMAIL),
  );

  const formatDateLabel = (ms: number) =>
    new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'id-ID', {
      month: 'long',
      year: 'numeric',
    }).format(new Date(ms));

  const handleOpenModal = () => {
    playOpen();
    setError('');
    if (user?.displayName && !name) {
      setName(user.displayName.slice(0, TESTIMONIAL_CONSTRAINTS.nameMax));
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    playClick();
    setIsModalOpen(false);
  };

  const handleGoogleSignIn = async () => {
    playClick();
    setIsSigningIn(true);
    setError('');
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (cred.user.displayName && !name) {
        setName(cred.user.displayName.slice(0, TESTIMONIAL_CONSTRAINTS.nameMax));
      }
      playSuccess();
    } catch {
      setError(
        t(
          'Proses masuk Google dibatalkan atau gagal. Silakan coba lagi.',
          'Google sign-in was cancelled or failed. Please try again.',
        ),
      );
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    playClick();
    try {
      await signOut(auth);
      onShowToast(t('Berhasil keluar dari akun Google.', 'Signed out of Google account.'), 'info');
    } catch {
      // ignore sign-out error
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user || !user.emailVerified) {
      setError(
        t(
          'Silakan masuk dengan akun Google terverifikasi terlebih dahulu.',
          'Please sign in with a verified Google account first.',
        ),
      );
      return;
    }

    const trimmedName = name.trim().slice(0, TESTIMONIAL_CONSTRAINTS.nameMax);
    const trimmedRole = (
      role.trim() || t('Klien / Kolaborator', 'Client / Collaborator')
    ).slice(0, TESTIMONIAL_CONSTRAINTS.roleMax);
    const trimmedMessage = message.trim().slice(0, TESTIMONIAL_CONSTRAINTS.messageMax);

    if (trimmedName.length < TESTIMONIAL_CONSTRAINTS.nameMin) {
      setError(
        t(
          `Nama minimal ${TESTIMONIAL_CONSTRAINTS.nameMin} karakter.`,
          `Name must be at least ${TESTIMONIAL_CONSTRAINTS.nameMin} characters.`,
        ),
      );
      return;
    }

    if (trimmedRole.length < TESTIMONIAL_CONSTRAINTS.roleMin) {
      setError(
        t(
          `Peran minimal ${TESTIMONIAL_CONSTRAINTS.roleMin} karakter.`,
          `Role must be at least ${TESTIMONIAL_CONSTRAINTS.roleMin} characters.`,
        ),
      );
      return;
    }

    if (trimmedMessage.length < TESTIMONIAL_CONSTRAINTS.messageMin) {
      setError(
        t(
          `Ulasan minimal ${TESTIMONIAL_CONSTRAINTS.messageMin} karakter.`,
          `Review must be at least ${TESTIMONIAL_CONSTRAINTS.messageMin} characters.`,
        ),
      );
      return;
    }

    const validRating = Math.min(
      TESTIMONIAL_CONSTRAINTS.ratingMax,
      Math.max(TESTIMONIAL_CONSTRAINTS.ratingMin, Math.round(rating)),
    );

    const newDocRef = doc(collection(db, 'testimonials'));
    const path = `testimonials/${newDocRef.id}`;
    setIsSubmitting(true);
    setError('');

    try {
      await setDoc(newDocRef, {
        authorId: user.uid,
        name: trimmedName,
        role: trimmedRole,
        project: (TESTIMONIAL_CONSTRAINTS.allowedProjects as readonly string[]).includes(project)
          ? project
          : 'ClipForge AI',
        rating: validRating,
        message: trimmedMessage,
        createdAt: serverTimestamp(),
      });

      setIndex(0);
      setDirection(-1);
      setRole('');
      setProject('ClipForge AI');
      setRating(5);
      setMessage('');
      setIsModalOpen(false);
      playSuccess();
      onShowToast(
        t(
          'Terima kasih! Ulasan Anda kini tersimpan dan terlihat oleh semua pengunjung.',
          'Thank you! Your review is now saved and visible to all visitors.',
        ),
        'success',
      );
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, path);
      } catch (structured) {
        setAsyncError(structured instanceof Error ? structured : new Error(String(structured)));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!user) return;
    playClick();
    const path = `testimonials/${id}`;
    try {
      await deleteDoc(doc(db, 'testimonials', id));
      if (items.length <= 1) {
        setIndex(0);
      } else if (safeIndex >= items.length - 1) {
        setIndex(items.length - 2);
      }
      onShowToast(t('Testimoni dihapus.', 'Testimonial removed.'), 'info');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, path);
      } catch (structured) {
        setAsyncError(structured instanceof Error ? structured : new Error(String(structured)));
      }
    }
  };

  const handlePrev = () => {
    if (items.length < 2) return;
    playTab();
    setDirection(-1);
    setIndex((prev) => (prev - 1 + items.length) % items.length);
  };

  const handleNext = () => {
    if (items.length < 2) return;
    playTab();
    setDirection(1);
    setIndex((prev) => (prev + 1) % items.length);
  };

  const displayProjectLabel = (proj: string) => {
    if (lang === 'en' && proj === 'Pengembangan Web Lainnya') return 'Other Web Development';
    if (lang === 'id' && proj === 'Other Web Development') return 'Pengembangan Web Lainnya';
    return proj;
  };

  return (
    <section
      id="testimoni"
      className="scroll-mt-20 border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
    >
      <ScrollReveal className="mx-auto max-w-6xl px-6 py-16 md:px-10 md:py-20">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-medium text-[var(--text-muted)]">
              {!isLoading && items.length === 0
                ? t('Standar Kerja & Testimoni', 'Standards & Testimonials')
                : t('Testimoni', 'Testimonials')}
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-medium tracking-[-0.02em] text-[var(--text-primary)] sm:text-4xl [text-wrap:balance]">
              {!isLoading && items.length === 0
                ? t(
                    'Standar kerja yang dijaga & ulasan kolaborator',
                    'Engineering standards & collaborator reviews',
                  )
                : t('Ulasan klien & kolaborator', 'Client & collaborator reviews')}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {items.length > 1 && (
              <>
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.94 }}
                  onClick={handlePrev}
                  aria-label={t('Testimoni sebelumnya', 'Previous testimonial')}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
                </motion.button>
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.94 }}
                  onClick={handleNext}
                  aria-label={t('Testimoni berikutnya', 'Next testimonial')}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
                </motion.button>
              </>
            )}

            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              onClick={handleOpenModal}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] whitespace-nowrap transition-colors hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              <MessageSquarePlus className="h-4 w-4 text-[var(--accent)]" strokeWidth={1.75} />
              {t('Tulis Testimoni', 'Write a Review')}
            </motion.button>
          </div>
        </div>

        {isLoading ? (
          <div className="mt-8 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 sm:p-10 md:p-12 space-y-5 animate-pulse">
            <div className="flex items-center gap-3">
              <div className="h-7 w-7 rounded bg-[var(--bg-subtle)]" />
              <div className="h-4 w-28 rounded bg-[var(--bg-subtle)]" />
            </div>
            <div className="space-y-2.5">
              <div className="h-6 w-3/4 rounded bg-[var(--bg-subtle)]" />
              <div className="h-6 w-1/2 rounded bg-[var(--bg-subtle)]" />
            </div>
            <div className="border-t border-[var(--border-hairline)] pt-5 flex justify-between">
              <div className="h-4 w-40 rounded bg-[var(--bg-subtle)]" />
              <div className="h-4 w-28 rounded bg-[var(--bg-subtle)]" />
            </div>
          </div>
        ) : current ? (
          <div className="mt-8 overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 sm:p-10 md:p-12">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Quote
                  className="h-7 w-7 text-[var(--accent)]/60"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <div
                  className="flex items-center gap-0.5"
                  aria-label={t(
                    `Penilaian ${current.rating} dari 5 bintang`,
                    `Rated ${current.rating} out of 5 stars`,
                  )}
                >
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-4 w-4 ${
                        i < current.rating
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-[var(--border-strong)]'
                      }`}
                      strokeWidth={1.5}
                    />
                  ))}
                </div>
              </div>

              {canDeleteCurrent && (
                <button
                  type="button"
                  onClick={() => void handleDelete(current.id)}
                  aria-label={t(
                    `Hapus testimoni dari ${current.name}`,
                    `Delete testimonial from ${current.name}`,
                  )}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-transparent px-2.5 py-1.5 text-xs text-[var(--text-muted)] transition-colors hover:border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)] hover:text-red-500 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  {t('Hapus', 'Delete')}
                </button>
              )}
            </div>

            <div className="relative mt-5 min-h-[150px]">
              <AnimatePresence mode="wait" custom={direction}>
                <motion.blockquote
                  key={current.id}
                  custom={direction}
                  initial={{ opacity: 0, x: direction > 0 ? 24 : -24 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: direction > 0 ? -24 : 24 }}
                  transition={{ duration: 0.3, ease: SLIDE_EASE }}
                  className="space-y-6"
                >
                  <p className="font-display text-xl sm:text-2xl italic font-normal leading-[1.48] text-[var(--text-primary)] max-w-3xl [text-wrap:balance]">
                    “{current.message}”
                  </p>

                  <footer className="flex flex-col gap-2 border-t border-[var(--border-hairline)] pt-5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        {current.name}
                      </p>
                      <p className="text-sm text-[var(--text-muted)]">
                        {current.role} · {formatDateLabel(current.createdAtMs)}
                      </p>
                    </div>
                    <p className="text-sm font-medium text-[var(--accent)]">
                      {t('Terkait', 'Project')}: {displayProjectLabel(current.project)}
                    </p>
                  </footer>
                </motion.blockquote>
              </AnimatePresence>
            </div>

            {items.length > 1 && (
              <div className="mt-7 flex items-center justify-between gap-4">
                <div
                  className="flex items-center gap-2"
                  role="tablist"
                  aria-label={t('Pilih testimoni', 'Select testimonial')}
                >
                  {items.map((item, i) => {
                    const isActive = i === safeIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        aria-label={t(
                          `Lihat testimoni dari ${item.name}`,
                          `View testimonial from ${item.name}`,
                        )}
                        onClick={() => {
                          playTab();
                          setDirection(i > safeIndex ? 1 : -1);
                          setIndex(i);
                        }}
                        className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                          isActive
                            ? 'w-7 bg-[var(--accent)]'
                            : 'w-2 bg-[var(--border-strong)] hover:bg-[var(--text-muted)]'
                        }`}
                      />
                    );
                  })}
                </div>
                <span className="tabular-nums text-xs text-[var(--text-muted)]">
                  {safeIndex + 1} / {items.length}
                </span>
              </div>
            )}
          </div>
        ) : (
          <div className="mt-8 overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
            <div className="grid grid-cols-1 divide-y divide-[var(--border-hairline)] md:grid-cols-3 md:divide-x md:divide-y-0">
              <div className="p-6 sm:p-7">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                  <Code2 className="h-4 w-4" strokeWidth={1.75} />
                </span>
                <h3 className="mt-4 text-sm font-semibold text-[var(--text-primary)]">
                  {t('Kode Modular & Terawat', 'Clean, Modular Architecture')}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {t(
                    'Struktur React & TypeScript rapi yang siap dikembangkan oleh tim internal Anda di masa depan.',
                    'Maintainable React and TypeScript modules structured cleanly for future handoff or expansion.',
                  )}
                </p>
              </div>

              <div className="p-6 sm:p-7">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                  <Layers className="h-4 w-4" strokeWidth={1.75} />
                </span>
                <h3 className="mt-4 text-sm font-semibold text-[var(--text-primary)]">
                  {t('Pembaruan Bertahap yang Jelas', 'Transparent Milestone Delivery')}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {t(
                    'Setiap tahap dilengkapi pratinjau langsung agar revisi desain maupun alur cepat disepakati.',
                    'Every milestone ships with a live preview link so design and UX feedback happen early.',
                  )}
                </p>
              </div>

              <div className="p-6 sm:p-7">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                  <Gauge className="h-4 w-4" strokeWidth={1.75} />
                </span>
                <h3 className="mt-4 text-sm font-semibold text-[var(--text-primary)]">
                  {t('Performa & Responsif Nyata', 'Tuned Performance & Responsiveness')}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {t(
                    'Dioptimalkan untuk muat cepat, animasi halus, serta kontras nyaman di desktop dan ponsel.',
                    'Optimized for fast initial load, smooth composited motion, and mobile-ready contrast.',
                  )}
                </p>
              </div>
            </div>

            <div className="flex flex-col items-start justify-between gap-3 border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)]/60 px-6 py-4 sm:flex-row sm:items-center sm:px-7">
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                {t(
                  'Pernah berkolaborasi atau memakai salah satu aplikasi di atas? Bagikan ulasan terverifikasi Anda.',
                  'Worked together or tried one of the apps above? Share a verified review for future visitors.',
                )}
              </p>
              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                onClick={handleOpenModal}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[var(--accent-hover)] cursor-pointer"
              >
                <MessageSquarePlus className="h-3.5 w-3.5" strokeWidth={1.75} />
                {t('Tulis Ulasan Pertama', 'Write First Review')}
              </motion.button>
            </div>
          </div>
        )}
      </ScrollReveal>

      {/* Interactive Submit Testimonial Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="testimonial-modal-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={handleCloseModal}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
            />

            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.97 }}
              transition={{ duration: 0.26, ease: SLIDE_EASE }}
              className="relative z-10 w-full max-w-lg rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 sm:p-8 shadow-2xl will-change-transform"
            >
              <div className="flex items-start justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
                <div>
                  <h3
                    id="testimonial-modal-title"
                    className="font-display text-2xl font-medium text-[var(--text-primary)]"
                  >
                    {t('Tulis Testimoni', 'Write a Review')}
                  </h3>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    {t(
                      'Tersimpan di database bersama agar ulasan klien terlihat semua pengunjung.',
                      'Saved to a shared database so verified reviews are visible to all visitors.',
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCloseModal}
                  aria-label={t('Tutup form testimoni', 'Close testimonial form')}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
                >
                  <X className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </div>

              {!authReady ? (
                <div className="py-10 text-center text-sm text-[var(--text-muted)]">
                  {t('Memeriksa sesi akun...', 'Checking account session...')}
                </div>
              ) : !user ? (
                <div className="mt-6 space-y-5">
                  <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-5">
                    <p className="text-sm font-medium text-[var(--text-primary)]">
                      {t(
                        'Verifikasi akun Google diperlukan',
                        'Google sign-in required to verify reviews',
                      )}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {t(
                        'Untuk menjaga keaslian ulasan tanpa spam, pengirim testimoni masuk terlebih dahulu lewat Google. Alamat email Anda tidak ditampilkan secara publik.',
                        'To keep client reviews authentic and spam-free, reviewers sign in with Google first. Your email address is never displayed publicly.',
                      )}
                    </p>
                  </div>

                  {error && (
                    <p role="alert" className="text-xs font-medium text-red-500">
                      {error}
                    </p>
                  )}

                  <div className="flex justify-end gap-2.5">
                    <button
                      type="button"
                      onClick={handleCloseModal}
                      className="rounded-lg border border-[var(--border-hairline)] px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                    >
                      {t('Batal', 'Cancel')}
                    </button>
                    <button
                      type="button"
                      disabled={isSigningIn}
                      onClick={() => void handleGoogleSignIn()}
                      className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
                    >
                      <LogIn className="h-4 w-4" strokeWidth={1.75} />
                      {isSigningIn
                        ? t('Menghubungkan...', 'Connecting...')
                        : t('Masuk dengan Google', 'Sign in with Google')}
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
                  <div className="flex items-center justify-between rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs">
                    <span className="text-[var(--text-secondary)] truncate">
                      {t('Masuk sebagai', 'Signed in as')}{' '}
                      <strong className="font-medium text-[var(--text-primary)]">
                        {user.displayName || user.email}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleSignOut()}
                      className="inline-flex items-center gap-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] shrink-0 cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
                      {t('Keluar', 'Sign out')}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="t-name"
                        className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                      >
                        {t('Nama Anda', 'Your Name')}
                      </label>
                      <input
                        id="t-name"
                        type="text"
                        maxLength={TESTIMONIAL_CONSTRAINTS.nameMax}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder={t('Nama lengkap', 'Full name')}
                        className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="t-role"
                        className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                      >
                        {t('Peran / Instansi (Opsional)', 'Role / Organization (Optional)')}
                      </label>
                      <input
                        id="t-role"
                        type="text"
                        maxLength={TESTIMONIAL_CONSTRAINTS.roleMax}
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        placeholder={t('Contoh: Pemilik Usaha', 'e.g. Product Lead')}
                        className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="t-project"
                        className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                      >
                        {t('Terkait Proyek', 'Related Project')}
                      </label>
                      <select
                        id="t-project"
                        value={project}
                        onChange={(e) => setProject(e.target.value)}
                        className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
                      >
                        <option value="ClipForge AI">ClipForge AI</option>
                        <option value="Nusakala">Nusakala</option>
                        <option value="Aman QR">Aman QR</option>
                        <option value="KasirLoka">KasirLoka</option>
                        <option
                          value={
                            lang === 'en' ? 'Other Web Development' : 'Pengembangan Web Lainnya'
                          }
                        >
                          {t('Pengembangan Web Lainnya', 'Other Web Development')}
                        </option>
                      </select>
                    </div>

                    <div>
                      <p className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                        {t('Penilaian', 'Rating')}
                      </p>
                      <div className="flex h-[42px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => {
                              playTab();
                              setRating(star);
                            }}
                            aria-label={t(`Beri ${star} bintang`, `Rate ${star} stars`)}
                            className="cursor-pointer transition-transform hover:scale-110"
                          >
                            <Star
                              className={`h-5 w-5 ${
                                star <= rating
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-[var(--text-muted)]'
                              }`}
                              strokeWidth={1.5}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label
                        htmlFor="t-message"
                        className="block text-xs font-medium text-[var(--text-secondary)]"
                      >
                        {t('Ulasan Anda', 'Your Review')}
                      </label>
                      <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
                        {message.length}/{TESTIMONIAL_CONSTRAINTS.messageMax}
                      </span>
                    </div>
                    <textarea
                      id="t-message"
                      rows={4}
                      maxLength={TESTIMONIAL_CONSTRAINTS.messageMax}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder={t(
                        'Ceritakan pengalaman bekerja sama atau menggunakan hasil karya Irsya...',
                        'Share your experience collaborating with Irsya or using one of his web products...',
                      )}
                      className="w-full resize-none rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
                    />
                  </div>

                  {error && (
                    <p role="alert" className="text-xs font-medium text-red-500">
                      {error}
                    </p>
                  )}

                  <div className="flex justify-end gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={handleCloseModal}
                      className="rounded-lg border border-[var(--border-hairline)] px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                    >
                      {t('Batal', 'Cancel')}
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
                    >
                      {isSubmitting
                        ? t('Menyimpan...', 'Saving...')
                        : t('Simpan Testimoni', 'Publish Review')}
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}

export function TestimonialSection(props: TestimonialSectionProps) {
  return (
    <TestimonialErrorBoundary>
      <TestimonialSectionInner {...props} />
    </TestimonialErrorBoundary>
  );
}
