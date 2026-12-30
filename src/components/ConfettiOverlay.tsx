import { useMemo } from 'react';

interface ConfettiOverlayProps {
  triggerKey: number;
}

const COLORS = ['#fc4c02', '#10b981', '#f59e0b', '#3b82f6', '#ec4899', '#8b5cf6', '#facc15'];

export function ConfettiOverlay({ triggerKey }: ConfettiOverlayProps) {
  const pieces = useMemo(() => {
    if (triggerKey === 0) return [];
    return Array.from({ length: 48 }, (_, i) => {
      const seed = (triggerKey * 131 + i * 37) % 1000;
      const left = (seed * 17) % 100;
      const delay = ((seed * 7) % 65) / 100;
      const duration = 2.0 + (((seed * 13) % 140) / 100);
      const size = 7 + (seed % 7);
      const color = COLORS[i % COLORS.length];
      const isCircle = i % 3 === 0;
      return { id: `${triggerKey}_${i}`, left, delay, duration, size, color, isCircle };
    });
  }, [triggerKey]);

  if (triggerKey === 0 || pieces.length === 0) return null;

  return (
    <div
      className="fixed inset-0 z-[60] pointer-events-none overflow-hidden"
      aria-hidden="true"
    >
      {pieces.map((p) => (
        <span
          key={p.id}
          className={`absolute top-0 animate-confetti ${p.isCircle ? 'rounded-full' : 'rounded-xs'}`}
          style={{
            left: `${p.left}%`,
            width: `${p.size}px`,
            height: p.isCircle ? `${p.size}px` : `${Math.round(p.size * 1.5)}px`,
            backgroundColor: p.color,
            ['--delay' as string]: `${p.delay}s`,
            ['--duration' as string]: `${p.duration}s`,
          }}
        />
      ))}
    </div>
  );
}
