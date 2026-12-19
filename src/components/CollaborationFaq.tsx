import { useState } from 'react';
import { Calculator, ChevronDown } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useLanguage } from '../contexts/LanguageContext';
import { playTab } from '../utils/sound';

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface FaqItem {
  id: string;
  question: string;
  answer: string;
  showEstimatorLink?: boolean;
}

interface CollaborationFaqProps {
  onOpenEstimator: () => void;
}

export function CollaborationFaq({ onOpenEstimator }: CollaborationFaqProps) {
  const { lang, t } = useLanguage();
  const [openId, setOpenId] = useState<string | null>('timeline');

  const items: FaqItem[] =
    lang === 'en'
      ? [
          {
            id: 'pricing',
            question: 'How are project fees and payment stages structured?',
            answer:
              'Pricing is open to anyone and based purely on scope, feature complexity, and backend integrations. Work typically follows clear milestones—an initial deposit after scope sign-off, a mid-project preview payment, and final settlement on handover.',
            showEstimatorLink: true,
          },
          {
            id: 'timeline',
            question: 'How long does a typical web project take?',
            answer:
              'Focused landing pages usually take 1–2 weeks. Full web apps, POS/SaaS dashboards, or interactive tools run around 3–5 weeks depending on feature depth and asset readiness. Milestones are shared upfront before development begins.',
          },
          {
            id: 'revisions',
            question: 'How do communication and revisions work during development?',
            answer:
              'You get regular progress previews via live links so feedback happens early instead of after release. Replies on WhatsApp or email typically arrive within 24 hours on weekdays, and minor copy/UI adjustments are handled within agreed review checkpoints.',
          },
          {
            id: 'ownership',
            question: 'Do I receive the source code and deployment handover?',
            answer:
              'Yes. After final sign-off, you receive the complete clean codebase, environment setup instructions, and guidance for deploying to your chosen hosting provider.',
          },
          {
            id: 'maintenance',
            question: 'Is post-launch bug fixing or maintenance included?',
            answer:
              'Bug fixes related to the agreed scope are covered after launch. For ongoing feature additions, performance tuning, or monthly updates, we can continue on a flexible per-task or retainer basis.',
          },
        ]
      : [
          {
            id: 'pricing',
            question: 'Bagaimana skema biaya dan pembayaran proyek?',
            answer:
              'Layanan ini terbuka untuk siapa saja dengan biaya yang dihitung murni dari ruang lingkup fitur, jumlah halaman, dan integrasi backend yang dibutuhkan. Pembayaran dibagi bertahap mengikuti progres mulai dari uang muka, pratinjau tengah, hingga pelunasan saat serah terima akhir.',
            showEstimatorLink: true,
          },
          {
            id: 'timeline',
            question: 'Berapa lama estimasi waktu pengerjaan proyek?',
            answer:
              'Landing page fokus biasanya selesai dalam 1–2 minggu. Aplikasi web, dasbor kasir/SaaS, atau antarmuka interaktif umumnya membutuhkan 3–5 minggu tergantung kompleksitas fitur dan kesiapan materi. Jadwal tiap tahap disepakati sebelum kode mulai ditulis.',
          },
          {
            id: 'revisions',
            question: 'Bagaimana alur komunikasi dan revisi selama pengerjaan?',
            answer:
              'Setiap tahap dibagikan lewat tautan pratinjau agar Anda bisa memberi masukan lebih awal. Komunikasi utama lewat WhatsApp atau email dengan waktu balas di bawah 24 jam pada hari kerja, termasuk penyesuaian minor UI/teks sesuai titik tinjau yang disepakati.',
          },
          {
            id: 'ownership',
            question: 'Apakah kode sumber dan panduan rilis diserahkan penuh?',
            answer:
              'Ya. Setelah tahap akhir selesai, seluruh kode sumber yang rapi, daftar konfigurasi environment, dan panduan deployment diserahkan agar aplikasi mudah dikelola atau dilanjutkan tim Anda.',
          },
          {
            id: 'maintenance',
            question: 'Bagaimana dukungan setelah aplikasi diluncurkan?',
            answer:
              'Perbaikan bug yang masih termasuk ruang lingkup awal ditangani setelah rilis. Untuk penambahan fitur baru, optimasi performa, atau perawatan berkala, kita bisa lanjut dengan skema per kebutuhan.',
          },
        ];

  return (
    <div className="mb-10">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {t('FAQ Kerja Sama', 'Collaboration FAQ')}
          </p>
          <h3 className="mt-1 font-display text-2xl font-medium tracking-[-0.02em] text-[var(--text-primary)]">
            {t('Hal penting sebelum memulai proyek', 'Good to know before we start')}
          </h3>
        </div>
        <p className="text-xs text-[var(--text-muted)] max-w-xs">
          {t(
            'Ringkasan singkat seputar alur kerja, waktu pengerjaan, dan serah terima.',
            'Quick answers on workflow, timelines, and project handover.',
          )}
        </p>
      </div>

      <div className="mt-6 border-y border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)]">
        {items.map((item) => {
          const isOpen = openId === item.id;
          return (
            <div key={item.id}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => {
                  playTab();
                  setOpenId((prev) => (prev === item.id ? null : item.id));
                }}
                className="flex w-full items-center justify-between gap-4 py-4 text-left transition-colors hover:text-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-inset cursor-pointer"
              >
                <span className="text-sm font-medium text-[var(--text-primary)]">
                  {item.question}
                </span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform duration-200 ${
                    isOpen ? 'rotate-180 text-[var(--accent)]' : ''
                  }`}
                  strokeWidth={1.75}
                />
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                    className="overflow-hidden"
                  >
                    <div className="pb-4 pr-8 space-y-2.5">
                      <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                        {item.answer}
                      </p>
                      {item.showEstimatorLink && (
                        <button
                          type="button"
                          onClick={() => {
                            playTab();
                            onOpenEstimator();
                          }}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
                        >
                          <Calculator className="h-3.5 w-3.5" strokeWidth={1.75} />
                          {t('Buka Estimasi Biaya di bawah', 'Open Cost Estimator below')}
                        </button>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </div>
  );
}
