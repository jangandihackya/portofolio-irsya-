import { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';

/**
 * Interactive custom cursor with subtle magnetic snap on [data-magnetic] buttons.
 * Activates exclusively on fine-pointer desktop devices and respects prefers-reduced-motion.
 */
export function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [magnetic, setMagnetic] = useState(false);

  const dotX = useMotionValue(-100);
  const dotY = useMotionValue(-100);

  const ringX = useSpring(dotX, { stiffness: 280, damping: 28, mass: 0.45 });
  const ringY = useSpring(dotY, { stiffness: 280, damping: 28, mass: 0.45 });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reducedMotion) return;

    setEnabled(true);

    const interactiveSelector = 'a, button, [role="button"], [role="tab"], input, textarea, select';

    const handleMove = (event: MouseEvent) => {
      setVisible(true);
      const target = event.target as HTMLElement | null;
      const magEl = target?.closest('[data-magnetic]') as HTMLElement | null;
      const interactiveEl = target?.closest(interactiveSelector) as HTMLElement | null;

      if (magEl) {
        const rect = magEl.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        // Gentle magnetic pull toward center of primary button
        const pullX = event.clientX + (cx - event.clientX) * 0.28;
        const pullY = event.clientY + (cy - event.clientY) * 0.28;
        dotX.set(pullX);
        dotY.set(pullY);
        setMagnetic(true);
        setHovering(true);
      } else {
        dotX.set(event.clientX);
        dotY.set(event.clientY);
        setMagnetic(false);
        setHovering(Boolean(interactiveEl));
      }
    };

    const handleLeave = () => setVisible(false);
    const handleDown = () => setPressed(true);
    const handleUp = () => setPressed(false);

    window.addEventListener('mousemove', handleMove, { passive: true });
    document.addEventListener('mouseleave', handleLeave);
    window.addEventListener('mousedown', handleDown);
    window.addEventListener('mouseup', handleUp);

    return () => {
      window.removeEventListener('mousemove', handleMove);
      document.removeEventListener('mouseleave', handleLeave);
      window.removeEventListener('mousedown', handleDown);
      window.removeEventListener('mouseup', handleUp);
    };
  }, [dotX, dotY]);

  if (!enabled) return null;

  return (
    <>
      {/* Trailing smooth outer ring */}
      <motion.div
        aria-hidden="true"
        style={{
          x: ringX,
          y: ringY,
          translateX: '-50%',
          translateY: '-50%',
        }}
        animate={{
          opacity: visible ? (magnetic ? 0.9 : hovering ? 0.72 : 0.45) : 0,
          scale: pressed ? 0.8 : magnetic ? 1.55 : hovering ? 1.3 : 1,
        }}
        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none fixed left-0 top-0 z-[70] h-8 w-8 rounded-full border border-[var(--accent)] bg-[var(--accent)]/8"
      />

      {/* Crisp inner tracking dot */}
      <motion.div
        aria-hidden="true"
        style={{
          x: dotX,
          y: dotY,
          translateX: '-50%',
          translateY: '-50%',
        }}
        animate={{
          opacity: visible ? 1 : 0,
          scale: pressed ? 0.6 : magnetic ? 0.65 : hovering ? 0.75 : 1,
        }}
        transition={{ duration: 0.12 }}
        className="pointer-events-none fixed left-0 top-0 z-[70] h-2 w-2 rounded-full bg-[var(--accent)]"
      />
    </>
  );
}
