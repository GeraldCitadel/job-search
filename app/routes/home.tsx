import { useEffect, useState } from "react";
import { Link } from "react-router";
import type { Route } from "./+types/home";
import { ArrowRight, BriefcaseBusiness, Check, FileText, Mail, Menu, Phone, ShieldCheck, Target, WandSparkles, X, Zap } from "lucide-react";

export function meta({ }: Route.MetaArgs) {
  return [
    { title: "ApplyPilot — AI-Powered CV Parsing & Smart Job Matching" },
    { name: "description", content: "Upload your CV or enter your skills to find high-confidence job matches (75%+) powered by Gemini and Groq, complete with AI-generated cover letters and one-click apply." },
  ];
}

const features = [
  { icon: FileText, title: "CV intelligence", text: "Turn your CV into structured skills, experience, and target roles in seconds.", style: "bg-teal-50 text-teal-700" },
  { icon: Target, title: "Precision matching", text: "Score opportunities against your profile and focus on the strongest matches.", style: "bg-burgundy-50 text-burgundy-800" },
  { icon: WandSparkles, title: "Tailored applications", text: "Create role-specific CV summaries and cover letters without starting from scratch.", style: "bg-amber-50 text-amber-700" },
];

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [menuOpen]);

  return (
    <div className="min-h-screen overflow-hidden bg-[#fbfdfc] text-slate-950">
      <header className="relative z-50 border-b border-slate-200/70 bg-[#fbfdfc]/90 backdrop-blur-xl">
        <nav className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8 lg:px-10">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-600 text-sm font-black text-white">AP</span>
            <span className="text-xl font-bold tracking-tight">ApplyPilot</span>
          </Link>

          <div className="hidden items-center gap-8 md:flex">
            <a href="#features" className="text-sm font-semibold text-slate-600 hover:text-teal-700">
              Features
            </a>
            <a href="#how-it-works" className="text-sm font-semibold text-slate-600 hover:text-teal-700">
              How it works
            </a>
            <a href="#insights" className="text-sm font-semibold text-slate-600 hover:text-teal-700">
              Why ApplyPilot
            </a>
          </div>
          <div className="hidden items-center gap-3 md:flex">
            <Link to="/login" className="rounded-xl px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-100">
              Sign in
            </Link>
            <Link to="/register" className="rounded-xl bg-burgundy-800 px-5 py-2.5 text-sm font-bold text-white hover:bg-burgundy-900">
              Register
            </Link>
          </div>
          <button type="button" onClick={() => setMenuOpen(true)} className="grid h-11 w-11 place-items-center rounded-xl border border-slate-200 bg-white md:hidden cursor-pointer" aria-label="Open navigation menu">
            <Menu size={22} />
          </button>
        </nav>
      </header>

      {menuOpen && (
        <div className="fixed inset-0 z-[100] md:hidden">
          <button className="absolute inset-0 bg-slate-950/30 backdrop-blur-sm cursor-pointer" onClick={() => setMenuOpen(false)} aria-label="Close navigation menu" />
          <aside className="absolute right-0 top-0 h-full w-[86%] max-w-sm bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="text-lg font-bold">
                ApplyPilot
              </span>
              <button type="button" onClick={() => setMenuOpen(false)} className="grid h-11 w-11 place-items-center rounded-xl border border-slate-200" aria-label="Close menu">
                <X size={21} />
              </button>
            </div>
            <div className="mt-10 flex flex-col gap-2">
              {[['Features', '#features'], ['How it works', '#how-it-works'], ['Why ApplyPilot', '#insights']].map(([label, href]) =>
                <a key={href} href={href} onClick={() => setMenuOpen(false)} className="flex items-center justify-between rounded-xl px-4 py-3.5 text-base font-bold text-slate-700 hover:bg-slate-50">{label}<ArrowRight size={18} />
                </a>)}
            </div>
            <div className="mt-8 grid gap-3 border-t border-slate-100 pt-6">
              <Link to="/login" onClick={() => setMenuOpen(false)} className="rounded-xl border border-slate-200 px-5 py-3.5 text-center text-sm font-bold">
                Sign in
              </Link>
              <Link to="/login" onClick={() => setMenuOpen(false)} className="rounded-xl bg-burgundy-800 px-5 py-3.5 text-center text-sm font-bold text-white">
                Register
              </Link>
            </div>
          </aside>
        </div>
      )}

      <main>
        <section className="relative">
          <div className="absolute left-[-8rem] top-14 h-72 w-72 rounded-full bg-teal-100/60 blur-3xl" />
          <div className="absolute right-[-10rem] top-[-4rem] h-96 w-96 rounded-full bg-burgundy-50 blur-3xl" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 py-16 sm:px-8 md:py-24 lg:grid-cols-[1.08fr_.92fr] lg:px-10 lg:py-28">
            <div>
              <h1 className="max-w-3xl text-5xl font-black leading-[1.02] tracking-[-0.045em] sm:text-6xl lg:text-[72px]">Stop searching.<br />Start <span className="text-teal-600">matching.</span>
              </h1>
              <p className="mt-7 max-w-xl text-lg leading-8 text-slate-600">
                ApplyPilot understands your CV, finds high-confidence opportunities, and prepares tailored applications—so you spend less time applying and more time interviewing.

              </p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <Link to="/login" className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-6 py-4 text-sm font-bold text-white shadow-lg hover:bg-teal-700">
                  Find my next role <ArrowRight size={18} />
                </Link>
                <a href="#how-it-works" className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-4 text-sm font-bold text-slate-700 hover:text-teal-700">
                  See how it works
                </a>
              </div>
              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm font-semibold text-slate-500">
                <span className="flex items-center gap-2">
                  <Check size={16} className="text-teal-600" /> 75%+ match scores</span>
                <span className="flex items-center gap-2">
                  <Check size={16} className="text-teal-600" /> AI-tailored documents
                </span>
              </div>
            </div>
            <div className="relative mx-auto w-full max-w-[520px] lg:mx-0 lg:ml-auto">
              <div className="absolute -left-5 top-18 z-20 hidden rounded-2xl border border-teal-100 bg-white p-1.5 shadow-xl sm:block">
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-50 text-teal-700">
                    <Target size={20} />
                  </span>
                  <div>
                    <p className="text-[11px] font-bold uppercase text-slate-400">
                      Top match
                    </p>
                    <p className="text-sm font-black">92% fit</p>
                  </div>
                </div>
              </div>
              <div className="relative rounded-[28px] border border-slate-200 bg-white p-5 shadow-[0_30px_80px_rgba(15,23,42,.12)] sm:p-7">
                <div className="mb-6 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.12em] text-slate-400">
                      Recommended role
                    </p>
                    <p className="mt-1 text-sm font-bold">Based on your CV</p>
                  </div>
                  <span className="rounded-full bg-teal-50 px-3 py-1.5 text-xs font-black text-teal-700">92% match</span>
                </div>
                <div className="rounded-2xl border border-slate-200 p-5">
                  <div className="flex items-start gap-4">
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-burgundy-800 text-white">
                      <BriefcaseBusiness size={23} />
                    </span>
                    <div>
                      <p className="font-black">Senior Product Designer</p>
                      <p className="mt-1 text-sm text-slate-500">Northstar Labs · Remote</p>
                    </div>
                  </div>
                  <div className="mt-5 flex flex-wrap gap-2">{['Figma', 'Research', 'Design Systems'].map((skill) =>
                    <span key={skill} className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-bold text-slate-600">
                      {skill}
                    </span>
                  )}
                  </div>
                  <div className="mt-5 h-2 rounded-full bg-slate-100">
                    <div className="h-full w-[92%] rounded-full bg-teal-500" />
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs text-slate-400">CV alignment</p>
                    <p className="mt-1 text-lg font-black">Excellent</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs text-slate-400">Experience</p>
                    <p className="mt-1 text-lg font-black">Strong fit</p>
                  </div>
                </div>
              </div>
              <div className="absolute -bottom-7 -right-3 z-20 hidden items-center gap-3 rounded-2xl bg-slate-950 p-4 text-white shadow-xl sm:flex">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-burgundy-800">
                  <Zap size={19} />
                </span>
                <div>
                  <p className="text-[11px] text-slate-400">Application kit</p>
                  <p className="text-sm font-bold">Ready in one click</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="border-y border-slate-200/70 bg-white py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-black uppercase tracking-[0.18em] text-teal-700">Built for the modern job seeker</p>
              <h2 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl">Your entire job-search workflow, simplified.</h2>
            </div>
            <div className="mt-12 grid gap-5 md:grid-cols-3">{features.map((feature) => {
              const Icon = feature.icon;
              return <article key={feature.title} className="group rounded-3xl border border-slate-200 bg-[#fbfdfc] p-7 transition hover:-translate-y-1 hover:border-teal-200 hover:shadow-xl">
                <span className={`grid h-12 w-12 place-items-center rounded-2xl ${feature.style}`}>
                  <Icon size={22} />
                </span>
                <h3 className="mt-6 text-xl font-black">{feature.title}</h3>
                <p className="mt-3 leading-7 text-slate-600">{feature.text}</p>
                <span className="mt-6 inline-flex items-center gap-1 text-sm font-bold text-teal-700">Explore <ArrowRight size={15} />
                </span>
              </article>;
            })}
            </div>
          </div>
        </section>

        <section id="how-it-works" className="py-20 sm:py-24">
          <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-[.8fr_1.2fr] lg:px-10">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.18em] text-burgundy-800">One focused workflow</p>
              <h2 className="mt-4 max-w-md text-3xl font-black tracking-tight sm:text-4xl">From CV to interview-ready application.</h2>
              <p className="mt-5 max-w-md leading-7 text-slate-600">Keep your profile, matches, and documents connected for every opportunity.</p>
              <Link to="/login" className="mt-8 inline-flex items-center gap-2 rounded-xl bg-slate-950 px-5 py-3.5 text-sm font-bold text-white hover:bg-teal-700">Get started <ArrowRight size={17} />
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              {[['01', 'Upload', 'Add your CV or skills once.'], ['02', 'Match', 'Review roles ranked for fit.'], ['03', 'Apply', 'Tailor and apply confidently.']].map(([number, title, text]) =>
                <div key={number} className="rounded-3xl border border-slate-200 bg-white p-6">
                  <span className="text-5xl font-black text-slate-100">{number}</span>
                  <h3 className="mt-10 text-lg font-black">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-500">{text}</p>
                </div>
              )}
            </div>
          </div>
        </section>

        <section id="insights" className="px-5 pb-20 sm:px-8 sm:pb-24 lg:px-10">
          <div className="mx-auto grid max-w-7xl overflow-hidden rounded-[32px] bg-slate-950 lg:grid-cols-2">
            <div className="p-8 sm:p-12 lg:p-14">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-teal-500 text-white">
                <ShieldCheck size={24} />
              </span>
              <h2 className="mt-8 text-3xl font-black text-white sm:text-4xl">Apply with evidence, not guesswork.</h2>
              <p className="mt-5 max-w-lg leading-7 text-slate-300">See where your experience aligns before investing time in an application.</p>
              <div className="mt-8 space-y-3">
                {['High-confidence matches only', 'Clear skill and experience scoring', 'Reusable AI-generated documents'].map((item) =>
                  <div key={item} className="flex items-center gap-3 text-sm font-semibold text-white">
                    <span className="grid h-6 w-6 place-items-center rounded-full bg-teal-500/15 text-teal-400">
                      <Check size={14} />
                    </span>
                    {item}
                  </div>
                )}
              </div>
            </div>
            <div className="relative min-h-[360px] bg-[linear-gradient(135deg,#0d9488,#134e4a)] p-8 sm:p-12">
              <div className="relative mx-auto max-w-md rotate-[-2deg] rounded-3xl bg-white p-6 shadow-2xl">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-black">Match summary</p>
                  <ShieldCheck className="text-teal-600" size={22} />
                </div>
                <div className="mt-6 space-y-5">
                  {[['Role alignment', '94%'], ['Skill coverage', '88%'], ['Location fit', '100%']].map(([label, value]) =>
                    <div key={label}>
                      <div className="mb-2 flex justify-between text-xs font-bold">
                        <span className="text-slate-500">{label}</span>
                        <span>{value}</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100">
                        <div className="h-full rounded-full bg-teal-500" style={{ width: value }} />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-slate-200 bg-white py-16">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 px-5 sm:px-8 lg:flex-row lg:items-center lg:px-10">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.18em] text-teal-700">Ready when you are</p>
              <h2 className="mt-3 text-3xl font-black">Make your next application count.</h2>
            </div>
            <Link to="/register" className="inline-flex items-center gap-2 rounded-xl bg-burgundy-800 px-6 py-4 text-sm font-bold text-white hover:bg-burgundy-900">Create your account <ArrowRight size={18} /></Link>
          </div>
        </section>
      </main>

      <footer className="bg-slate-950 text-slate-300">
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:px-10">
          <div className="grid gap-10 border-b border-white/10 pb-10 md:grid-cols-[1fr_auto]">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-teal-600 text-xs font-black text-white">AP</span>
                <span className="text-xl font-bold text-white">ApplyPilot</span>
              </div>
              <p className="mt-4 max-w-sm text-sm leading-6 text-slate-400">AI-powered CV parsing and smarter job matching for focused, confident applications.</p>
            </div>
            <div className="space-y-3 text-sm">
              <p className="text-xs font-black uppercase tracking-[0.14em] text-slate-500">Contact</p>
              <a href="mailto:geraldcitadel@gmail.com" className="flex items-center gap-3 hover:text-white">
                <Mail size={16} className="text-teal-400" /> geraldcitadel@gmail.com
              </a>
              <a href="tel:+2347031009615" className="flex items-center gap-3 hover:text-white">
                <Phone size={16} className="text-teal-400" /> +234 703 100 9615
              </a>
            </div>
          </div>
          <div className="flex flex-col gap-3 pt-6 text-xs text-slate-500 sm:flex-row sm:justify-between">
            <p>© {new Date().getFullYear()} ApplyPilot. All rights reserved.</p>
            <p>Built for smarter career moves.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
