import { useEffect, useRef } from 'react';

export type HeroParticleMode = 'mesh' | 'constellation' | 'off';

interface HeroCanvasBackgroundProps {
  theme: 'dark' | 'light';
  mode?: HeroParticleMode;
}

interface NodePoint {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
  twinkleSpeed: number;
  isBright: boolean;
}

/**
 * Lightweight, DPR-aware interactive HTML5 Canvas background for the Hero section.
 * Supports:
 * - 'mesh': cobalt geometric node mesh reacting to cursor proximity.
 * - 'constellation': soft twinkling starfield connected by ultra-thin gossamer lines.
 * - 'off': disabled (clean canvas).
 */
export function HeroCanvasBackground({ theme, mode = 'constellation' }: HeroCanvasBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (mode === 'off') {
      const rect = canvas.getBoundingClientRect();
      ctx.clearRect(0, 0, rect.width, rect.height);
      return;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animationFrameId = 0;
    let width = 0;
    let height = 0;
    let nodes: NodePoint[] = [];

    const mouse = {
      x: -1000,
      y: -1000,
      active: false,
    };

    const isConstellation = mode === 'constellation';

    const buildNodes = () => {
      const densityDiv = isConstellation ? 16500 : 22000;
      const maxCount = isConstellation ? 72 : 48;
      const minCount = isConstellation ? 36 : 24;
      const count = Math.min(maxCount, Math.max(minCount, Math.floor((width * height) / densityDiv)));

      nodes = Array.from({ length: count }, (_, idx) => {
        const isBright = isConstellation && idx % 6 === 0;
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * (isConstellation ? 0.14 : 0.32),
          vy: (Math.random() - 0.5) * (isConstellation ? 0.14 : 0.32),
          radius: isConstellation
            ? isBright
              ? 1.7 + Math.random() * 1.0
              : 0.75 + Math.random() * 1.05
            : 1.2 + Math.random() * 1.4,
          phase: Math.random() * Math.PI * 2,
          twinkleSpeed: 0.001 + Math.random() * 0.0018,
          isBright,
        };
      });
    };

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildNodes();
    };

    resize();

    const dotRgb = theme === 'dark' ? '224, 231, 255' : '30, 58, 138';
    const meshDotColor = theme === 'dark' ? 'rgba(96, 165, 250, 0.55)' : 'rgba(37, 99, 235, 0.38)';
    const lineRgb = theme === 'dark' ? '148, 197, 255' : '37, 99, 235';
    const mouseLinkRgb = theme === 'dark' ? '191, 219, 254' : '29, 78, 216';

    const draw = (time: number) => {
      ctx.clearRect(0, 0, width, height);

      const maxLinkDist = isConstellation ? 148 : 120;
      const maxMouseDist = isConstellation ? 180 : 155;

      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];

        if (!prefersReducedMotion) {
          node.x += node.vx;
          node.y += node.vy;

          if (node.x <= 0 || node.x >= width) node.vx *= -1;
          if (node.y <= 0 || node.y >= height) node.vy *= -1;

          // Gentle magnetic drift toward cursor
          if (mouse.active) {
            const dx = mouse.x - node.x;
            const dy = mouse.y - node.y;
            const dist = Math.hypot(dx, dy);
            const pullRadius = isConstellation ? 190 : 170;
            if (dist < pullRadius && dist > 1) {
              const force = ((pullRadius - dist) / pullRadius) * (isConstellation ? 0.008 : 0.015);
              node.x += dx * force;
              node.y += dy * force;
            }
          }
        }

        if (isConstellation) {
          const twinkle = 0.55 + 0.45 * Math.sin(time * node.twinkleSpeed + node.phase);
          const starAlpha = (theme === 'dark' ? (node.isBright ? 0.85 : 0.55) : node.isBright ? 0.52 : 0.3) * twinkle;

          // Soft halo on bright constellation stars
          if (node.isBright) {
            const haloRadius = node.radius * 3.8;
            const grad = ctx.createRadialGradient(
              node.x,
              node.y,
              0,
              node.x,
              node.y,
              haloRadius,
            );
            grad.addColorStop(
              0,
              `rgba(${theme === 'dark' ? '147, 197, 253' : '59, 130, 246'}, ${(starAlpha * 0.48).toFixed(3)})`,
            );
            grad.addColorStop(1, 'rgba(96, 165, 250, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(node.x, node.y, haloRadius, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.beginPath();
          ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${dotRgb}, ${starAlpha.toFixed(3)})`;
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
          ctx.fillStyle = meshDotColor;
          ctx.fill();
        }

        // Connect nearby nodes with thin lines
        for (let j = i + 1; j < nodes.length; j++) {
          const other = nodes[j];
          const dx = node.x - other.x;
          const dy = node.y - other.y;
          const dist = Math.hypot(dx, dy);
          if (dist < maxLinkDist) {
            const baseAlpha = isConstellation
              ? theme === 'dark'
                ? 0.14
                : 0.11
              : theme === 'dark'
                ? 0.16
                : 0.12;
            const alpha = (1 - dist / maxLinkDist) * baseAlpha;
            ctx.beginPath();
            ctx.moveTo(node.x, node.y);
            ctx.lineTo(other.x, other.y);
            ctx.strokeStyle = `rgba(${lineRgb}, ${alpha.toFixed(3)})`;
            ctx.lineWidth = isConstellation ? 0.6 : 0.8;
            ctx.stroke();
          }
        }

        // Soft line connecting cursor to closest nodes
        if (mouse.active) {
          const mdx = mouse.x - node.x;
          const mdy = mouse.y - node.y;
          const mDist = Math.hypot(mdx, mdy);
          if (mDist < maxMouseDist) {
            const alpha = (1 - mDist / maxMouseDist) * (theme === 'dark' ? 0.28 : 0.2);
            ctx.beginPath();
            ctx.moveTo(node.x, node.y);
            ctx.lineTo(mouse.x, mouse.y);
            ctx.strokeStyle = `rgba(${mouseLinkRgb}, ${alpha.toFixed(3)})`;
            ctx.lineWidth = isConstellation ? 0.75 : 0.9;
            ctx.stroke();
          }
        }
      }

      if (!prefersReducedMotion) {
        animationFrameId = window.requestAnimationFrame(draw);
      }
    };

    const handlePointerMove = (event: MouseEvent) => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      if (x >= 0 && x <= rect.width && y >= 0 && y <= rect.height) {
        mouse.x = x;
        mouse.y = y;
        mouse.active = true;
      } else {
        mouse.active = false;
      }
    };

    const handlePointerLeave = () => {
      mouse.active = false;
    };

    const resizeObserver = new ResizeObserver(resize);
    if (canvas.parentElement) {
      resizeObserver.observe(canvas.parentElement);
    }

    window.addEventListener('mousemove', handlePointerMove);
    window.addEventListener('mouseout', handlePointerLeave);
    animationFrameId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      window.removeEventListener('mousemove', handlePointerMove);
      window.removeEventListener('mouseout', handlePointerLeave);
    };
  }, [theme, mode]);

  if (mode === 'off') return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
