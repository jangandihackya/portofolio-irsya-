import { Component, type ReactNode, useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  type Timestamp,
} from 'firebase/firestore';
import { Archive, CheckCircle2, Inbox, Mail, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCollab } from '../contexts/CollabContext';
import { useLanguage } from '../contexts/LanguageContext';
import {
  ADMIN_EMAIL,
  OperationType,
  db,
  handleFirestoreError,
  type InquiryStatus,
} from '../lib/firebase';
import { playClick, playTab } from '../utils/sound';

interface InquiryItem {
  id: string;
  senderName: string;
  senderContact: string;
  projectType: string;
  message: string;
  status: InquiryStatus;
  createdAtMs: number;
}

interface AdminInboxModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNotify?: (message: string, type?: 'success' | 'info') => void;
}

class AdminInboxErrorBoundary extends Component<
  { children: ReactNode; onClose: () => void },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="max-w-md rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--text-secondary)]">
            <p>Gagal memuat kotak masuk admin. Pastikan Anda masuk dengan akun Google admin yang terverifikasi.</p>
            <button
              type="button"
              onClick={this.props.onClose}
              className="mt-4 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function AdminInboxModalInner({ isOpen, onClose, onNotify }: AdminInboxModalProps) {
  const { lang, t } = useLanguage();
  const { user, authReady } = useCollab();
  const isVerifiedAdmin = Boolean(
    authReady && user && user.emailVerified && user.email === ADMIN_EMAIL,
  );

  const [inquiries, setInquiries] = useState<InquiryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<'all' | InquiryStatus>('all');
  const [asyncError, setAsyncError] = useState<Error | null>(null);

  if (asyncError) {
    throw asyncError;
  }

  useEffect(() => {
    if (!isOpen || !isVerifiedAdmin) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const q = query(collection(db, 'inquiries'), orderBy('createdAt', 'desc'), limit(50));
    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const next: InquiryItem[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          const ts = d.createdAt as Timestamp | undefined;
          const rawStatus = String(d.status ?? 'new');
          const status: InquiryStatus =
            rawStatus === 'replied' || rawStatus === 'archived' ? rawStatus : 'new';
          return {
            id: docSnap.id,
            senderName: String(d.senderName ?? ''),
            senderContact: String(d.senderContact ?? ''),
            projectType: String(d.projectType ?? ''),
            message: String(d.message ?? ''),
            status,
            createdAtMs: ts?.toMillis ? ts.toMillis() : Date.now(),
          };
        });
        setInquiries(next);
        setIsLoading(false);
      },
      (err) => {
        setIsLoading(false);
        try {
          handleFirestoreError(err, OperationType.LIST, 'inquiries');
        } catch (structured) {
          setAsyncError(structured instanceof Error ? structured : new Error(String(structured)));
        }
      },
    );

    return unsub;
  }, [isOpen, isVerifiedAdmin]);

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

  const filteredInquiries = useMemo(() => {
    if (filterStatus === 'all') return inquiries;
    return inquiries.filter((item) => item.status === filterStatus);
  }, [inquiries, filterStatus]);

  const counts = useMemo(
    () => ({
      all: inquiries.length,
      new: inquiries.filter((i) => i.status === 'new').length,
      replied: inquiries.filter((i) => i.status === 'replied').length,
      archived: inquiries.filter((i) => i.status === 'archived').length,
    }),
    [inquiries],
  );

  const handleStatusChange = async (id: string, nextStatus: InquiryStatus) => {
    playTab();
    const path = `inquiries/${id}`;
    try {
      await updateDoc(doc(db, 'inquiries', id), { status: nextStatus });
      onNotify?.(t('Status pesan diperbarui.', 'Inquiry status updated.'), 'success');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, path);
      } catch (structured) {
        setAsyncError(structured instanceof Error ? structured : new Error(String(structured)));
      }
    }
  };

  const handleDelete = async (id: string) => {
    playClick();
    const path = `inquiries/${id}`;
    try {
      await deleteDoc(doc(db, 'inquiries', id));
      onNotify?.(t('Pesan dihapus.', 'Inquiry deleted.'), 'info');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, path);
      } catch (structured) {
        setAsyncError(structured instanceof Error ? structured : new Error(String(structured)));
      }
    }
  };

  const formatDate = (ms: number) =>
    new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'id-ID', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ms));

  return (
    <AnimatePresence>
      {isOpen && isVerifiedAdmin && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={() => {
            playClick();
            onClose();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-inbox-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-6 py-4">
              <div className="flex items-center gap-2.5">
                <Inbox className="h-5 w-5 text-[var(--accent)]" strokeWidth={1.75} />
                <div>
                  <h2
                    id="admin-inbox-title"
                    className="font-display text-lg font-medium text-[var(--text-primary)]"
                  >
                    {t('Kotak Masuk Klien (Admin)', 'Client Inbox (Admin)')}
                  </h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    {t(
                      'Hanya dapat diakses oleh akun admin terverifikasi.',
                      'Accessible only to verified admin account.',
                    )}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  playClick();
                  onClose();
                }}
                aria-label={t('Tutup kotak masuk', 'Close inbox')}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            {/* Filter tabs */}
            <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/60 px-6 py-3">
              {(
                [
                  { id: 'all', label: t('Semua', 'All'), count: counts.all },
                  { id: 'new', label: t('Baru', 'New'), count: counts.new },
                  { id: 'replied', label: t('Dibalas', 'Replied'), count: counts.replied },
                  { id: 'archived', label: t('Arsip', 'Archived'), count: counts.archived },
                ] as const
              ).map((tab) => {
                const active = filterStatus === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      playTab();
                      setFilterStatus(tab.id);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--accent)] text-white'
                        : 'border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className="font-mono-num text-[11px] opacity-80">{tab.count}</span>
                  </button>
                );
              })}
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6">
              {isLoading ? (
                <div className="space-y-3 animate-pulse">
                  <div className="h-24 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]" />
                  <div className="h-24 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]" />
                </div>
              ) : filteredInquiries.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)]/50 px-6 py-10 text-center">
                  <Mail className="mx-auto h-6 w-6 text-[var(--text-muted)]" strokeWidth={1.5} />
                  <p className="mt-2 text-sm font-medium text-[var(--text-primary)]">
                    {t('Belum ada pesan di kategori ini.', 'No inquiries in this category yet.')}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredInquiries.map((item, idx) => (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.24,
                        delay: Math.min(idx * 0.04, 0.2),
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-medium text-[var(--text-primary)]">
                              {item.senderName}
                            </span>
                            <span className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)]">
                              {item.projectType}
                            </span>
                            <span
                              className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${
                                item.status === 'new'
                                  ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                                  : item.status === 'replied'
                                    ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                                    : 'bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                              }`}
                            >
                              {item.status === 'new'
                                ? t('Baru', 'New')
                                : item.status === 'replied'
                                  ? t('Dibalas', 'Replied')
                                  : t('Diarsipkan', 'Archived')}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                            {t('Kontak:', 'Contact:')} {item.senderContact}
                          </p>
                        </div>

                        <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
                          {formatDate(item.createdAtMs)}
                        </span>
                      </div>

                      <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[var(--text-primary)]">
                        {item.message}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center justify-end gap-2 border-t border-[var(--border-hairline)] pt-2.5">
                        {item.status !== 'replied' && (
                          <button
                            type="button"
                            onClick={() => void handleStatusChange(item.id, 'replied')}
                            className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" strokeWidth={1.75} />
                            {t('Tandai Dibalas', 'Mark Replied')}
                          </button>
                        )}
                        {item.status !== 'archived' && (
                          <button
                            type="button"
                            onClick={() => void handleStatusChange(item.id, 'archived')}
                            className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                          >
                            <Archive className="h-3.5 w-3.5" strokeWidth={1.75} />
                            {t('Arsipkan', 'Archive')}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleDelete(item.id)}
                          aria-label={t('Hapus pesan', 'Delete inquiry')}
                          className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs text-[var(--text-muted)] hover:text-red-500 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                          {t('Hapus', 'Delete')}
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function AdminInboxModal(props: AdminInboxModalProps) {
  return (
    <AdminInboxErrorBoundary onClose={props.onClose}>
      <AdminInboxModalInner {...props} />
    </AdminInboxErrorBoundary>
  );
}
