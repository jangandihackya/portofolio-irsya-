import { Component, type FormEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { collection, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { CheckCircle2, Mail, MessageCircle, Send } from 'lucide-react';
import { DEVELOPER_PROFILE } from '../data/portfolioData';
import { useLanguage } from '../contexts/LanguageContext';
import { INQUIRY_CONSTRAINTS, OperationType, db, handleFirestoreError } from '../lib/firebase';
import { playClick, playSuccess } from '../utils/sound';

interface QuickContactFormProps {
  onSent?: (channel: 'database' | 'whatsapp' | 'email') => void;
  prefilledMessage?: string;
  prefilledType?: string;
  prefillNonce?: number;
}

const SUBMIT_COOLDOWN_MS = 30_000;
const MIN_HUMAN_FILL_MS = 2_500;
const COOLDOWN_STORAGE_KEY = 'irsya_contact_last_sent_at';

const PROJECT_TYPES_ID = [
  'Landing Page',
  'Aplikasi Web',
  'Dashboard & SaaS',
  'Integrasi AI / Automasi',
  'Game Web 3D',
  'Kolaborasi / Lainnya',
];
const PROJECT_TYPES_EN = [
  'Landing Page',
  'Web Application',
  'Dashboard & SaaS',
  'AI Integration / Tooling',
  '3D Web Game',
  'Collaboration / Other',
];

class QuickContactErrorBoundary extends Component<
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
        <div className="mt-6 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 text-xs text-[var(--text-secondary)]">
          Formulir pengiriman langsung sedang mengalami gangguan koneksi. Anda tetap dapat menghubungi langsung melalui email atau WhatsApp di atas.
        </div>
      );
    }
    return this.props.children;
  }
}

function QuickContactFormInner({
  onSent,
  prefilledMessage,
  prefilledType,
  prefillNonce,
}: QuickContactFormProps) {
  const { lang, t } = useLanguage();
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [projectType, setProjectType] = useState(PROJECT_TYPES_ID[0]);
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [hasAttachedPrefill, setHasAttachedPrefill] = useState(false);
  const [asyncError, setAsyncError] = useState<Error | null>(null);
  const mountedAtRef = useRef<number>(Date.now());

  if (asyncError) {
    throw asyncError;
  }

  useEffect(() => {
    if (prefilledMessage) {
      setMessage(prefilledMessage.slice(0, INQUIRY_CONSTRAINTS.messageMax));
      setHasAttachedPrefill(true);
      setError('');
      setSavedNotice(false);
    }
  }, [prefilledMessage, prefillNonce]);

  useEffect(() => {
    if (prefilledType) {
      setProjectType(prefilledType);
    }
  }, [prefilledType, prefillNonce]);

  const options = lang === 'en' ? PROJECT_TYPES_EN : PROJECT_TYPES_ID;
  const activeType = options.includes(projectType) ? projectType : options[0];

  const cleanNameFallback = name.trim() || t('Calon Klien', 'Prospective Client');
  const cleanMsgFallback =
    message.trim() ||
    t(
      'Halo Irsya, saya tertarik berdiskusi mengenai proyek web.',
      'Hi Irsya, I would like to discuss a web project.',
    );

  const composedText =
    lang === 'en'
      ? `Hi Irsya,\n\nMy name is ${cleanNameFallback}.\nProject type: ${activeType}\n\n${cleanMsgFallback}`
      : `Halo Irsya,\n\nNama saya ${cleanNameFallback}.\nJenis proyek: ${activeType}\n\n${cleanMsgFallback}`;

  const waHref = `${DEVELOPER_PROFILE.whatsappUrl}?text=${encodeURIComponent(composedText)}`;
  const emailSubject =
    lang === 'en'
      ? `[Portfolio Inquiry] ${activeType} — ${cleanNameFallback}`
      : `[Pertanyaan Portofolio] ${activeType} — ${cleanNameFallback}`;
  const mailHref = `mailto:${DEVELOPER_PROFILE.email}?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(composedText)}`;

  const validateExternalDraft = (
    e: React.MouseEvent<HTMLAnchorElement>,
    channel: 'whatsapp' | 'email',
  ) => {
    if (!message.trim()) {
      e.preventDefault();
      setError(t('Tulis pesan singkat terlebih dahulu.', 'Please write a short message first.'));
      return;
    }
    setError('');
    playClick();
    onSent?.(channel);
  };

  const handleDirectSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSavedNotice(false);

    const cleanName = name.trim().slice(0, INQUIRY_CONSTRAINTS.senderNameMax);
    const cleanContact = contact.trim().slice(0, INQUIRY_CONSTRAINTS.senderContactMax);
    const cleanType = activeType.trim().slice(0, INQUIRY_CONSTRAINTS.projectTypeMax);
    const cleanMessage = message.trim().slice(0, INQUIRY_CONSTRAINTS.messageMax);

    if (cleanName.length < INQUIRY_CONSTRAINTS.senderNameMin) {
      setError(
        t(
          `Nama minimal ${INQUIRY_CONSTRAINTS.senderNameMin} karakter.`,
          `Name must be at least ${INQUIRY_CONSTRAINTS.senderNameMin} characters.`,
        ),
      );
      return;
    }

    if (cleanContact.length < INQUIRY_CONSTRAINTS.senderContactMin) {
      setError(
        t(
          'Masukkan email atau nomor WhatsApp yang dapat dihubungi.',
          'Please enter an email address or WhatsApp number for replies.',
        ),
      );
      return;
    }

    if (cleanMessage.length < INQUIRY_CONSTRAINTS.messageMin) {
      setError(
        t(
          `Pesan minimal ${INQUIRY_CONSTRAINTS.messageMin} karakter.`,
          `Message must be at least ${INQUIRY_CONSTRAINTS.messageMin} characters.`,
        ),
      );
      return;
    }

    // Silently drop automated submissions filling the hidden honeypot field
    if (honeypot.trim().length > 0) {
      setMessage('');
      setHasAttachedPrefill(false);
      setSavedNotice(true);
      return;
    }

    if (Date.now() - mountedAtRef.current < MIN_HUMAN_FILL_MS) {
      setError(
        t(
          'Mohon tunggu sebentar lalu kirim ulang pesan Anda.',
          'Please wait a moment and submit your message again.',
        ),
      );
      return;
    }

    try {
      const lastSent = Number(localStorage.getItem(COOLDOWN_STORAGE_KEY) || '0');
      const remainingMs = SUBMIT_COOLDOWN_MS - (Date.now() - lastSent);
      if (lastSent > 0 && remainingMs > 0) {
        const remainingSec = Math.ceil(remainingMs / 1000);
        setError(
          t(
            `Tunggu ${remainingSec} detik sebelum mengirim pesan berikutnya.`,
            `Please wait ${remainingSec} seconds before sending another message.`,
          ),
        );
        return;
      }
    } catch {
      // Ignore storage access errors in restricted browsing contexts
    }

    setError('');
    setIsSubmitting(true);

    const newRef = doc(collection(db, 'inquiries'));
    const path = `inquiries/${newRef.id}`;

    try {
      await setDoc(newRef, {
        senderName: cleanName,
        senderContact: cleanContact,
        projectType: cleanType,
        message: cleanMessage,
        status: 'new',
        createdAt: serverTimestamp(),
      });
      try {
        localStorage.setItem(COOLDOWN_STORAGE_KEY, String(Date.now()));
      } catch {
        // Ignore storage write errors
      }
      playSuccess();
      setMessage('');
      setHasAttachedPrefill(false);
      setSavedNotice(true);
      onSent?.('database');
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

  return (
    <form
      onSubmit={(e) => void handleDirectSubmit(e)}
      noValidate
      className="mt-6 space-y-3 border-t border-[var(--border-hairline)] pt-5"
    >
      {/* Hidden anti-spam honeypot field ignored by real users and screen readers */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="quick-contact-website">Website</label>
        <input
          id="quick-contact-website"
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>
      {hasAttachedPrefill && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-lg border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-3 py-2 text-xs text-[var(--text-primary)]"
        >
          <span>
            {t(
              'Rincian proyek / estimasi sudah terlampir. Tinggal isi nama & kontak Anda.',
              'Project details / estimate attached. Add your name & contact to send.',
            )}
          </span>
          <button
            type="button"
            onClick={() => {
              playClick();
              setMessage('');
              setHasAttachedPrefill(false);
            }}
            className="shrink-0 font-medium text-[var(--accent)] hover:underline cursor-pointer"
          >
            {t('Kosongkan', 'Clear')}
          </button>
        </div>
      )}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="quick-contact-name"
            className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
          >
            {t('Nama', 'Name')}
          </label>
          <input
            id="quick-contact-name"
            type="text"
            maxLength={INQUIRY_CONSTRAINTS.senderNameMax}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError('');
            }}
            placeholder={t('Nama Anda', 'Your name')}
            className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="quick-contact-reply"
            className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
          >
            {t('Email / WhatsApp Anda', 'Your Email / WhatsApp')}
          </label>
          <input
            id="quick-contact-reply"
            type="text"
            maxLength={INQUIRY_CONSTRAINTS.senderContactMax}
            value={contact}
            onChange={(e) => {
              setContact(e.target.value);
              if (error) setError('');
            }}
            placeholder={t('nama@email.com atau 08xx', 'you@email.com or phone')}
            className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="quick-contact-type"
          className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
        >
          {t('Jenis Proyek', 'Project Type')}
        </label>
        <select
          id="quick-contact-type"
          value={activeType}
          onChange={(e) => setProjectType(e.target.value)}
          className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
        >
          {options.map((opt) => (
            <option
              key={opt}
              value={opt}
              className="bg-[var(--bg-surface)] text-[var(--text-primary)]"
            >
              {opt}
            </option>
          ))}
        </select>
      </div>

      <div>
        <div className="mb-1 flex items-center justify-between">
          <label
            htmlFor="quick-contact-message"
            className="block text-xs font-medium text-[var(--text-secondary)]"
          >
            {t('Pesan Singkat', 'Short Message')}
          </label>
          <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
            {message.length}/{INQUIRY_CONSTRAINTS.messageMax}
          </span>
        </div>
        <textarea
          id="quick-contact-message"
          rows={4}
          maxLength={INQUIRY_CONSTRAINTS.messageMax}
          value={message}
          onChange={(e) => {
            setMessage(e.target.value);
            if (error) setError('');
            if (savedNotice) setSavedNotice(false);
          }}
          placeholder={t(
            'Ceritakan singkat kebutuhan atau jadwal proyek Anda...',
            'Briefly describe your project needs or timeline...',
          )}
          className="w-full resize-none rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
        />
        {error && (
          <p role="alert" className="mt-1 text-xs font-medium text-amber-600 dark:text-amber-400">
            {error}
          </p>
        )}
        {savedNotice && (
          <p
            role="status"
            className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400"
          >
            <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
            {t(
              'Pesan tersimpan aman ke kotak masuk Irsya.',
              "Message safely delivered to Irsya's inbox.",
            )}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-white whitespace-nowrap transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
        >
          <Send className="h-4 w-4" strokeWidth={1.75} />
          {isSubmitting
            ? t('Mengirim...', 'Sending...')
            : t('Kirim Pesan Langsung', 'Send Directly')}
        </button>

        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => validateExternalDraft(e, 'whatsapp')}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm font-medium text-[var(--text-primary)] whitespace-nowrap transition-colors hover:bg-[var(--bg-subtle)]"
        >
          <MessageCircle className="h-4 w-4" strokeWidth={1.75} />
          WhatsApp
        </a>
        <a
          href={mailHref}
          onClick={(e) => validateExternalDraft(e, 'email')}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm font-medium text-[var(--text-primary)] whitespace-nowrap transition-colors hover:bg-[var(--bg-subtle)]"
        >
          <Mail className="h-4 w-4" strokeWidth={1.75} />
          Email
        </a>
      </div>
    </form>
  );
}

export function QuickContactForm(props: QuickContactFormProps) {
  return (
    <QuickContactErrorBoundary>
      <QuickContactFormInner {...props} />
    </QuickContactErrorBoundary>
  );
}
