import { useState, type ReactNode } from 'react';
import { Link, useLocation } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Activity, ArrowUpRight, CalendarDays, ChevronRight, CircleHelp, Home, LayoutDashboard, Menu, Package, Settings, Shield, Trophy, UserRound, Users, Wallet, X } from 'lucide-react';
import { AccountLink } from './account-link';
import { Brand } from './brand';
import { clubSettingsQuery } from '@/lib/club-settings.functions';
import { Button, type ButtonProps } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
const navigation = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/members', label: 'Members', icon: Users },
  { to: '/sessions', label: 'Morning sessions', icon: CalendarDays },
  { to: '/matches', label: 'Matches & tournaments', icon: Trophy },
  { to: '/finance', label: 'Finance', icon: Wallet },
  { to: '/equipment', label: 'Club contributions', icon: Package },
  { to: '/profile', label: 'My Profile', icon: UserRound },
  { to: '/settings', label: 'Club settings', icon: Settings },
] as const;
export function Workspace({ children, title, subtitle, action }: { children: ReactNode; title: string; subtitle: string; action?: ReactNode }) {
  const { data: settings } = useSuspenseQuery(clubSettingsQuery());
  const pathname = useLocation({ select: s => s.pathname });
  const [menu, setMenu] = useState(false);
  return <div className="min-h-screen bg-muted/60"><aside className={cn('fixed inset-y-0 left-0 z-40 w-[250px] border-r bg-card px-5 py-7 transition-transform lg:translate-x-0', menu ? 'translate-x-0' : '-translate-x-full')}><Brand name={settings.club_name} compact /><div className="mb-5 mt-9 flex items-center gap-2 rounded-lg bg-secondary px-3 py-2.5 text-[11px] font-semibold text-primary"><Shield className="h-4 w-4" /> Club management <span className="ml-auto text-[9px]">PREVIEW</span></div><p className="label-kicker mb-3 px-3 text-muted-foreground/70">YOUR CLUB</p><nav className="space-y-1.5">{navigation.map(n => <Link key={n.to} to={n.to} onClick={() => setMenu(false)} className={cn('flex items-center gap-3 rounded-lg px-3 py-3 text-xs font-medium transition-colors', pathname === n.to || n.to === '/members' && pathname.startsWith('/members/') ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-secondary hover:text-primary')}><n.icon className="h-[17px] w-[17px]" />{n.label}{n.to === '/members' && <span className="ml-auto rounded bg-secondary px-1.5 py-0.5 text-[9px] text-primary">2</span>}</Link>)}</nav><div className="absolute inset-x-5 bottom-7"><div className="mb-5 rounded-xl border bg-club-light p-4"><CircleHelp className="h-5 w-5 text-primary" /><p className="mt-3 text-xs font-semibold">Football, without the fuss.</p><p className="mt-2 text-[11px] leading-5 text-muted-foreground">Your team’s home, on and off the pitch.</p><Link to="/" className="mt-3 inline-flex gap-2 text-[11px] font-semibold text-primary">Back to club home <ArrowUpRight className="h-3 w-3" /></Link></div><Link to="/auth" className="flex items-center gap-3 rounded-lg px-2 py-2"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-xs font-bold text-primary">AI</span><div><p className="text-xs font-semibold">Sample administrator</p><p className="mt-1 text-[10px] text-muted-foreground">Read-only club preview</p></div><ChevronRight className="ml-auto h-4 w-4 text-muted-foreground" /></Link></div></aside>{menu && <button className="fixed inset-0 z-30 bg-club-dark/50 lg:hidden" onClick={() => setMenu(false)} aria-label="Close navigation" />}
  <div className="lg:ml-[250px]"><header className="flex h-19 items-center justify-between border-b bg-card px-5 sm:px-9"><div className="flex items-center gap-3"><Button className="lg:hidden" variant="ghost" size="icon" onClick={() => setMenu(!menu)} aria-label={menu ? 'Close menu' : 'Open menu'}>{menu ? <X /> : <Menu />}</Button><Home className="hidden h-4 w-4 text-muted-foreground sm:block" /><span className="hidden text-xs text-muted-foreground sm:block">Your club</span><ChevronRight className="hidden h-3 w-3 text-muted-foreground sm:block" /><span className="text-xs font-semibold">{title}</span></div><Button asChild variant="outline" className="rounded-lg text-xs shadow-none"><AccountLink signedOutLabel="Member sign in" /></Button></header>
  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-warning/15 bg-warning-soft px-5 py-3 text-[11px] text-warning sm:px-9"><span className="flex items-center gap-2"><Activity className="h-3.5 w-3.5" /><strong>Read-only preview</strong> · Sample data, not real club records.</span><Link to="/auth" className="font-semibold underline underline-offset-2">Sign in or register</Link></div>
  <main className="mx-auto max-w-[1400px] px-5 py-8 sm:px-9 sm:py-10"><div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center"><div><h1 className="text-[28px] font-extrabold tracking-[-.035em]">{title}</h1><p className="mt-2 text-xs leading-6 text-muted-foreground">{subtitle}</p></div>{action}</div>{children}<p className="mt-10 text-center text-[10px] text-muted-foreground">{settings.club_name} · Club Management System · All amounts in SAR</p></main></div></div>;
}
export function StatusBadge({ status }: { status: string }) { return <span className={cn('inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold capitalize', ['approved','paid','completed','confirmed'].includes(status) ? 'bg-secondary text-primary' : ['pending','upcoming','scheduled'].includes(status) ? 'bg-warning-soft text-warning' : 'bg-danger-soft text-destructive')}>{status}</span>; }
export function StatCard({ label, value, detail, icon: Icon }: { label: string; value: string | number; detail: string; icon: typeof Users }) { return <div className="panel p-5"><div className="flex items-center justify-between gap-3"><span className="text-[11px] font-medium text-muted-foreground">{label}</span><div className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary"><Icon className="h-4 w-4 text-primary" /></div></div><p className="mt-3 font-display text-[28px] font-extrabold tracking-tight">{value}</p><p className="mt-2 text-[10px] text-muted-foreground">{detail}</p></div>; }
export function SectionTitle({ children, link }: { children: ReactNode; link?: typeof navigation[number]['to'] }) { return <div className="mb-5 flex items-center justify-between"><h2 className="text-sm font-bold">{children}</h2>{link && <Link to={link} className="flex items-center gap-1 text-[10px] font-semibold text-primary">View all <ChevronRight className="h-3 w-3" /></Link>}</div>; }
export function PreviewAction({
  label,
  title,
  description,
  saveLabel = "Save changes",
  variant = "default",
  size = "default",
  ariaLabel,
  children,
}: {
  label: ReactNode;
  title: string;
  description?: string;
  saveLabel?: string;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  /** Names the button for screen readers when the same label repeats in a list. */
  ariaLabel?: string;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        onClick={() => setOpen(true)}
        variant={variant}
        size={size}
        aria-label={ariaLabel}
        className="rounded-lg text-xs shadow-none"
      >
        {label}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto rounded-2xl">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>
              {description && <span className="mb-1 block">{description}</span>}
              This is a read-only preview, so nothing you enter here is saved.
            </DialogDescription>
          </DialogHeader>
          {children}
          <Button disabled className="mt-2 h-auto min-h-9 whitespace-normal">
            {saveLabel} (unavailable in preview)
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
