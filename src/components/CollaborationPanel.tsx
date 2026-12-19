import { Component, type FormEvent, type ReactNode, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  HelpCircle,
  Lightbulb,
  LogIn,
  LogOut,
  MessageSquarePlus,
  PencilLine,
  Radio,
  ThumbsUp,
  Trash2,
  Users,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  useCollab,
  type CollabEntryType,
  type CollabNoteItem,
  type CollabRoomId,
} from '../contexts/CollabContext';
import { useLanguage } from '../contexts/LanguageContext';
import { ADMIN_EMAIL, COLLAB_CONSTRAINTS } from '../lib/firebase';
import { playClick, playOpen, playSuccess, playTab } from '../utils/sound';

interface CollaborationPanelProps {
  roomId: CollabRoomId;
  activeSectionLabel: string;
  sectionOptions: string[];
  onNotify?: (message: string, type?: 'success' | 'info') => void;
}

class CollabPanelErrorBoundary extends Component<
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
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-5 text-sm text-[var(--text-secondary)]">
          Koneksi ruang kolaborasi real-time sedang diperbarui. Silakan tutup dan buka kembali panel sebentar lagi.
        </div>
      );
    }
    return this.props.children;
  }
}

const ENTRY_TYPE_META = {
  insight: {
    idLabel: 'Insight Teknis',
    enLabel: 'Technical Insight',
    icon: Lightbulb,
  },
  question: {
    idLabel: 'Pertanyaan',
    enLabel: 'Question',
    icon: HelpCircle,
  },
  feedback: {
    idLabel: 'Saran Perbaikan',
    enLabel: 'Improvement Note',
    icon: PencilLine,
  },
} as const;

function CollaborationPanelInner({
  roomId,
  activeSectionLabel,
  sectionOptions,
  onNotify,
}: CollaborationPanelProps) {
  const { lang, t } = useLanguage();
  const {
    user,
    authReady,
    isLoading,
    isLiveConnected,
    syncError,
    hasMoreNotes,
    isLoadingMoreNotes,
    loadMoreNotes,
    signInWithGoogle,
    signOutGoogle,
    getRoomNotes,
    getRoomPresence,
    getVoteCount,
    hasUserVoted,
    createNote,
    updateNote,
    toggleResolveNote,
    deleteNote,
    toggleVote,
    setPresence,
    clearPresence,
  } = useCollab();

  const [filterType, setFilterType] = useState<'all' | CollabEntryType>('all');
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);

  // Form fields
  const [authorName, setAuthorName] = useState('');
  const [authorRole, setAuthorRole] = useState('');
  const [entryType, setEntryType] = useState<CollabEntryType>('insight');
  const [sectionAnchor, setSectionAnchor] = useState(sectionOptions[0] ?? 'Ringkasan');
  const [content, setContent] = useState('');
  const [formError, setFormError] = useState('');
  const [actionError, setActionError] = useState<Error | null>(null);

  if (syncError) {
    throw syncError;
  }
  if (actionError) {
    throw actionError;
  }

  const defaultSectionAnchor = sectionOptions[0] ?? 'Ringkasan';
  useEffect(() => {
    setSectionAnchor(defaultSectionAnchor);
    setEditingNoteId(null);
    setContent('');
    setFormError('');
  }, [roomId, defaultSectionAnchor]);

  useEffect(() => {
    if (user?.displayName && !authorName) {
      setAuthorName(user.displayName.slice(0, COLLAB_CONSTRAINTS.authorNameMax));
    }
  }, [user, authorName]);

  // Register live presence when signed-in user views this room
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) return;
    void setPresence(roomId, activeSectionLabel).catch((err) => {
      setActionError(err instanceof Error ? err : new Error(String(err)));
    });
  }, [authReady, user, roomId, activeSectionLabel, setPresence]);

  useEffect(() => {
    return () => {
      void clearPresence(roomId);
    };
  }, [roomId, clearPresence]);

  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const roomNotes = getRoomNotes(roomId);
  const activePresence = getRoomPresence(roomId, nowMs);

  const visibleNotes = useMemo(() => {
    const base =
      filterType === 'all' ? roomNotes : roomNotes.filter((item) => item.entryType === filterType);
    return [...base].sort((a, b) => {
      if (a.resolved !== b.resolved) return a.resolved ? 1 : -1;
      const voteDiff = getVoteCount(b.id) - getVoteCount(a.id);
      if (voteDiff !== 0) return voteDiff;
      return b.createdAtMs - a.createdAtMs;
    });
  }, [roomNotes, filterType, getVoteCount]);

  const formatRelativeTime = (ms: number) => {
    const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
    if (diffSec < 60) return t('Baru saja', 'Just now');
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return t(`${diffMin} mnt lalu`, `${diffMin}m ago`);
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) return t(`${diffHours} jam lalu`, `${diffHours}h ago`);
    return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'id-ID', {
      day: 'numeric',
      month: 'short',
    }).format(new Date(ms));
  };

  const handleGoogleLogin = async () => {
    playClick();
    setIsSigningIn(true);
    setFormError('');
    try {
      const loggedIn = await signInWithGoogle();
      if (loggedIn?.displayName && !authorName) {
        setAuthorName(loggedIn.displayName.slice(0, COLLAB_CONSTRAINTS.authorNameMax));
      }
      playSuccess();
      setIsComposerOpen(true);
    } catch {
      setFormError(
        t(
          'Proses masuk Google dibatalkan atau gagal. Silakan coba lagi.',
          'Google sign-in was cancelled or failed. Please try again.',
        ),
      );
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleStartEdit = (note: CollabNoteItem) => {
    playTab();
    setEditingNoteId(note.id);
    setEntryType(note.entryType);
    setSectionAnchor(note.sectionAnchor);
    setContent(note.content);
    setFormError('');
    setIsComposerOpen(true);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user || !user.emailVerified) {
      setFormError(
        t(
          'Silakan masuk dengan akun Google terverifikasi terlebih dahulu.',
          'Please sign in with a verified Google account first.',
        ),
      );
      return;
    }

    const cleanName = (authorName.trim() || user.displayName || '').slice(
      0,
      COLLAB_CONSTRAINTS.authorNameMax,
    );
    const cleanRole = (authorRole.trim() || t('Pengunjung / Rekan', 'Visitor / Peer')).slice(
      0,
      COLLAB_CONSTRAINTS.authorRoleMax,
    );
    const cleanContent = content.trim().slice(0, COLLAB_CONSTRAINTS.contentMax);

    if (cleanName.length < COLLAB_CONSTRAINTS.authorNameMin) {
      setFormError(
        t(
          `Nama minimal ${COLLAB_CONSTRAINTS.authorNameMin} karakter.`,
          `Name must be at least ${COLLAB_CONSTRAINTS.authorNameMin} characters.`,
        ),
      );
      return;
    }

    if (cleanContent.length < COLLAB_CONSTRAINTS.contentMin) {
      setFormError(
        t(
          `Catatan minimal ${COLLAB_CONSTRAINTS.contentMin} karakter.`,
          `Annotation must be at least ${COLLAB_CONSTRAINTS.contentMin} characters.`,
        ),
      );
      return;
    }

    setIsSubmitting(true);
    setFormError('');
    try {
      if (editingNoteId) {
        const current = roomNotes.find((n) => n.id === editingNoteId);
        await updateNote(editingNoteId, {
          content: cleanContent,
          entryType,
          sectionAnchor,
          resolved: current?.resolved ?? false,
        });
        playSuccess();
        onNotify?.(
          t('Catatan kolaborasi diperbarui secara real-time.', 'Collaborative note updated in real time.'),
          'success',
        );
      } else {
        await createNote({
          roomId,
          authorName: cleanName,
          authorRole: cleanRole,
          entryType,
          sectionAnchor,
          content: cleanContent,
        });
        playSuccess();
        onNotify?.(
          t('Catatan kolaborasi dikirim secara real-time.', 'Collaborative note published in real time.'),
          'success',
        );
      }
      setEditingNoteId(null);
      setContent('');
      setIsComposerOpen(false);
    } catch (err) {
      setActionError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVote = async (entryId: string) => {
    if (!user || !user.emailVerified) {
      setIsComposerOpen(true);
      onNotify?.(
        t(
          'Masuk dengan Google terlebih dahulu untuk memberi dukungan (+1).',
          'Sign in with Google first to endorse (+1).',
        ),
        'info',
      );
      return;
    }
    playTab();
    try {
      await toggleVote(entryId, roomId);
    } catch (err) {
      setActionError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleToggleResolve = async (note: CollabNoteItem) => {
    playTab();
    try {
      await toggleResolveNote(note.id, !note.resolved);
      onNotify?.(
        !note.resolved
          ? t('Ditandai selesai.', 'Marked as resolved.')
          : t('Dibuka kembali.', 'Reopened.'),
        'info',
      );
    } catch (err) {
      setActionError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleDelete = async (entryId: string) => {
    playClick();
    try {
      await deleteNote(entryId);
      if (editingNoteId === entryId) {
        setEditingNoteId(null);
        setContent('');
      }
      onNotify?.(t('Catatan dihapus.', 'Annotation deleted.'), 'info');
    } catch (err) {
      setActionError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  return (
    <div className="space-y-5">
      {/* Live Collaboration Header + Active Presence Strip */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                <Radio className="h-3.5 w-3.5" strokeWidth={1.75} />
                {t('Kolaborasi Real-Time', 'Real-Time Collaboration')}
              </span>
              {isLiveConnected && (
                <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  {t('Sinkron Langsung', 'Live Sync')}
                </span>
              )}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              {t(
                'Tambahkan catatan teknis, pertanyaan arsitektur, atau saran perbaikan yang langsung tersinkronisasi bagi seluruh pengunjung.',
                'Leave technical insights, architecture questions, or improvement notes synced live across all visitors.',
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              playOpen();
              setEditingNoteId(null);
              setIsComposerOpen((prev) => !prev);
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-medium text-white whitespace-nowrap transition-colors hover:bg-[var(--accent-hover)] shrink-0 cursor-pointer"
          >
            <MessageSquarePlus className="h-3.5 w-3.5" strokeWidth={1.75} />
            {isComposerOpen
              ? t('Tutup Form', 'Close Composer')
              : t('Tambah Catatan', 'Add Annotation')}
          </button>
        </div>

        {/* Real Active Presence Strip */}
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3 text-xs text-[var(--text-muted)]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-secondary)]">
              <Users className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.75} />
              {t('Sedang melihat:', 'Active in room:')}
            </span>
            {activePresence.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5">
                {activePresence.slice(0, 6).map((person) => (
                  <span
                    key={person.id}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] text-[var(--text-primary)]"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    <span>{person.authorName}</span>
                    <span className="text-[var(--text-muted)]">· {person.activeSection}</span>
                  </span>
                ))}
                {activePresence.length > 6 && (
                  <span className="text-[11px] font-mono-num">
                    +{activePresence.length - 6}
                  </span>
                )}
              </div>
            ) : (
              <span>
                {user
                  ? t('Menghubungkan status kehadiran...', 'Connecting presence...')
                  : t(
                      'Masuk dengan Google untuk tampil sebagai kolaborator aktif',
                      'Sign in with Google to appear as an active collaborator',
                    )}
              </span>
            )}
          </div>

          <span className="font-mono-num text-[11px]">
            {roomNotes.length} {t('catatan tersimpan', 'saved notes')}
          </span>
        </div>
      </div>

      {/* Collapsible Composer / Google Auth Gate */}
      <AnimatePresence initial={false}>
        {isComposerOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-4 sm:p-5">
              {!authReady ? (
                <p className="text-xs text-[var(--text-muted)]">
                  {t('Memeriksa sesi Google...', 'Checking Google session...')}
                </p>
              ) : !user ? (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="max-w-md">
                    <p className="text-sm font-medium text-[var(--text-primary)]">
                      {t(
                        'Masuk dengan Google untuk berkolaborasi langsung',
                        'Sign in with Google to collaborate live',
                      )}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {t(
                        'Nama tampilan Anda digunakan agar kolaborator lain mengenali catatan atau pertanyaan Anda. Email tidak ditampilkan secara publik.',
                        'Your display name identifies your annotations and live presence. Your email is never exposed publicly.',
                      )}
                    </p>
                    {formError && <p className="mt-2 text-xs text-red-500">{formError}</p>}
                  </div>
                  <button
                    type="button"
                    disabled={isSigningIn}
                    onClick={() => void handleGoogleLogin()}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer shrink-0"
                  >
                    <LogIn className="h-3.5 w-3.5" strokeWidth={1.75} />
                    {isSigningIn
                      ? t('Menghubungkan...', 'Connecting...')
                      : t('Masuk dengan Google', 'Sign in with Google')}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[var(--text-secondary)]">
                      {editingNoteId
                        ? t('Mengedit catatan sebagai', 'Editing note as')
                        : t('Berkolaborasi sebagai', 'Collaborating as')}{' '}
                      <strong className="font-medium text-[var(--text-primary)]">
                        {user.displayName || user.email}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => void signOutGoogle()}
                      className="inline-flex items-center gap-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <LogOut className="h-3 w-3" strokeWidth={1.75} />
                      {t('Keluar', 'Sign out')}
                    </button>
                  </div>

                  {!editingNoteId && (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor={`collab-name-${roomId}`}
                          className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                        >
                          {t('Nama Tampilan', 'Display Name')}
                        </label>
                        <input
                          id={`collab-name-${roomId}`}
                          type="text"
                          maxLength={COLLAB_CONSTRAINTS.authorNameMax}
                          value={authorName}
                          onChange={(e) => setAuthorName(e.target.value)}
                          placeholder={t('Nama Anda', 'Your name')}
                          className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`collab-role-${roomId}`}
                          className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                        >
                          {t('Peran / Keahlian', 'Role / Specialty')}
                        </label>
                        <input
                          id={`collab-role-${roomId}`}
                          type="text"
                          maxLength={COLLAB_CONSTRAINTS.authorRoleMax}
                          value={authorRole}
                          onChange={(e) => setAuthorRole(e.target.value)}
                          placeholder={t('Contoh: Frontend Engineer', 'e.g. Frontend Engineer')}
                          className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor={`collab-type-${roomId}`}
                        className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                      >
                        {t('Jenis Catatan', 'Annotation Type')}
                      </label>
                      <select
                        id={`collab-type-${roomId}`}
                        value={entryType}
                        onChange={(e) => setEntryType(e.target.value as CollabEntryType)}
                        className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                      >
                        {COLLAB_CONSTRAINTS.allowedEntryTypes.map((typeKey) => (
                          <option
                            key={typeKey}
                            value={typeKey}
                            className="bg-[var(--bg-surface)] text-[var(--text-primary)]"
                          >
                            {lang === 'en'
                              ? ENTRY_TYPE_META[typeKey].enLabel
                              : ENTRY_TYPE_META[typeKey].idLabel}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor={`collab-anchor-${roomId}`}
                        className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                      >
                        {t('Bagian Terkait', 'Target Section')}
                      </label>
                      <select
                        id={`collab-anchor-${roomId}`}
                        value={sectionAnchor}
                        onChange={(e) => setSectionAnchor(e.target.value)}
                        className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                      >
                        {sectionOptions.map((sec) => (
                          <option
                            key={sec}
                            value={sec}
                            className="bg-[var(--bg-surface)] text-[var(--text-primary)]"
                          >
                            {sec}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label
                        htmlFor={`collab-content-${roomId}`}
                        className="block text-xs font-medium text-[var(--text-secondary)]"
                      >
                        {t('Isi Catatan / Pertanyaan', 'Annotation / Question')}
                      </label>
                      <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
                        {content.length}/{COLLAB_CONSTRAINTS.contentMax}
                      </span>
                    </div>
                    <textarea
                      id={`collab-content-${roomId}`}
                      rows={3}
                      maxLength={COLLAB_CONSTRAINTS.contentMax}
                      value={content}
                      onChange={(e) => {
                        setContent(e.target.value);
                        if (formError) setFormError('');
                      }}
                      placeholder={t(
                        'Tulis catatan teknis, pertanyaan implementasi, atau usulan peningkatan...',
                        'Share a technical observation, implementation question, or improvement idea...',
                      )}
                      className="w-full resize-none rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>

                  {formError && (
                    <p role="alert" className="text-xs font-medium text-red-500">
                      {formError}
                    </p>
                  )}

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playClick();
                        setEditingNoteId(null);
                        setContent('');
                        setIsComposerOpen(false);
                      }}
                      className="rounded-lg border border-[var(--border-hairline)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                    >
                      {t('Batal', 'Cancel')}
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
                    >
                      {isSubmitting
                        ? t('Menyinkronkan...', 'Syncing...')
                        : editingNoteId
                          ? t('Simpan Perubahan', 'Save Changes')
                          : t('Kirim Real-Time', 'Publish Live')}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label={t('Filter jenis catatan kolaborasi', 'Filter collaboration annotations')}
          className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-1"
        >
          {(['all', 'insight', 'question', 'feedback'] as const).map((typeKey) => {
            const active = filterType === typeKey;
            const label =
              typeKey === 'all'
                ? t('Semua', 'All')
                : lang === 'en'
                  ? ENTRY_TYPE_META[typeKey].enLabel
                  : ENTRY_TYPE_META[typeKey].idLabel;
            return (
              <button
                key={typeKey}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  playTab();
                  setFilterType(typeKey);
                }}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--accent)] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Feed of Collaborative Notes */}
      {isLoading ? (
        <div className="space-y-3 animate-pulse">
          <div className="h-24 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]" />
          <div className="h-24 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]" />
        </div>
      ) : visibleNotes.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)]/50 px-5 py-7 text-center">
          <p className="text-sm font-medium text-[var(--text-primary)]">
            {t('Belum ada catatan kolaborasi di topik ini', 'No collaborative notes here yet')}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {t(
              'Mulai diskusi teknis, ajukan pertanyaan arsitektur, atau tinggalkan masukan pertama Anda.',
              'Start a technical discussion, ask an architecture question, or share the first improvement note.',
            )}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleNotes.map((note) => {
            const meta = ENTRY_TYPE_META[note.entryType] ?? ENTRY_TYPE_META.insight;
            const TypeIcon = meta.icon;
            const voteCount = getVoteCount(note.id);
            const voted = hasUserVoted(note.id);
            const isAuthor = Boolean(user && user.emailVerified && user.uid === note.authorId);
            const isAdminUser = Boolean(
              user && user.emailVerified && user.email === ADMIN_EMAIL,
            );
            const canModify = isAuthor || isAdminUser;

            return (
              <motion.div
                layout
                key={note.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={`rounded-xl border p-4 transition-colors ${
                  note.resolved
                    ? 'border-[var(--border-hairline)] bg-[var(--bg-canvas)]/40 opacity-80'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)]'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 font-medium text-[var(--text-primary)]">
                      <TypeIcon className="h-3 w-3 text-[var(--accent)]" strokeWidth={1.75} />
                      {lang === 'en' ? meta.enLabel : meta.idLabel}
                    </span>
                    <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)]">
                      {note.sectionAnchor}
                    </span>
                    {note.resolved && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/12 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" strokeWidth={1.75} />
                        {t('Selesai', 'Resolved')}
                      </span>
                    )}
                  </div>

                  <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
                    {formatRelativeTime(note.createdAtMs)}
                  </span>
                </div>

                <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-primary)] whitespace-pre-line">
                  {note.content}
                </p>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-2.5 text-xs">
                  <div className="text-[var(--text-muted)]">
                    <span className="font-medium text-[var(--text-secondary)]">
                      {note.authorName}
                    </span>{' '}
                    · {note.authorRole}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void handleVote(note.id)}
                      aria-pressed={voted}
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                        voted
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <ThumbsUp className="h-3 w-3" strokeWidth={1.75} />
                      <span className="font-mono-num">{voteCount}</span>
                    </button>

                    {canModify && (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleToggleResolve(note)}
                          className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                        >
                          <CheckCircle2 className="h-3 w-3" strokeWidth={1.75} />
                          {note.resolved ? t('Buka lagi', 'Reopen') : t('Tandai Selesai', 'Resolve')}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStartEdit(note)}
                          aria-label={t('Edit catatan', 'Edit note')}
                          className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                        >
                          <Edit3 className="h-3 w-3" strokeWidth={1.75} />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(note.id)}
                          aria-label={t('Hapus catatan', 'Delete note')}
                          className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-red-500 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" strokeWidth={1.75} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}

          {hasMoreNotes && (
            <div className="pt-2 text-center">
              <button
                type="button"
                disabled={isLoadingMoreNotes}
                onClick={() => {
                  playClick();
                  void loadMoreNotes().catch((err) => {
                    setActionError(err instanceof Error ? err : new Error(String(err)));
                  });
                }}
                className="inline-flex items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] disabled:opacity-60 cursor-pointer"
              >
                {isLoadingMoreNotes
                  ? t('Memuat catatan lebih lama...', 'Loading earlier notes...')
                  : t('Muat catatan lebih lama', 'Load earlier notes')}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function CollaborationPanel(props: CollaborationPanelProps) {
  return (
    <CollabPanelErrorBoundary>
      <CollaborationPanelInner {...props} />
    </CollabPanelErrorBoundary>
  );
}
