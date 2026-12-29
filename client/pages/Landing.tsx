// @/pages/Landing.tsx — the public home page (route "/").
//
// Polish pass (Dec 2026), what changed and why:
//   • Hero fills the phone screen with 100svh, so the buttons are never hidden
//     behind the browser's address bar (100vh is taller than what you see).
//   • The background photo comes in three sizes; a phone downloads ~45 KB
//     instead of the 930 KB original.
//   • The typing headline no longer makes the page jump: space for the longest
//     phrase is kept. Screen readers hear the full school name once. People who
//     ask for less motion see the name without the typing.
//   • The white fade over the photo is eased (many soft steps), so there is no
//     visible band where it ends. On phones the photo sits behind a plain veil.
//   • Buttons never wrap onto two lines; blue buttons get blue-tinted shadows.
//   • Feature cards show what the system really does, each with its own icon.
//   • No "thousands of educators" claim; the footer year and name are live.
//
// Design pass (29 Dec 2026): Catalyst AI's look in Kalabo's black, blue and white.
//   • A dark hero: the photo under a black-to-blue veil, drifting blue glows and a
//     floating card of what the system does (no made-up figures).
//   • A see-through dark menu bar (Layout headerTone="dark", global.css .land-nav).
//   • Blocks slide up as they scroll into view (components/Reveal.tsx).
//   • The call to action uses the dashboard banner (.hero-band).

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { Reveal } from '@/components/Reveal';
import { APP_BRAND, SCHOOL_NAME } from '@/lib/school';
import {
  BarChart3,
  Check,
  ClipboardCheck,
  FileText,
  GraduationCap,
  MessageSquare,
  Settings,
  Sparkles,
  UserCheck,
  ArrowRight,
  CheckCircle2,
} from '@/components/icons';

const PHRASES = [APP_BRAND, 'planting for future harvest', 'enjoy your time'];
const LONGEST = PHRASES.reduce((a, b) => (b.length > a.length ? b : a));

/** True when the phone/computer is set to "reduce motion". */
function usePrefersReducedMotion() {
  const [reduce, setReduce] = useState(
    () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    const on = () => setReduce(mq.matches);
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, []);
  return reduce;
}

/** The typing headline: type, wait, delete, next phrase. */
function useTypingText(phrases: string[], enabled: boolean) {
  const [text, setText] = useState(enabled ? '' : phrases[0]);
  const [index, setIndex] = useState(0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!enabled) {
      setText(phrases[0]);
      return;
    }
    const phrase = phrases[index];
    if (!deleting && text === phrase) {
      const t = setTimeout(() => setDeleting(true), 2000);
      return () => clearTimeout(t);
    }
    if (deleting && text === '') {
      setDeleting(false);
      setIndex(i => (i + 1) % phrases.length);
      return;
    }
    const next = deleting ? phrase.slice(0, text.length - 1) : phrase.slice(0, text.length + 1);
    const t = setTimeout(() => setText(next), deleting ? 45 : 95);
    return () => clearTimeout(t);
  }, [text, deleting, index, enabled, phrases]);

  return text;
}

const FEATURES = [
  {
    icon: FileText,
    title: 'Results Entry',
    text: 'Teachers enter Week 4, Week 8 and end-of-term marks by class and subject, with checks that stop mistakes.',
  },
  {
    icon: BarChart3,
    title: 'Results Analysis',
    text: 'Grade spreads, pass rates and trends for every class, subject and teacher, ready for staff meetings.',
  },
  {
    icon: ClipboardCheck,
    title: 'SBA',
    text: 'School-Based Assessment tasks for every form, with totals, levels and ECZ score sheets worked out for you.',
  },
  {
    icon: GraduationCap,
    title: 'Report Cards',
    text: 'Professional report cards for a learner or a whole class, printed or downloaded in one go.',
  },
  {
    icon: UserCheck,
    title: 'Attendance',
    text: 'Daily and lesson registers, with alerts for learners who keep missing school.',
  },
  {
    icon: MessageSquare,
    title: 'Parents Portal & SMS',
    text: 'Parents and sponsors see results online, and get an SMS when results are published.',
  },
  {
    icon: Sparkles,
    title: 'AI Teaching Tools & eFile',
    text: "Lesson plans, schemes of work and tests drafted in minutes, and the teacher's file kept in one place.",
  },
  {
    icon: Settings,
    title: 'Classes & Staff',
    text: 'Classes, learners, teachers, departments and timetables, managed by the administrator.',
  },
];

const ADMIN_POINTS = [
  'School dashboard with key figures',
  'Classes, learners and enrolment',
  'Teachers, departments and subject allocation',
  'Report cards and results publishing',
  'Results analysis and trends',
];
const TEACHER_POINTS = [
  'Your own dashboard and classes',
  'Daily attendance registers',
  'Marks and SBA entry',
  'Class performance at a glance',
  'AI tools and your eFile',
];

// Shared button looks (one line, tinted shadow, small press-down).
const btnPrimary =
  'inline-flex items-center justify-center gap-2 whitespace-nowrap px-8 py-4 bg-blue-600 text-white rounded-xl font-semibold ' +
  'shadow-lg shadow-blue-600/25 hover:bg-blue-700 hover:shadow-xl hover:shadow-blue-600/30 hover:-translate-y-0.5 ' +
  'active:translate-y-0 active:scale-[0.98] transition-all duration-200';
const btnSecondary =
  'inline-flex items-center justify-center whitespace-nowrap px-8 py-4 border border-white/30 bg-white/10 text-white backdrop-blur-sm ' +
  'rounded-xl font-semibold hover:border-white/60 hover:bg-white/15 active:scale-[0.98] transition-all duration-200';

// What the floating hero card shows: things the system does, not figures.
const HERO_CARD = [
  { label: 'Week 8 marks', state: 'Entered and checked' },
  { label: 'Daily register', state: 'Taken for every class' },
  { label: 'SBA score sheets', state: 'Worked out for ECZ' },
  { label: 'Report cards', state: 'Ready to print' },
];

export default function Landing() {
  const reduceMotion = usePrefersReducedMotion();
  const typed = useTypingText(PHRASES, !reduceMotion);
  const year = new Date().getFullYear();

  return (
    <>
      <style>{`
        @keyframes landingRise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
        @keyframes landingBlink { 0%, 100% { opacity: 1; } 50% { opacity: 0; } }
        .landing-rise { animation: landingRise 0.7s cubic-bezier(0.22, 1, 0.36, 1) both; }
        .landing-cursor::after { content: '|'; margin-left: 2px; color: rgb(147 197 253); -webkit-text-fill-color: rgb(147 197 253); animation: landingBlink 1s steps(1) infinite; }
      `}</style>

      <Layout className="flex flex-col" headerTone="dark">
        {/* ---------- Hero ---------- */}
        <section className="relative w-full min-h-[calc(100svh-4rem)] overflow-hidden bg-[#05080f]">
          {/* Photo: the browser picks the size that fits the screen. */}
          <img
            src="/images/landingpage-bg-1920.jpg"
            srcSet="/images/landingpage-bg-960.jpg 960w, /images/landingpage-bg-1920.jpg 1920w, /images/landingpage-bg.jpg 6016w"
            sizes="100vw"
            alt=""
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover object-right"
          />
          {/* A black-to-blue veil, darker on the text side, so white text reads over the photo. */}
          {/* Phones: one even veil (the text covers the whole width). */}
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(5,8,15,.9)_0%,rgba(11,18,32,.86)_55%,rgba(30,58,138,.8)_100%)] lg:hidden" />
          {/* Computers: darker on the text side, the photo showing on the right. */}
          <div className="absolute inset-0 hidden lg:block bg-[linear-gradient(100deg,rgba(5,8,15,.94)_0%,rgba(11,18,32,.88)_38%,rgba(17,24,39,.62)_62%,rgba(30,64,175,.45)_100%)]" />
          <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#05080f]/70 to-transparent" />
          {/* Drifting blue glows */}
          <div aria-hidden="true" className="land-orb left-[-6rem] top-[18%] h-72 w-72 bg-blue-600" />
          <div aria-hidden="true" className="land-orb right-[8%] bottom-[-5rem] h-80 w-80 bg-blue-500 [animation-delay:-6s]" />

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-[calc(100svh-4rem)] flex items-center">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center w-full py-16 sm:py-20">
              <div className="space-y-8 landing-rise">
                <div className="inline-flex items-center gap-2 bg-white/10 px-4 py-2 rounded-full ring-1 ring-inset ring-white/20 backdrop-blur-sm">
                  <span className="h-2 w-2 rounded-full bg-blue-400 shadow-[0_0_0_4px_rgba(96,165,250,.25)]" />
                  <span className="text-sm font-medium text-blue-100">Empowering Education</span>
                </div>

                <div className="space-y-5">
                  <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold text-white leading-tight text-balance">
                    <span className="sr-only">Welcome to {SCHOOL_NAME}</span>
                    <span aria-hidden="true">
                      Welcome to
                      {/* The hidden copy of the longest phrase keeps its space,
                          so the page below never jumps while typing. */}
                      <span className="grid">
                        <span className="invisible col-start-1 row-start-1">{LONGEST}</span>
                        <span className={`col-start-1 row-start-1 bg-gradient-to-r from-blue-400 via-blue-300 to-white bg-clip-text text-transparent ${reduceMotion ? '' : 'landing-cursor'}`}>
                          {typed}
                        </span>
                      </span>
                    </span>
                  </h1>

                  <p className="text-lg sm:text-xl text-slate-300 max-w-lg leading-relaxed text-pretty">
                    Results, SBA, attendance and report cards for {SCHOOL_NAME}, in one place for teachers and
                    administrators.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-4 pt-2">
                  <Link to="/signup" className={`${btnPrimary} group`}>
                    Create Account
                    <ArrowRight size={20} className="transition-transform group-hover:translate-x-1" />
                  </Link>
                  <Link to="/signin" className={btnSecondary}>
                    Sign In
                  </Link>
                </div>
              </div>

              {/* Right: a floating card of what the system does (the photo shows round it). */}
              <div className="hidden lg:flex justify-end">
                <div className="float-card w-[22rem] rounded-2xl bg-white/10 p-5 text-white ring-1 ring-inset ring-white/20 shadow-2xl shadow-black/40 backdrop-blur-md landing-rise [animation-delay:.25s]">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-200">This term</p>
                    <span className="flex gap-1" aria-hidden="true"><span className="h-2 w-2 rounded-full bg-white/30" /><span className="h-2 w-2 rounded-full bg-white/30" /><span className="h-2 w-2 rounded-full bg-blue-400" /></span>
                  </div>
                  <ul className="mt-4 space-y-2.5 stagger">
                    {HERO_CARD.map(({ label, state }) => (
                      <li key={label} className="flex items-center gap-3 rounded-xl bg-white/5 px-3 py-2.5 ring-1 ring-inset ring-white/10">
                        <CheckCircle2 size={20} className="shrink-0 text-blue-300" aria-hidden="true" />
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold">{label}</span>
                          <span className="block text-xs text-slate-300">{state}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ---------- Features ---------- */}
        <section className="w-full py-16 sm:py-24 px-4 sm:px-6 lg:px-8 bg-slate-50">
          <div className="max-w-6xl mx-auto">
            <Reveal className="text-center mb-12 sm:mb-16">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600 mb-3">What it does</p>
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-slate-900 mb-4 text-balance">
                Everything the school runs on
              </h2>
              <p className="text-lg text-slate-600 max-w-2xl mx-auto text-pretty">
                From the first mark entered to the report card in a parent's hands.
              </p>
            </Reveal>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
              {FEATURES.map(({ icon: Icon, title, text }, k) => (
                <Reveal
                  key={title}
                  delay={(k % 4) * 80}
                  className="lift group h-full p-6 bg-white rounded-2xl border border-slate-200"
                >
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-600 to-blue-400 shadow-md shadow-blue-600/25 flex items-center justify-center mb-4 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3">
                    <Icon className="text-white" size={24} aria-hidden="true" />
                  </div>
                  <h3 className="text-lg font-semibold text-slate-900 mb-2">{title}</h3>
                  <p className="text-slate-600 leading-relaxed text-pretty">{text}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- Roles ---------- */}
        <section className="w-full py-16 sm:py-24 px-4 sm:px-6 lg:px-8 bg-white">
          <div className="max-w-6xl mx-auto">
            <Reveal className="text-center mb-12 sm:mb-16">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600 mb-3">Who it is for</p>
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-slate-900 mb-4 text-balance">
                Tailored for your role
              </h2>
              <p className="text-lg text-slate-600 max-w-2xl mx-auto text-pretty">
                Whether you run the school or teach in it, you see the tools you need.
              </p>
            </Reveal>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Administrator */}
              <Reveal className="lift flex flex-col p-8 bg-gradient-to-br from-blue-50 to-white rounded-2xl border-2 border-blue-200 shadow-lg shadow-blue-900/5">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center shadow-md shadow-blue-600/30">
                    <Settings className="text-white" size={24} aria-hidden="true" />
                  </div>
                  <h3 className="text-2xl font-bold text-slate-900">Administrator</h3>
                </div>
                <ul className="space-y-3 mb-8 flex-1">
                  {ADMIN_POINTS.map(p => (
                    <li key={p} className="flex items-start gap-3">
                      <Check size={18} className="text-blue-600 mt-0.5 shrink-0" aria-hidden="true" />
                      <span className="text-slate-700">{p}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  to="/signup?type=admin"
                  className="w-full whitespace-nowrap py-3 bg-blue-600 text-white rounded-lg font-semibold shadow-md shadow-blue-600/25 hover:bg-blue-700 active:scale-[0.98] transition-all text-center block"
                >
                  Create Admin Account
                </Link>
              </Reveal>

              {/* Teacher */}
              <Reveal delay={120} className="lift flex flex-col p-8 bg-gradient-to-br from-slate-50 to-white rounded-2xl border-2 border-slate-200 shadow-lg shadow-slate-900/5">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-12 h-12 bg-slate-800 rounded-lg flex items-center justify-center shadow-md shadow-slate-800/30">
                    <GraduationCap className="text-white" size={24} aria-hidden="true" />
                  </div>
                  <h3 className="text-2xl font-bold text-slate-900">Teacher</h3>
                </div>
                <ul className="space-y-3 mb-8 flex-1">
                  {TEACHER_POINTS.map(p => (
                    <li key={p} className="flex items-start gap-3">
                      <Check size={18} className="text-slate-700 mt-0.5 shrink-0" aria-hidden="true" />
                      <span className="text-slate-700">{p}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  to="/signup?type=teacher"
                  className="w-full whitespace-nowrap py-3 border-2 border-slate-800 text-slate-900 rounded-lg font-semibold hover:bg-slate-100 active:scale-[0.98] transition-all text-center block"
                >
                  Create Teacher Account
                </Link>
              </Reveal>
            </div>
          </div>
        </section>

        {/* ---------- Call to action ---------- */}
        <section className="hero-band w-full py-16 sm:py-24 px-4 sm:px-6 lg:px-8">
          <div className="hero-dots" aria-hidden="true" />
          <div className="hero-glow" aria-hidden="true" />
          <Reveal className="relative max-w-4xl mx-auto text-center space-y-6">
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white text-balance">
              Ready when you are
            </h2>
            <p className="text-lg text-slate-300 max-w-2xl mx-auto text-pretty">
              Built for the teachers and administrators of {SCHOOL_NAME}.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center pt-2">
              <Link
                to="/signup"
                className="inline-flex items-center justify-center whitespace-nowrap px-8 py-3.5 bg-blue-600 text-white rounded-xl font-semibold shadow-lg shadow-blue-600/30 hover:bg-blue-500 active:scale-[0.98] transition-all duration-200"
              >
                Get Started
              </Link>
              <Link
                to="/signin"
                className="inline-flex items-center justify-center whitespace-nowrap px-8 py-3.5 border-2 border-white text-white rounded-xl font-semibold hover:bg-white/10 active:scale-[0.98] transition-all duration-200"
              >
                Sign In
              </Link>
            </div>
          </Reveal>
        </section>

        <footer className="w-full py-8 px-4 sm:px-6 lg:px-8 bg-[#05080f] text-slate-400 text-center text-sm border-t border-white/5">
          <p>
            &copy; {year} {SCHOOL_NAME}. All rights reserved.
          </p>
        </footer>
      </Layout>
    </>
  );
}
