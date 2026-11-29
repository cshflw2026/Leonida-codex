import type {ReactNode} from 'react';

interface GlassCardProps {
  children: ReactNode;
  className?: string;
}

export function GlassCard({children, className = ''}: GlassCardProps) {
  return (
    <div
      className={`rounded-2xl border border-white/10 bg-[#140B24]/90 backdrop-blur-md shadow-lg shadow-black/40 ${className}`}
    >
      {children}
    </div>
  );
}
