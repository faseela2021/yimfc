# Football Club Manager

Build a mobile-first football club management web app (Supabase auth + Postgres, shadcn/ui). Make the club name configurable (default "MFC"). All money is in SAR.

LANDING PAGE (public, "/"): club crest, "Est. [club name]", intro: daily morning football sessions at the home ground and Friday matches at the big ground, fixed fee per confirmed player. Buttons "Sign in / Register" and "How it works" (scrolls to features). Features section: Daily morning football (attendance per session, attendance/reliability rate), Friday matches (admins post fixtures, members mark availability, confirmed players pay a fixed fee, no-show penalty), Member roster (self-register or admin-added; admin must approve before a member can play), Availability rate, Squad limits & fees (per-match squad cap, per-player fee, no-show penalty; admin tracks who paid/owes), Admin control. CTA "Ready to join the squad?" with "Get started". Footer: "[club name] · Club Management System".

ROLES: admin and member, stored in a separate user_roles table with RLS and a security-definer has_role function (never on the profile). Enforce access on the backend via RLS, not just the UI.

MEMBERS: self-register or admin-added. Status: pending / approved / rejected. Admin approves a member before they can play. There is no registration fee. Rejected members must NOT appear in the "Make admin" list. Maximum 3 admins at any time: promoting a 4th is blocked with a clear error ("Admin limit reached. Maximum 3 admins. Remove an existing admin first.") enforced both in the UI and in the database (trigger/function, race-safe).

FINANCE DASHBOARD (admin): fee types Monthly Fee, Friday Match Fee, Tournament Fee, with their amounts set in Club settings. Thulli (തുള്ളി) charity contributions from members are recorded separately and never count as fees. Record payments per member (amount, date, fee type, method, status paid/pending/overdue). Totals per fee type, overall summary, filters by date range/type/member/status. Members see only their own history and dues.
Monthly fee: SAR 5 per member per month unless changed in Club settings, generated automatically on the 1st of each month. Unpaid amounts carry over and accumulate (unpaid September, so SAR 10 shown on Oct 1, SAR 15 on Nov 1). Keep a running outstanding balance per member; marking paid clears the matching amount; support partial payments. The monthly job must be idempotent (no double charges) and skip rejected members.

SESSIONS: daily morning sessions auto-generated with default time 5:15 AM to 6:45 AM, plus admins can manually add/edit/cancel sessions (manual entry overrides the default after confirmation; admin can disable auto-generation for a date). Attendance per session; show each member's attendance/reliability rate. No duplicate sessions if the job runs twice.

FRIDAY MATCHES: admins post fixtures (date, ground, squad cap, per-player fee, no-show penalty); members mark availability; admin confirms squad up to the cap; confirmed players owe the fee; no-shows are charged the penalty. Tournaments with their own fee.

PROFILES: central member profile page (info, status, all fees and outstanding balance, payment history, attendance, club item contributions, admin notes). Every member name across admin screens is a clickable link (reusable MemberLink component) to that profile. Members get a "My Profile" view showing only their own data (same component, permissions toggled by role); direct access to another member's profile is denied. Club item contribution tracking (footballs, bibs, cones, first-aid, jerseys): item, quantity/value, date, member; club-wide summary and per-member history; admins add/edit/delete.

Start with the database schema and RLS, then auth, then the screens. Keep the design clean, in the logo's blue and red on white, mobile-first.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://yimfc.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/16997201-4e14-49c3-a83c-bcc8e7466e21).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
