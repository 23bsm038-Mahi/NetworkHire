import { zodResolver } from "@hookform/resolvers/zod";
import { LogIn, Mail, ShieldCheck } from "lucide-react";
import { useForm } from "react-hook-form";
import { useDispatch } from "react-redux";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { z } from "zod";
import { useEffect, useRef } from "react";
import { sessionSet } from "../redux/store";
import { api } from "../services/api";

const schema = z.object({
  name: z.string().optional(),
  email: z.string().email(),
  password: z.string().min(8).optional(),
  role: z.enum(["developer", "recruiter"]).optional()
});

export function AuthPage() {
  const [params, setParams] = useSearchParams();
  const mode = params.get("mode") || "login";
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const googleTarget = useRef(null);
  const { register, handleSubmit, formState: { errors, isSubmitting }, setError } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { role: "developer" }
  });

  async function submit(values) {
    try {
      if (mode === "forgot") {
        await api.post("/auth/forgot-password", { email: values.email });
        setError("email", { message: "Reset email requested. Check your inbox." });
        return;
      }
      if (!values.password) {
        setError("password", { message: "Password is required" });
        return;
      }
      const endpoint = mode === "register" ? "/auth/register" : "/auth/login";
      const { data } = await api.post(endpoint, values);
      if (data.verificationRequired) {
        setError("email", { message: data.message });
        return;
      }
      dispatch(sessionSet(data));
      navigate("/feed");
    } catch (error) {
      setError("email", { message: error.response?.data?.message || "Sign in failed" });
    }
  }

  useEffect(() => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (!clientId || !googleTarget.current) return;
    const render = () => {
      window.google?.accounts.id.initialize({
        client_id: clientId,
        callback: async ({ credential }) => {
          const { data } = await api.post("/auth/google", { credential });
          dispatch(sessionSet(data));
          navigate("/feed");
        }
      });
      window.google?.accounts.id.renderButton(googleTarget.current, { theme: "outline", size: "large", width: 360 });
    };
    if (window.google?.accounts?.id) return render();
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = render;
    document.head.appendChild(script);
    return () => script.remove();
  }, [dispatch, navigate]);

  return (
    <div className="grid min-h-screen bg-panel lg:grid-cols-[1.08fr_.92fr] dark:bg-[#101318]">
      <section className="relative hidden overflow-hidden lg:block">
        <img className="h-full w-full object-cover" alt="Professional network meeting" src="https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=1600&q=80" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(23,27,36,.32),rgba(23,27,36,.92))]" />
        <div className="absolute bottom-14 left-14 max-w-xl text-white"><p className="eyebrow text-emerald-200">Recruiter-ready portfolio</p><h1 className="mt-4 text-5xl font-black">Turn strong work into clear hiring signals.</h1><div className="mt-8 flex gap-3"><span className="pill border-white/20 bg-white/10 text-white">Profiles</span><span className="pill border-white/20 bg-white/10 text-white">Applications</span><span className="pill border-white/20 bg-white/10 text-white">Pipelines</span></div></div>
      </section>
      <section className="grid place-items-center p-4 sm:p-8">
        <form className="surface w-full max-w-md rounded-lg p-6 shadow-glass sm:p-8" onSubmit={handleSubmit(submit)}>
          <Link to="/" className="flex items-center gap-3 text-xl font-black"><span className="brand-mark">NH</span>NetworkHire</Link>
          <p className="eyebrow mt-8">{mode === "register" ? "New workspace" : mode === "forgot" ? "Account recovery" : "Member access"}</p>
          <h2 className="mt-3 text-3xl font-black">{mode === "register" ? "Create account" : mode === "forgot" ? "Reset access" : "Welcome back"}</h2>
          {mode === "register" && <><input className="field mt-6" placeholder="Full name" {...register("name", { required: true })} /><select className="field mt-3" {...register("role")}><option value="developer">Developer</option><option value="recruiter">Recruiter</option></select></>}
          <label className="mt-4 block"><span className="sr-only">Email</span><input className="field" placeholder="Email" {...register("email")} /></label>
          {errors.email && <p className="mt-2 text-sm text-coral">{errors.email.message}</p>}
          {mode !== "forgot" && <><input className="field mt-3" type="password" placeholder="Password" {...register("password")} />{errors.password && <p className="mt-2 text-sm text-coral">{errors.password.message}</p>}</>}
          <button className="btn-primary mt-5 w-full" disabled={isSubmitting}>{mode === "forgot" ? <Mail size={18} /> : <LogIn size={18} />}{mode === "register" ? "Join platform" : mode === "forgot" ? "Email reset link" : "Sign in"}</button>
          {mode !== "forgot" && import.meta.env.VITE_GOOGLE_CLIENT_ID && <div className="mt-4" ref={googleTarget} />}
          <div className="mt-5 grid gap-2 text-sm font-semibold text-signal">
            {mode !== "register" && <button className="text-left" type="button" onClick={() => setParams({ mode: "register" })}>Create developer or recruiter account</button>}
            {mode !== "login" && <button className="text-left" type="button" onClick={() => setParams({ mode: "login" })}>Use password login</button>}
            {mode === "login" && <button className="text-left" type="button" onClick={() => setParams({ mode: "forgot" })}>Forgot password</button>}
          </div>
          <p className="mt-6 flex gap-2 text-xs leading-5 text-slate-500 dark:text-slate-300"><ShieldCheck size={28} /> Protected sessions, verified email flows, and role-based workspaces keep account access focused.</p>
        </form>
      </section>
    </div>
  );
}
