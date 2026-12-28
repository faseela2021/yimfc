import { Link } from '@tanstack/react-router';
import clubLogo from '@/assets/club-logo.png';
import { cn } from '@/lib/utils';
export function Crest({ className }: { className?: string }) {
  return <img src={clubLogo} alt="Youth India FC Malaz logo" width={269} height={245} className={cn('h-16 w-auto shrink-0', className)} />;
}
export function Brand({ name, compact = false }: { name: string; compact?: boolean }) {
  return <Link to="/" className="flex items-center gap-3"><Crest /><div className="min-w-0"><div className={cn('font-display text-sm font-extrabold tracking-tight', !compact && 'sm:text-base')}>{name.replace('-Malaz', '')}</div><div className="mt-1 text-[10px] font-semibold tracking-[.22em] text-muted-foreground">MALAZ · RIYADH</div></div></Link>;
}
