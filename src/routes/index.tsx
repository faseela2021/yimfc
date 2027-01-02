import { createFileRoute, Link } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { ArrowRight, ArrowUpRight, CalendarDays, Check, CheckCircle2, Clock3, HeartHandshake, MapPin, ShieldCheck, Sun, Trophy, Users, Wallet, Activity, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PublicHeader } from '@/components/club/public-header';
import { ClubGallery, HeroPhoto } from '@/components/club/club-gallery';
import { Crest, Brand } from '@/components/club/brand';
import { clubSettingsQuery } from '@/lib/club-settings.functions';
import { meta } from '@/lib/club-rules';
export const Route = createFileRoute('/')({
  loader: ({ context }) => context.queryClient.ensureQueryData(clubSettingsQuery()),
  head: () => meta('A little football. A lot of belonging.', 'Daily morning football, Friday matches, and a community united by the beautiful game in Malaz, Riyadh.'),
  component: Home,
});
const features = [
  { icon: Sun, number: '01', title: 'Start the day on the pitch', text: 'Daily morning football, made part of your routine. Track session attendance and build your reliability rate.', tag: 'DAILY MORNING FOOTBALL' },
  { icon: Trophy, number: '02', title: 'Make Fridays count', text: 'Find the next fixture, mark your availability, and join the confirmed squad. Fixed player fees and clear no-show penalties.', tag: 'FRIDAY MATCHES' },
  { icon: Users, number: '03', title: 'Know your teammates', text: 'Register yourself or be added by an admin. Once a club admin approves you, you’re ready to play.', tag: 'MEMBER ROSTER' },
  { icon: Activity, number: '04', title: 'Show up. Stay consistent.', text: 'Your availability and attendance rates tell your football story. Keep track of the sessions and matches you’re part of.', tag: 'AVAILABILITY & ATTENDANCE' },
  { icon: Wallet, number: '05', title: 'Fair squads. Clear fees.', text: 'Squad caps keep every match balanced. See match fees, monthly dues, and payment history — all in SAR, all in one place.', tag: 'SQUAD LIMITS & FEES' },
  { icon: ShieldCheck, number: '06', title: 'Less admin. More football.', text: 'Approve members, organize sessions, manage finances, and track club equipment. A shared home for everything off the pitch.', tag: 'ADMIN CONTROL' },
];
function Home() {
  const { data: settings } = useSuspenseQuery(clubSettingsQuery());
  return <><PublicHeader name={settings.club_name} /><main>
    <section className="page-width grid items-center gap-14 py-12 lg:grid-cols-[1.03fr_1fr] lg:gap-12 lg:py-[76px]">
      <div><div className="mb-7 inline-flex items-center gap-2 rounded-full border border-primary/15 bg-secondary/60 px-3 py-1.5 text-[11px] font-semibold text-primary"><span className="h-1.5 w-1.5 rounded-full bg-primary" /> EST. {settings.club_name}</div>
      <div className="border-l-[5px] border-club-red pl-3.5 sm:border-l-[7px] sm:pl-5"><h1 lang="ml" className="font-malayalam-serif text-[6.6vw] font-black leading-[1.45] text-primary sm:text-[44px] lg:text-[36px] xl:text-[44px]">ആരോഗ്യമുള്ള ശരീരം,<br /><span className="inline-block text-club-red">നന്മയുള്ള മനസ്സ്<WavyStripe /></span></h1>
      <p className="mt-4 font-latin-serif text-[5.6vw] font-extrabold leading-tight text-club-gold sm:text-[34px] lg:text-[28px] xl:text-[34px]">Never Miss Fajr</p></div>
      <p className="mt-6 max-w-[420px] text-[15px] leading-[1.85] text-muted-foreground">The game brings us together. The community keeps us coming back. Join our daily morning sessions and Friday matches in Malaz, Riyadh.</p>
      <div className="mt-8 flex flex-wrap gap-3"><Button asChild className="h-12 rounded-lg px-6"><Link to="/auth">Sign in / Register <ArrowUpRight className="ml-3" /></Link></Button><Button variant="outline" className="h-12 rounded-lg px-6 shadow-none" onClick={() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })}>How it works <ChevronRight className="ml-2" /></Button></div>
      <div className="mt-8 flex items-center gap-2 text-[11px] text-muted-foreground"><ShieldCheck className="h-4 w-4 text-primary" /><span>One community. Fair fees. More time for football.</span></div></div>
      <div className="relative mb-6 lg:mb-0"><div className="relative overflow-hidden rounded-[24px]"><HeroPhoto /><div className="absolute left-7 top-7 flex items-center gap-2 rounded-full border border-primary-foreground/30 bg-club-dark/25 px-3 py-2 text-[10px] font-semibold tracking-widest text-primary-foreground backdrop-blur-sm"><MapPin className="h-3 w-3" /> MALAZ, RIYADH</div><div className="absolute right-6 top-6 hidden h-24 w-24 items-center justify-center rounded-full bg-white sm:flex"><Crest /></div></div>
      <div className="soft-shadow absolute -bottom-6 right-4 flex items-center gap-4 rounded-xl border bg-card py-4 pl-4 pr-7 sm:-left-6 sm:right-auto"><div className="flex h-12 w-12 items-center justify-center rounded-xl bg-secondary text-primary"><Sun className="h-6 w-6" /></div><div><p className="text-xs font-bold">A fresh start, every day</p><p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-muted-foreground"><Clock3 className="h-3 w-3" /> 5:15 AM – 6:45 AM</p></div><span className="ml-2 h-2 w-2 rounded-full bg-primary" /></div></div>
    </section>
    <section className="page-width mb-20 mt-5 grid grid-cols-2 gap-5 rounded-2xl border bg-card px-6 py-7 sm:grid-cols-4 sm:divide-x sm:divide-border sm:py-8"><QuickFact icon={Sun} title="Daily mornings" text="5:15 – 6:45 AM" /><QuickFact icon={CalendarDays} title="Friday matchdays" text="A bigger game. A bigger ground." /><QuickFact icon={Wallet} title="Simple, fixed fees" text="Per confirmed player · SAR" /><QuickFact icon={HeartHandshake} title="Built on community" text="Everyone has a place here" /></section>
    <ClubGallery />
    <section id="how-it-works" className="border-y bg-club-light py-16 sm:py-20"><div className="page-width"><div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><span className="label-kicker text-club-red">FOOTBALL FIRST. EVERYTHING ELSE, SORTED.</span><h2 className="mt-4 text-3xl font-extrabold tracking-[-.035em] sm:text-[38px]">Your club, all in one place.</h2></div><p className="max-w-[335px] text-sm leading-7 text-muted-foreground">From the first whistle to the final payment,<br className="hidden sm:block" /> everything your squad needs to stay connected.</p></div><div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{features.map(f => <article key={f.number} className="feature-card rounded-2xl border bg-card p-7"><div className="flex items-center justify-between"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary text-primary"><f.icon className="h-5 w-5" strokeWidth={1.7} /></div><span className="font-display text-xs font-semibold text-muted-foreground/50">{f.number}</span></div><p className="mt-7 text-[9px] font-bold tracking-[.13em] text-primary">{f.tag}</p><h3 className="mt-2 text-[18px] font-bold tracking-tight">{f.title}</h3><p className="mt-3 text-[13px] leading-[1.85] text-muted-foreground">{f.text}</p></article>)}</div></div></section>
    <section id="club-life" className="page-width grid gap-10 py-16 sm:py-20 lg:grid-cols-2 lg:gap-20"><div><span className="label-kicker text-club-red">MORE THAN A MATCH</span><h2 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight sm:text-[38px]">A team on the pitch.<br />A community beyond it.</h2><p className="mt-5 max-w-md text-sm leading-7 text-muted-foreground">Football is better when everyone plays their part. We keep things simple, transparent, and welcoming — so you can focus on enjoying the game.</p><Link to="/dashboard" className="mt-6 inline-flex items-center gap-3 text-sm font-semibold text-primary">Take a look around the club <ArrowRight className="h-4 w-4" /></Link></div><div className="grid gap-4">{[['Show up for each other', 'Mark your availability and help your teammates plan.'], ['Keep it fair and transparent', 'Know your fees, payments, and place in the squad.'], ['Contribute to the club', 'Footballs, bibs, cones — small contributions make a big difference.']].map(([title,text]) => <div key={title} className="flex gap-4 rounded-xl border bg-card p-5"><CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-primary" /><div><h3 className="text-sm font-bold">{title}</h3><p className="mt-2 text-xs leading-6 text-muted-foreground">{text}</p></div></div>)}</div></section>
    <section className="page-width pitch-lines relative mb-16 overflow-hidden rounded-[22px] bg-club-dark px-7 py-12 text-center text-primary-foreground sm:py-14"><div className="pointer-events-none absolute -right-16 top-[-90px] h-80 w-80 rounded-full border border-primary-foreground/10" /><div className="relative"><div className="mb-4 inline-flex gap-1 text-club-rose"><Check className="h-4 w-4" /><span className="label-kicker">YOUR NEXT CHAPTER STARTS HERE</span></div><h2 className="text-3xl font-bold tracking-tight sm:text-[38px]">Ready to join the squad?</h2><p className="mt-4 text-sm text-primary-foreground/65">Bring your passion. We’ll bring the football.</p><Button asChild className="mt-7 h-12 rounded-lg bg-club-red px-7 font-bold text-primary-foreground hover:bg-club-red/90"><Link to="/auth">Get started <ArrowUpRight className="ml-4" /></Link></Button><p className="mt-5 text-[10px] text-primary-foreground/50">Register · Get approved · Get on the pitch</p></div></section>
  </main><footer className="border-t bg-card"><div className="page-width flex flex-col items-center justify-between gap-5 py-7 sm:flex-row"><Brand name={settings.club_name} compact /><p className="text-[10px] text-muted-foreground">{settings.club_name} · Club Management System</p><div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">Made for the beautiful game <HeartHandshake className="h-3 w-3 text-primary" /></div></div></footer></>;
}
function QuickFact({ icon: Icon, title, text }: { icon: typeof Sun; title: string; text: string }) {
  return <div className="flex flex-col items-start gap-2 sm:items-center sm:text-center"><Icon className="mb-1 h-5 w-5 text-primary" strokeWidth={1.7} /><h3 className="text-xs font-bold">{title}</h3><p className="text-[10px] leading-5 text-muted-foreground">{text}</p></div>;
}
/** A wavy line fading from club blue to club red, as wide as the text above it. */
function WavyStripe() {
  return (
    <svg
      viewBox="0 0 240 14"
      fill="none"
      aria-hidden="true"
      className="mt-1 block h-auto w-0 min-w-full"
    >
      <defs>
        <linearGradient id="wavy-stripe">
          <stop stopColor="var(--primary)" />
          <stop offset="1" stopColor="var(--club-red)" />
        </linearGradient>
      </defs>
      <path
        d="M3 7q9.75-9 19.5 0t19.5 0t19.5 0t19.5 0t19.5 0t19.5 0t19.5 0t19.5 0t19.5 0t19.5 0t19.5 0t19.5 0"
        stroke="url(#wavy-stripe)"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
}
