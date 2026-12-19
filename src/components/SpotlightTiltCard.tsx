import { type PointerEvent, type ReactNode, useRef, useState } from 'react';
import { motion, useMotionTemplate, useMotionValue, useSpring } from 'motion/react';

interface SpotlightTiltCardProps {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
}

const SPRING_CONFIG = { stiffness: 250, damping: 24, mass: 0.55 };

/**
 * Interactive 3D tilt card with subtle pointer-tracked surface spotlight
 * and dynamic cobalt border glow following the cursor.
 */
export function SpotlightTiltCard({
  children,
  className = '',
  onClick,
}: SpotlightTiltCardProps) {
  const ref = useRef<HTMLButtonElement | null>(null);
  const [isHovered, setIsHovered] = useState(false);

  const rotateX = useMotionValue(0);
  const rotateY = useMotionValue(0);
  const shiftX = useMotionValue(0);
  const shiftY = useMotionValue(0);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const smoothRotateX = useSpring(rotateX, SPRING_CONFIG);
  const smoothRotateY = useSpring(rotateY, SPRING_CONFIG);
  const smoothShiftX = useSpring(shiftX, SPRING_CONFIG);
  const smoothShiftY = useSpring(shiftY, SPRING_CONFIG);
  const smoothMouseX = useSpring(mouseX, SPRING_CONFIG);
  const smoothMouseY = useSpring(mouseY, SPRING_CONFIG);

  const spotlight = useMotionTemplate`radial-gradient(420px circle at ${smoothMouseX}px ${smoothMouseY}px, rgba(59, 130, 246, 0.14), transparent 70%)`;
  const borderGlow = useMotionTemplate`radial-gradient(280px circle at ${smoothMouseX}px ${smoothMouseY}px, rgba(96, 165, 250, 0.85), rgba(59, 130, 246, 0.25) 38%, transparent 72%)`;

  const handlePointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    const el = ref.current;
    if (!el || event.pointerType === 'touch') return;
    const rect = el.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const px = x / rect.width - 0.5;
    const py = y / rect.height - 0.5;

    mouseX.set(x);
    mouseY.set(y);
    rotateX.set(-py * 7.5);
    rotateY.set(px * 7.5);
    shiftX.set(px * 8);
    shiftY.set(py * 8);
  };

  const handlePointerEnter = () => {
    setIsHovered(true);
  };

  const handlePointerLeave = () => {
    setIsHovered(false);
    rotateX.set(0);
    rotateY.set(0);
    shiftX.set(0);
    shiftY.set(0);
  };

  return (
    <motion.button
      ref={ref}
      type="button"
      onClick={onClick}
      onPointerMove={handlePointerMove}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.985 }}
      transition={{ type: 'spring', stiffness: 420, damping: 28 }}
      style={{
        rotateX: smoothRotateX,
        rotateY: smoothRotateY,
        x: smoothShiftX,
        y: smoothShiftY,
        transformPerspective: 1100,
        transformStyle: 'preserve-3d',
      }}
      className={`group relative flex h-full w-full flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-left transition-[border-color,box-shadow] duration-200 hover:border-[var(--accent)]/45 hover:shadow-[0_20px_50px_-22px_rgba(59,130,246,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer will-change-transform ${className}`}
    >
      {/* Dynamic pointer-tracked border glow */}
      <motion.span
        aria-hidden="true"
        style={{
          background: borderGlow,
          padding: '1.5px',
          WebkitMask:
            'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
          WebkitMaskComposite: 'xor',
          mask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
          maskComposite: 'exclude',
        }}
        animate={{ opacity: isHovered ? 1 : 0 }}
        transition={{ duration: 0.22 }}
        className="pointer-events-none absolute inset-0 z-30 rounded-2xl"
      />

      {/* Pointer-following subtle surface spotlight overlay */}
      <motion.span
        aria-hidden="true"
        style={{ background: spotlight }}
        animate={{ opacity: isHovered ? 1 : 0 }}
        transition={{ duration: 0.24 }}
        className="pointer-events-none absolute inset-0 z-20"
      />
      {children}
    </motion.button>
  );
}
