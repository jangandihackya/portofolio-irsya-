import { type FormEvent, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, RotateCcw, Send, Sparkles, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useLanguage } from '../contexts/LanguageContext';
import { playClick, playSuccess, playTab } from '../utils/sound';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
}

interface HologramAssistantPanelProps {
  isOpen: boolean;
  onClose: () => void;
  onStartProjectDiscussion: (summary?: string) => void;
}

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function HologramAssistantPanel({
  isOpen,
  onClose,
  onStartProjectDiscussion,
}: HologramAssistantPanelProps) {
  const { lang, t } = useLanguage();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const starterQuestions =
    lang === 'en'
      ? [
          'What tech stack & services do you offer?',
          'How was Nusakala 3D built?',
          'How do I start a web project?',
        ]
      : [
          'Layanan & teknologi apa saja yang dikuasai?',
          'Ceritakan arsitektur game Nusakala 3D',
          'Bagaimana alur kerja & estimasi proyek web?',
        ];

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 120);
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen, onClose]);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, isSending, error]);

  const sendQuestion = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isSending) return;

    playClick();
    setError('');
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const historyPayload = messages.slice(-6).map((m) => ({ role: m.role, text: m.text }));
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsSending(true);

    const modelMsgId = `m-${Date.now() + 1}`;
    let hasAppendedModel = false;

    try {
      const response = await fetch('/api/portfolio-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          message: trimmed,
          lang,
          history: historyPayload,
        }),
      });

      const contentType = response.headers.get('content-type') || '';
      if (!response.ok || !contentType.includes('text/event-stream') || !response.body) {
        const data = (await response.json().catch(() => ({}))) as { reply?: string; error?: string };
        if (response.ok && data.reply) {
          playSuccess();
          setMessages((prev) => [...prev, { id: modelMsgId, role: 'model', text: data.reply! }]);
          return;
        }
        setError(
          data.error ||
            t(
              'Tidak dapat memproses pertanyaan saat ini.',
              'Unable to answer right now.',
            ),
        );
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line.startsWith('data:')) continue;
          const payloadStr = line.slice(5).trim();
          if (!payloadStr) continue;

          try {
            const parsed = JSON.parse(payloadStr) as {
              delta?: string;
              error?: string;
              done?: boolean;
            };

            if (parsed.error) {
              setError(parsed.error);
              return;
            }

            if (parsed.delta) {
              if (!hasAppendedModel) {
                hasAppendedModel = true;
                playSuccess();
                setMessages((prev) => [
                  ...prev,
                  { id: modelMsgId, role: 'model', text: parsed.delta! },
                ]);
              } else {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === modelMsgId ? { ...m, text: m.text + parsed.delta } : m,
                  ),
                );
              }
            }
          } catch {
            // ignore incomplete JSON chunk
          }
        }
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setError(
        t(
          'Koneksi ke server asisten terputus. Coba lagi.',
          'Connection to assistant server interrupted. Please try again.',
        ),
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  const lastUserQuestion = [...messages].reverse().find((m) => m.role === 'user')?.text;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.aside
          role="dialog"
          aria-label={t('Asisten tanya-jawab portofolio Irsya', 'Irsya portfolio Q&A assistant')}
          initial={{ opacity: 0, y: 18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 14, scale: 0.96 }}
          transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
          className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 flex w-[min(368px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl print:hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/80 px-4 py-3">
            <div className="flex items-center gap-2 min-w-0">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] shrink-0">
                <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
              </span>
              <div className="min-w-0">
                <h3 className="truncate text-xs font-semibold text-[var(--text-primary)]">
                  {t('Tanya Tentang Portofolio', 'Ask About Portfolio')}
                </h3>
                <p className="truncate text-[11px] text-[var(--text-muted)]">
                  {t('Asisten interaktif karya & layanan Irsya', 'Interactive guide to Irsya’s work')}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    playTab();
                    setMessages([]);
                    setError('');
                  }}
                  title={t('Mulai ulang percakapan', 'Reset chat')}
                  aria-label={t('Mulai ulang percakapan', 'Reset chat')}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  playClick();
                  onClose();
                }}
                aria-label={t('Tutup asisten', 'Close assistant')}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex max-h-[300px] min-h-[200px] flex-col gap-3 overflow-y-auto px-4 py-3.5 text-xs"
          >
            {messages.length === 0 ? (
              <div className="space-y-3">
                <div className="rounded-xl rounded-tl-xs border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
                  {t(
                    'Halo! Tanyakan apa saja tentang studi kasus ClipForge AI, Nusakala 3D, Aman QR, KasirLoka, atau kecocokan stack untuk proyek Anda.',
                    'Hi! Ask anything about ClipForge AI, Nusakala 3D, Aman QR, KasirLoka, or how Irsya’s stack fits your project.',
                  )}
                </div>

                <div className="space-y-1.5">
                  <p className="text-[11px] font-medium text-[var(--text-muted)]">
                    {t('Pertanyaan cepat:', 'Quick questions:')}
                  </p>
                  <div className="flex flex-col gap-1.5">
                    {starterQuestions.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => void sendQuestion(q)}
                        className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-left text-[11.5px] font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent)]/50 hover:bg-[var(--bg-subtle)] cursor-pointer"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-xl px-3 py-2 text-[12.5px] leading-relaxed whitespace-pre-wrap ${
                      msg.role === 'user'
                        ? 'rounded-tr-xs bg-[var(--accent)] text-white'
                        : 'rounded-tl-xs border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)]'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))
            )}

            {isSending && messages[messages.length - 1]?.role === 'user' && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-1.5 rounded-xl rounded-tl-xs border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-[var(--text-muted)]">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--accent)]" />
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--accent)] [animation-delay:150ms]" />
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--accent)] [animation-delay:300ms]" />
                </div>
              </div>
            )}

            {error && (
              <p
                role="alert"
                className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-[11.5px] text-red-500"
              >
                {error}
              </p>
            )}
          </div>

          {/* Footer Input + Direct Conversion Link */}
          <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 p-3 space-y-2">
            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <input
                ref={inputRef}
                type="text"
                maxLength={500}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t('Tulis pertanyaan...', 'Ask a question...')}
                aria-label={t('Pertanyaan untuk asisten portofolio', 'Question for portfolio assistant')}
                className="min-w-0 flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
              />
              <button
                type="submit"
                disabled={isSending || !input.trim()}
                aria-label={t('Kirim pertanyaan', 'Send question')}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-45 cursor-pointer shrink-0"
              >
                <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            </form>

            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="text-[var(--text-muted)]">
                {t('Siap mulai proyek?', 'Ready to start?')}
              </span>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onStartProjectDiscussion(
                    lastUserQuestion
                      ? t(
                          `Halo Irsya, saya baru bertanya ke asisten portofolio mengenai: "${lastUserQuestion}". Mari berdiskusi lebih lanjut.`,
                          `Hi Irsya, I just asked your portfolio assistant about: "${lastUserQuestion}". I'd love to discuss further.`,
                        )
                      : undefined,
                  );
                }}
                className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline cursor-pointer"
              >
                {t('Lanjut ke Form Kontak', 'Continue to Contact Form')}
                <ArrowUpRight className="h-3 w-3" strokeWidth={1.75} />
              </button>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
