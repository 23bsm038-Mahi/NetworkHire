import { motion } from "framer-motion";
import { ArrowRight, Bot, BriefcaseBusiness, Code2, Handshake, MessageSquare, ShieldCheck, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../services/api";

const features = [
  ["Developer profiles", "Projects, experience, resumes, and skill signals in one hiring-ready profile.", Code2],
  ["Hiring pipeline", "Recruiters publish roles, review applicants, and move candidates through stages.", BriefcaseBusiness],
  ["Professional network", "Connections, followers, posts, saves, and focused collaboration.", Handshake],
  ["Career AI", "Resume review, ATS checks, cover letters, recommendations, and skill gap plans.", Bot]
];
const jobs = ["React Platform Engineer", "Product Security Intern", "Cloud Backend Developer", "AI Workflow Engineer"];

export function LandingPage() {
  const metrics = useQuery({ queryKey: ["public-metrics"], queryFn: async () => (await api.get("/metrics/public")).data });
  const liveSignals = [
    [metrics.data?.developers ?? "34k+", "Developer profiles"],
    [metrics.data?.jobs ?? "1.8k", "Active roles"],
    [metrics.data?.companies ?? "92", "Companies"]
  ];
  return (
    <div className="overflow-hidden">
      <section className="relative min-h-[92svh]">
        <img className="absolute inset-0 h-full w-full object-cover" alt="Developers collaborating in a hiring workspace" src="https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=2200&q=80" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(12,15,23,.96),rgba(23,27,36,.74),rgba(49,87,213,.24))]" />
        <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-4 py-6 text-white">
          <strong className="flex items-center gap-3 text-xl"><span className="grid h-11 w-11 place-items-center rounded-md bg-white text-sm font-black text-ink">NH</span>NetworkHire</strong>
          <div className="flex gap-2"><Link className="btn border border-white/25 bg-white/10 text-white backdrop-blur" to="/auth">Sign in</Link><Link className="btn bg-white text-ink" to="/auth?mode=register">Join</Link></div>
        </header>
        <div className="relative z-10 mx-auto grid min-h-[calc(92svh-92px)] max-w-7xl items-center px-4 pb-20 text-white">
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="max-w-3xl">
            <p className="eyebrow text-emerald-200">Networking and hiring platform</p>
            <h1 className="mt-4 text-5xl font-black leading-tight sm:text-7xl">NetworkHire</h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-100">A focused professional network for developer portfolios, hiring signals, recruiter pipelines, and the conversations that move roles forward.</p>
            <div className="mt-8 flex flex-wrap gap-3"><Link className="btn-primary" to="/auth?mode=register">Build profile <ArrowRight size={18} /></Link><Link className="btn bg-white/15 text-white backdrop-blur" to="/jobs">Browse roles</Link></div>
            <div className="mt-10 grid max-w-2xl gap-3 sm:grid-cols-3">{liveSignals.map(([value, label]) => <div className="border-l border-white/35 pl-4" key={label}><strong className="block text-2xl">{value}</strong><span className="text-sm text-slate-200">{label}</span></div>)}</div>
          </motion.div>
        </div>
      </section>
      <section className="px-4 py-20">
        <div className="mx-auto max-w-7xl">
          <p className="eyebrow">Capabilities</p>
          <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {features.map(([title, copy, Icon], index) => <article className="surface relative overflow-hidden rounded-lg p-5" key={title}><span className={`absolute inset-x-0 top-0 h-1 ${index % 2 ? "bg-jade" : "bg-signal"}`} /><div className="grid h-11 w-11 place-items-center rounded-md bg-slate-100 text-copper dark:bg-white/10"><Icon size={21} /></div><h2 className="mt-5 text-lg font-bold">{title}</h2><p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{copy}</p></article>)}
          </div>
        </div>
      </section>
      <section className="border-y border-slate-200 bg-white/75 px-4 py-16 dark:border-white/10 dark:bg-white/[.04]">
        <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[1fr_1.1fr]">
          <div><p className="eyebrow">Top companies</p><div className="mt-6 grid grid-cols-2 gap-3 text-xl font-black sm:grid-cols-4"><span>Orbit</span><span>Layer</span><span>Northstar</span><span>Vertex</span></div></div>
          <div className="grid gap-4 sm:grid-cols-[auto_1fr]"><div className="grid h-14 w-14 place-items-center rounded-md bg-signal text-white"><ShieldCheck /></div><div><p className="eyebrow">Developer testimonials</p><blockquote className="mt-3 text-2xl font-semibold leading-9">"The profile and application tracker turn project work into a recruiter conversation."</blockquote></div></div>
        </div>
      </section>
      <section className="px-4 py-20">
        <div className="mx-auto max-w-7xl">
          <div className="flex items-end justify-between gap-4"><div><p className="eyebrow">Trending jobs</p><h2 className="mt-3 text-3xl font-black">Roles worth opening</h2></div><TrendingUp className="hidden text-copper sm:block" size={42} /></div>
          <div className="mt-7 grid gap-3 md:grid-cols-2">{jobs.map((job, index) => <div className="surface flex items-center justify-between gap-3 rounded-lg p-5" key={job}><div><span className="block font-bold">{job}</span><span className="mt-1 inline-flex items-center gap-1 text-sm text-slate-500"><MessageSquare size={14} />Recruiter active</span></div><span className="pill">{["Remote", "Internship", "Full time", "Hybrid"][index]}</span></div>)}</div>
        </div>
      </section>
      <footer className="bg-ink px-4 py-10 text-slate-200"><div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-3"><strong>NetworkHire</strong><span>Profiles | Jobs | Feed | Messaging | Hiring analytics</span></div></footer>
    </div>
  );
}
