import type {ReactNode} from 'react';

interface GlassCardProps {
  children: ReactNode;
  className?: string;
}

export function GlassCard({children, className = ''}: GlassCardProps) {
  return (
    <section
      className={`rounded-2xl bg-[#140B24]/90 border border-white/10 p-4 sm:p-5 ${className}`}
    >
      {children}
    </section>
  );
}
