import { Link } from '@tanstack/react-router';
import { Goal } from 'lucide-react';
import { cn } from '@/lib/utils';
export function Crest({ className }: { className?: string }) {
  return <div className={cn('relative flex h-12 w-11 shrink-0 flex-col items-center justify-center bg-primary text-primary-foreground', className)} style={{ clipPath: 'polygon(0 0,100% 0,100% 73%,50% 100%,0 73%)' }} aria-label="Youth India football club crest"><span className="text-[8px] font-bold tracking-[.18em]">YIFC</span><Goal className="mt-0.5 h-5 w-5" strokeWidth={1.6} /></div>;
}
export function Brand({ name, compact = false }: { name: string; compact?: boolean }) {
  return <Link to="/" className="flex items-center gap-3"><Crest /><div className="min-w-0"><div className={cn('font-display text-sm font-extrabold tracking-tight', !compact && 'sm:text-base')}>{name.replace('-Malaz', '')}</div><div className="mt-1 text-[10px] font-semibold tracking-[.22em] text-muted-foreground">MALAZ · RIYADH</div></div></Link>;
}
