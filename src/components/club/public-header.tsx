import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Menu, X } from 'lucide-react';
import { AccountLink } from './account-link';
import { Brand } from './brand';
import { Button } from '@/components/ui/button';
export function PublicHeader({ name }: { name: string }) {
  const [open, setOpen] = useState(false);
  return <header className="relative z-20 border-b bg-card"><div className="page-width flex h-[88px] items-center justify-between gap-5"><Brand name={name} /><nav className="hidden items-center gap-8 text-[13px] font-medium md:flex"><a href="#how-it-works" className="transition-colors hover:text-primary">How it works</a><a href="#club-life" className="transition-colors hover:text-primary">Club life</a><Link to="/dashboard" className="transition-colors hover:text-primary">Explore the club</Link></nav><div className="flex items-center gap-2"><Button asChild className="hidden h-10 rounded-lg px-5 sm:inline-flex"><AccountLink signedOutLabel="Sign in / Register" /></Button><Button variant="ghost" size="icon" className="md:hidden" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</Button></div></div>{open && <nav className="absolute inset-x-0 top-full flex flex-col gap-5 border-b bg-card px-6 py-6 text-sm shadow-lg"><a href="#how-it-works" onClick={() => setOpen(false)}>How it works</a><a href="#club-life" onClick={() => setOpen(false)}>Club life</a><Link to="/dashboard">Explore the club</Link><Link to="/auth" className="font-semibold text-primary">Sign in / Register</Link></nav>}</header>;
}
