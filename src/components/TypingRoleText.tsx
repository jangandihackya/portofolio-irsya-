import { useEffect, useState } from 'react';

interface TypingRoleTextProps {
  phrases: string[];
  className?: string;
}

/**
 * Dynamic auto-typing subtitle with gentle blinking caret.
 * Falls back cleanly to the first phrase when prefers-reduced-motion is enabled.
 */
export function TypingRoleText({ phrases, className = '' }: TypingRoleTextProps) {
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [displayed, setDisplayed] = useState(phrases[0] ?? '');
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || phrases.length === 0) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (prefersReducedMotion) {
      setDisplayed(phrases[0]);
      return;
    }

    const currentPhrase = phrases[phraseIndex % phrases.length];
    let timeoutId: number;

    if (!isDeleting && displayed === currentPhrase) {
      // Hold completed phrase briefly before deleting
      timeoutId = window.setTimeout(() => setIsDeleting(true), 2100);
    } else if (isDeleting && displayed === '') {
      // Switch to next phrase
      setIsDeleting(false);
      setPhraseIndex((prev) => (prev + 1) % phrases.length);
      return;
    } else {
      const nextText = isDeleting
        ? currentPhrase.slice(0, displayed.length - 1)
        : currentPhrase.slice(0, displayed.length + 1);
      const delay = isDeleting ? 34 : 68;
      timeoutId = window.setTimeout(() => setDisplayed(nextText), delay);
    }

    return () => window.clearTimeout(timeoutId);
  }, [displayed, isDeleting, phraseIndex, phrases]);

  return (
    <span className={`inline-flex items-center ${className}`}>
      <span>{displayed}</span>
      <span
        aria-hidden="true"
        className="ml-0.5 inline-block h-[1em] w-[2px] animate-pulse bg-[var(--accent)]"
      />
    </span>
  );
}
