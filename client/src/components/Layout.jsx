import { BarChart3, Bell, BriefcaseBusiness, ClipboardCheck, House, LogOut, MessageSquare, MoonStar, Search, Sparkles, Sun, UserRound, UsersRound } from "lucide-react";
import { useEffect } from "react";
import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, NavLink, Outlet } from "react-router-dom";
import { sessionCleared, themeToggled } from "../redux/store";
import { getSocket } from "../services/socket";
import { api } from "../services/api";

const nav = [
  ["/feed", "Feed", House],
  ["/jobs", "Jobs", BriefcaseBusiness],
  ["/profile", "Profile", UserRound],
  ["/messages", "Messages", MessageSquare],
  ["/network", "Network", UsersRound],
  ["/ai", "AI Studio", Sparkles]
];
const workspaceNav = [
  ["/applications", "Applications", ClipboardCheck],
  ["/dashboard", "Analytics", BarChart3]
];

export function AppLayout() {
  const dispatch = useDispatch();
  const { dark } = useSelector((state) => state.ui);
  const user = useSelector((state) => state.auth.user);
  const [notificationCount, setNotificationCount] = useState(0);
  const [toast, setToast] = useState(null);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);
  useEffect(() => {
    const socket = getSocket();
    const receive = (notification) => {
      setNotificationCount((count) => count + 1);
      setToast(notification);
      window.setTimeout(() => setToast(null), 4000);
    };
    socket?.on("notification:new", receive);
    return () => socket?.off("notification:new", receive);
  }, [user]);
  async function logout() {
    await api.post("/auth/logout");
    dispatch(sessionCleared());
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-panel/90 backdrop-blur-xl dark:border-white/10 dark:bg-[#101318]/90">
        <div className="mx-auto flex max-w-[1480px] items-center gap-3 px-4 py-3">
          <Link className="mr-auto flex items-center gap-3 text-lg font-black" to="/">
            <span className="brand-mark">NH</span>
            <span>NetworkHire</span>
          </Link>
          <Link className="hidden h-11 min-w-80 items-center gap-2 rounded-md border border-slate-300 bg-white px-3 shadow-sm md:flex dark:border-white/10 dark:bg-white/[.08]" to="/search">
            <Search size={18} className="text-slate-500" /><span className="text-sm text-slate-500">Search talent, skills, companies, roles</span>
          </Link>
          <button className="btn-soft w-11 px-0" onClick={() => dispatch(themeToggled())} title="Toggle theme">
            {dark ? <Sun size={18} /> : <MoonStar size={18} />}
          </button>
          <Link className="btn-soft relative w-11 px-0" to="/notifications" title="Notifications" onClick={() => setNotificationCount(0)}><Bell size={18} />{notificationCount > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-coral px-1 text-[10px] text-white">{notificationCount}</span>}</Link>
          {user && <button className="btn-soft w-11 px-0" title="Logout" onClick={logout}><LogOut size={18} /></button>}
          <div className="hidden min-w-0 items-center gap-2 border-l border-slate-200 pl-3 sm:flex dark:border-white/10">
            <span className="grid h-10 w-10 place-items-center rounded-md bg-jade text-sm font-black text-white">{user?.name?.[0]}</span>
            <span className="max-w-32 truncate text-sm font-semibold">{user?.name}</span>
          </div>
        </div>
      </header>
      {toast && <div className="fixed right-4 top-20 z-30 w-80 rounded-lg border border-slate-200 bg-white p-4 shadow-glass dark:border-white/10 dark:bg-[#20262f]"><p className="eyebrow">{toast.type}</p><strong className="mt-2 block">{toast.title}</strong><p className="mt-1 text-sm text-slate-500">{toast.body}</p></div>}
      <div className="mx-auto grid max-w-[1480px] gap-4 px-4 py-4 lg:grid-cols-[248px_minmax(0,1fr)]">
        <nav className="surface flex h-fit gap-1 overflow-x-auto rounded-lg p-2 lg:sticky lg:top-24 lg:flex-col lg:p-3">
          <p className="hidden px-3 pb-2 pt-1 text-xs font-bold uppercase tracking-[.18em] text-slate-400 lg:block">Workspace</p>
          {nav.map(([to, label, Icon]) => (
            <NavLink key={to} to={to} className={({ isActive }) => `flex h-11 shrink-0 items-center gap-3 rounded-md px-3 text-sm font-semibold ${isActive ? "bg-ink text-white dark:bg-white dark:text-ink" : "text-slate-600 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/10"}`}>
              <Icon size={19} /><span className="hidden sm:inline">{label}</span>
            </NavLink>
          ))}
          <div className="hidden border-t border-slate-200 pt-2 dark:border-white/10 lg:mt-2 lg:block" />
          {workspaceNav.map(([to, label, Icon]) => (
            <NavLink key={to} to={to} className={({ isActive }) => `flex h-11 shrink-0 items-center gap-3 rounded-md px-3 text-sm font-semibold ${isActive ? "bg-signal text-white" : "text-slate-600 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/10"}`}>
              <Icon size={19} /><span className="hidden sm:inline">{label}</span>
            </NavLink>
          ))}
          {user?.role !== "developer" && <NavLink to="/recruiter" className={({ isActive }) => `flex h-11 items-center rounded-md px-3 text-sm font-semibold ${isActive ? "bg-signal text-white" : "text-slate-600 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/10"}`}>Recruiter</NavLink>}
          {user?.role === "admin" && <NavLink to="/admin" className={({ isActive }) => `flex h-11 items-center rounded-md px-3 text-sm font-semibold ${isActive ? "bg-signal text-white" : "text-slate-600 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/10"}`}>Admin</NavLink>}
        </nav>
        <main><Outlet /></main>
      </div>
    </div>
  );
}
