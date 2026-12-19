import type { ReactNode } from 'react';
import { motion } from 'motion/react';

const REVEAL_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface ScrollRevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  yOffset?: number;
  duration?: number;
}

/**
 * Reusable compositor-friendly scroll reveal with gentle blur-to-sharp settle.
 */
export function ScrollReveal({
  children,
  className = '',
  delay = 0,
  yOffset = 20,
  duration = 0.52,
}: ScrollRevealProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: yOffset, scale: 0.98 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{ duration, delay, ease: REVEAL_EASE }}
      className={`will-change-transform origin-center ${className}`}
    >
      {children}
    </motion.div>
  );
}

interface ScrollStaggerProps {
  children: ReactNode;
  className?: string;
  stagger?: number;
}

/**
 * Coordinates staggered scroll-triggered reveals for child ScrollStaggerItem elements.
 */
export function ScrollStagger({
  children,
  className = '',
  stagger = 0.08,
}: ScrollStaggerProps) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.14 }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: stagger,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface ScrollStaggerItemProps {
  children: ReactNode;
  className?: string;
}

export function ScrollStaggerItem({
  children,
  className = '',
}: ScrollStaggerItemProps) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 16, scale: 0.98 },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: 0.46, ease: REVEAL_EASE },
        },
      }}
      className={`will-change-transform origin-center ${className}`}
    >
      {children}
    </motion.div>
  );
}
