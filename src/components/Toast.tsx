import { Check, Info } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

export interface ToastData {
  message: string;
  type: 'success' | 'info';
}

interface ToastProps {
  toast: ToastData | null;
}

export function Toast({ toast }: ToastProps) {
  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="pointer-events-none fixed bottom-6 right-6 z-50 flex justify-end"
    >
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.message}
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto flex items-center gap-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 text-sm font-medium text-[var(--text-primary)] shadow-lg"
          >
            {toast.type === 'success' ? (
              <Check className="h-4 w-4 text-[var(--accent)] shrink-0" strokeWidth={2} />
            ) : (
              <Info className="h-4 w-4 text-[var(--text-secondary)] shrink-0" strokeWidth={2} />
            )}
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
