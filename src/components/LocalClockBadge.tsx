import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

function getWibSnapshot() {
  const now = new Date();
  const timeStr = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
    .format(now)
    .replace(/\./g, ':');

  const hour = Number(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Jakarta',
      hour: 'numeric',
      hour12: false,
    }).format(now),
  );

  let greetingId = 'Selamat malam';
  let greetingEn = 'Good evening';
  if (hour >= 5 && hour < 11) {
    greetingId = 'Selamat pagi';
    greetingEn = 'Good morning';
  } else if (hour >= 11 && hour < 15) {
    greetingId = 'Selamat siang';
    greetingEn = 'Good afternoon';
  } else if (hour >= 15 && hour < 18) {
    greetingId = 'Selamat sore';
    greetingEn = 'Good afternoon';
  }

  return { timeStr, greetingId, greetingEn };
}

export function LocalClockBadge() {
  const { t } = useLanguage();
  const [snap, setSnap] = useState(getWibSnapshot);

  useEffect(() => {
    const id = window.setInterval(() => {
      setSnap(getWibSnapshot());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="inline-flex items-center gap-2 text-xs text-[var(--text-muted)]">
      <Clock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
      <span>{t(snap.greetingId, snap.greetingEn)}</span>
      <span aria-hidden="true">·</span>
      <span className="font-mono tabular-nums text-[var(--text-primary)]">{snap.timeStr} WIB</span>
    </div>
  );
}
