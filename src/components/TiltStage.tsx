import { useRef, useEffect, type ReactNode, type MouseEvent } from 'react';

interface TiltStageProps {
  children: ReactNode;
  className?: string;
}

export function TiltStage({ children, className = '' }: TiltStageProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const canTiltRef = useRef(false);
  const rafRef = useRef(0);

  useEffect(() => {
    canTiltRef.current =
      typeof window !== 'undefined' &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
      window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!canTiltRef.current || !cardRef.current) return;
    const clientX = e.clientX;
    const clientY = e.clientY;
    if (rafRef.current) return;

    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = 0;
      const el = cardRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const x = ((clientX - rect.left) / rect.width - 0.5) * 6;
      const y = ((clientY - rect.top) / rect.height - 0.5) * -6;
      el.style.transform = `rotateX(${y.toFixed(2)}deg) rotateY(${x.toFixed(2)}deg)`;
    });
  };

  const handleMouseLeave = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    if (cardRef.current) {
      cardRef.current.style.transform = 'rotateX(0deg) rotateY(0deg)';
    }
  };

  return (
    <div className="tilt-stage">
      <div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className={`tilt-card ${className}`}
      >
        {children}
      </div>
    </div>
  );
}
