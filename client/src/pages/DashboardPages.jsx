import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BarChart3, Bot, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "../services/api";
import { useApiMutation } from "../hooks/usePortalData";

export function DeveloperDashboard() {
  const metrics = useQuery({ queryKey: ["dashboard", "developer"], queryFn: async () => (await api.get("/dashboards/developer")).data });
  const analytics = Object.entries(metrics.data?.applicationAnalytics || {}).map(([stage, count]) => ({ stage, count }));
  const scores = metrics.data?.resumeScores?.map((item, index) => ({ attempt: index + 1, score: item.score })) || [];
  return <div className="space-y-4"><DashboardFrame title="Developer dashboard" metrics={[["Applications", metrics.data?.applications], ["Profile views", metrics.data?.profileViews], ["Saved jobs", metrics.data?.savedJobs]]} chart={analytics} /><section className="grid gap-4 xl:grid-cols-2">{scores.length > 0 && <div className="surface h-80 rounded-lg p-5"><h2 className="mb-4 text-xl font-black">Resume score trends</h2><ResponsiveContainer><BarChart data={scores}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="attempt" /><YAxis /><Tooltip /><Bar dataKey="score" fill="#14685a" radius={4} /></BarChart></ResponsiveContainer></div>}<div className="surface rounded-lg p-5"><h2 className="text-xl font-black">Activity timeline</h2><div className="mt-4 space-y-3">{metrics.data?.activity?.map((item) => <article className="border-b border-slate-200 pb-2 text-sm dark:border-white/10" key={item._id}><strong>{item.action}</strong><time className="block text-slate-500">{new Date(item.createdAt).toLocaleString()}</time></article>)}</div></div></section></div>;
}

export function RecruiterDashboard() {
  const queryClient = useQueryClient();
  const metrics = useQuery({ queryKey: ["dashboard", "recruiter"], queryFn: async () => (await api.get("/dashboards/recruiter")).data });
  const jobs = useQuery({ queryKey: ["recruiter", "jobs"], queryFn: async () => (await api.get("/jobs/mine")).data });
  const companies = useQuery({ queryKey: ["recruiter", "companies"], queryFn: async () => (await api.get("/companies/me")).data });
  const [editing, setEditing] = useState(null);
  const { register, handleSubmit, reset } = useForm({ defaultValues: { type: "full-time", level: "entry", workplace: "remote" } });
  const create = useApiMutation(async ({ skills, salaryMin, salaryMax, ...values }) => {
    const payload = { ...values, skills: skills.split(",").map((skill) => skill.trim()).filter(Boolean), salary: { min: Number(salaryMin), max: Number(salaryMax), currency: "USD" } };
    if (editing) await api.patch(`/jobs/${editing._id}`, payload);
    else await api.post("/jobs", payload);
    reset();
    setEditing(null);
    queryClient.invalidateQueries({ queryKey: ["recruiter"] });
  }, ["jobs", "dashboard"]);
  function editJob(job) {
    setEditing(job);
    reset({ ...job, company: job.company?._id, skills: job.skills.join(", "), salaryMin: job.salary?.min, salaryMax: job.salary?.max });
  }
  async function deleteJob(jobId) {
    await api.delete(`/jobs/${jobId}`);
    queryClient.invalidateQueries({ queryKey: ["recruiter"] });
  }
  const funnel = Object.entries(metrics.data?.funnel || {}).map(([stage, count]) => ({ stage, count }));
  return (
    <div className="space-y-4">
      <DashboardFrame title="Recruiter dashboard" metrics={[["Jobs", metrics.data?.totalJobs], ["Applications", metrics.data?.applications], ["Pipeline stages", funnel.length]]} chart={funnel} />
      <form className="surface grid gap-3 rounded-lg p-5 md:grid-cols-2" onSubmit={handleSubmit((values) => create.mutate(values))}>
        <h2 className="flex items-center gap-2 text-xl font-black md:col-span-2"><Plus size={20} />{editing ? "Edit job" : "Post a job"}</h2>
        <input className="field" placeholder="Title" {...register("title", { required: true })} />
        <select className="field" {...register("company", { required: true })}><option value="">Select company</option>{companies.data?.map((company) => <option value={company._id} key={company._id}>{company.name}</option>)}</select>
        <textarea className="textarea md:col-span-2" placeholder="Role description" {...register("description", { required: true })} />
        <input className="field" placeholder="Skills, comma separated" {...register("skills")} />
        <input className="field" placeholder="Location" {...register("location")} />
        <select className="field" {...register("workplace")}><option value="remote">Remote</option><option value="hybrid">Hybrid</option><option value="onsite">Onsite</option></select>
        <select className="field" {...register("type")}><option value="full-time">Full time</option><option value="part-time">Part time</option><option value="internship">Internship</option></select>
        <input className="field" type="number" placeholder="Salary min" {...register("salaryMin")} />
        <input className="field" type="number" placeholder="Salary max" {...register("salaryMax")} />
        <button className="btn-primary w-fit">{editing ? "Save job" : "Publish"}</button>
      </form>
      <section className="surface rounded-lg p-5"><h2 className="text-xl font-black">Open roles</h2><div className="mt-4 grid gap-3 lg:grid-cols-2">{jobs.data?.map((job) => <article className="rounded-md border border-slate-200 p-4 dark:border-white/10" key={job._id}><p className="eyebrow">{job.company?.name}</p><h3 className="mt-2 text-lg font-black">{job.title}</h3><div className="mt-4 flex gap-2"><button className="btn-soft h-9" onClick={() => editJob(job)}><Pencil size={16} />Edit</button><button className="btn-soft h-9 text-coral" onClick={() => deleteJob(job._id)}><Trash2 size={16} />Delete</button></div><RecruiterPipeline jobId={job._id} /></article>)}</div></section>
    </div>
  );
}

const pipelineStages = ["applied", "screening", "interview", "offer", "hired", "rejected"];

function RecruiterPipeline({ jobId }) {
  const queryClient = useQueryClient();
  const applicants = useQuery({ queryKey: ["applicants", jobId], queryFn: async () => (await api.get(`/jobs/${jobId}/applicants`)).data });
  async function move(applicationId, status) {
    await api.patch(`/jobs/applications/${applicationId}/status`, { status });
    queryClient.invalidateQueries({ queryKey: ["applicants", jobId] });
  }
  async function shortlist(applicationId, shortlisted) {
    await api.patch(`/jobs/applications/${applicationId}/shortlist`, { shortlisted });
    queryClient.invalidateQueries({ queryKey: ["applicants", jobId] });
  }
  return <div className="mt-4 overflow-x-auto"><div className="grid min-w-[920px] grid-cols-6 gap-2">{pipelineStages.map((stage) => <section className="rounded-md bg-slate-50 p-2 dark:bg-white/[.05]" key={stage} onDragOver={(event) => event.preventDefault()} onDrop={(event) => move(event.dataTransfer.getData("applicationId"), stage)}><h4 className="text-xs font-black uppercase text-slate-500">{stage}</h4><div className="mt-2 space-y-2">{applicants.data?.filter((item) => item.status === stage).map((item) => <article draggable onDragStart={(event) => event.dataTransfer.setData("applicationId", item._id)} className="rounded-md border border-slate-200 bg-white p-2 text-xs dark:border-white/10 dark:bg-[#20262f]" key={item._id}><strong className="block">{item.applicant?.name}</strong><span className="text-slate-500">{item.applicant?.email}</span><button className={`mt-2 inline-flex items-center gap-1 font-bold ${item.shortlistedAt ? "text-copper" : "text-slate-500"}`} onClick={() => shortlist(item._id, !item.shortlistedAt)}><Star size={13} />{item.shortlistedAt ? "Shortlisted" : "Shortlist"}</button></article>)}</div></section>)}</div></div>;
}

export function AdminDashboard() {
  const queryClient = useQueryClient();
  const dashboard = useQuery({ queryKey: ["dashboard", "admin"], queryFn: async () => (await api.get("/dashboards/admin")).data });
  const users = useQuery({ queryKey: ["admin", "users"], queryFn: async () => (await api.get("/admin/users")).data });
  const reports = useQuery({ queryKey: ["admin", "reports"], queryFn: async () => (await api.get("/admin/reports")).data });
  const audit = useQuery({ queryKey: ["admin", "audit"], queryFn: async () => (await api.get("/admin/audit")).data });
  const observability = useQuery({ queryKey: ["admin", "observability"], queryFn: async () => (await api.get("/admin/observability")).data, refetchInterval: 30000 });
  const moderate = useApiMutation(async ({ userId, moderationStatus }) => (await api.patch(`/admin/users/${userId}`, { moderationStatus })).data, ["admin", "users"]);
  const resolveReport = useApiMutation(async ({ reportId, status }) => (await api.patch(`/admin/reports/${reportId}`, { status })).data, ["admin", "reports"]);
  async function updateReport(reportId, status) {
    await resolveReport.mutateAsync({ reportId, status });
    queryClient.invalidateQueries({ queryKey: ["dashboard", "admin"] });
  }
  return <div className="space-y-4"><DashboardFrame title="Admin dashboard" metrics={[["Users", dashboard.data?.users], ["Jobs", dashboard.data?.jobs], ["Posts", dashboard.data?.posts], ["Upload failures", dashboard.data?.uploadFailures]]} /><section className="grid gap-4 xl:grid-cols-2"><AdminTable title="User moderation">{users.data?.map((user) => <article className="border-b border-slate-200 py-3 text-sm dark:border-white/10" key={user._id}><div className="flex items-center justify-between gap-3"><span><strong className="block">{user.name}</strong>{user.email} | {user.role}</span><span className="pill">{user.moderationStatus || (user.isActive ? "active" : "disabled")}</span></div><div className="mt-2 flex flex-wrap gap-2"><button className="btn-soft h-8 px-2 text-xs" onClick={() => moderate.mutate({ userId: user._id, moderationStatus: "active" })}>Restore</button><button className="btn-soft h-8 px-2 text-xs" onClick={() => moderate.mutate({ userId: user._id, moderationStatus: "suspended" })}>Suspend</button><button className="btn-soft h-8 px-2 text-xs text-coral" onClick={() => moderate.mutate({ userId: user._id, moderationStatus: "banned" })}>Ban</button></div></article>)}</AdminTable><AdminTable title="Report queue">{reports.data?.map((report) => <article className="border-b border-slate-200 py-3 text-sm dark:border-white/10" key={report._id}><strong>{report.category}</strong><p className="mt-1 text-slate-500">{report.message}</p><div className="mt-2 flex items-center gap-2"><span className="pill">{report.status}</span><button className="btn-soft h-8 px-2 text-xs" onClick={() => updateReport(report._id, "reviewing")}>Review</button><button className="btn-soft h-8 px-2 text-xs" onClick={() => updateReport(report._id, "resolved")}>Resolve</button></div></article>)}</AdminTable></section><section className="grid gap-4 xl:grid-cols-2"><AdminTable title="Observability"><div className="grid grid-cols-2 gap-3 text-sm"><Metric label="Traffic" value={observability.data?.traffic} /><Metric label="API errors" value={observability.data?.serverErrors} /><Metric label="Average latency" value={`${observability.data?.averageLatencyMs ?? "..."} ms`} /><Metric label="Uptime" value={`${observability.data?.uptimeSeconds ?? "..."} s`} /></div><div className="mt-4 space-y-2">{observability.data?.slowest?.map((item) => <article className="flex justify-between gap-3 border-b border-slate-200 pb-2 text-xs dark:border-white/10" key={`${item.at}-${item.path}`}><span>{item.method} {item.path}</span><strong>{item.durationMs} ms</strong></article>)}</div></AdminTable><AdminTable title="Audit history">{audit.data?.map((item) => <article className="grid gap-1 border-b border-slate-200 py-3 text-sm dark:border-white/10 md:grid-cols-[180px_1fr_auto]" key={item._id}><strong>{item.action}</strong><span>{item.actor?.email || "system"}</span><time className="text-slate-500">{new Date(item.createdAt).toLocaleString()}</time></article>)}</AdminTable></section></div>;
}

export function AiStudioPage() {
  const { register, handleSubmit } = useForm({ defaultValues: { task: "resume-review" } });
  const ai = useApiMutation(async ({ task, context }) => (await api.post(`/ai/${task}`, { context })).data);
  const matches = useQuery({ queryKey: ["ai", "matches"], queryFn: async () => (await api.get("/ai/job-match/me")).data });
  return (
    <section className="surface rounded-lg p-5">
      <h1 className="flex items-center gap-2 text-2xl font-black"><Bot />Career AI studio</h1>
      <form className="mt-5 grid gap-3" onSubmit={handleSubmit((values) => ai.mutate(values))}>
        <select className="field" {...register("task")}><option value="resume-review">Resume review</option><option value="ats-check">ATS checker</option><option value="job-recommendation">Job recommendation</option><option value="cover-letter">Cover letter</option><option value="skill-gap">Skill gap analyzer</option><option value="career-suggestion">Career suggestion</option></select>
        <textarea className="textarea min-h-52" placeholder="Paste resume, profile, and target job context" {...register("context", { required: true })} />
        <button className="btn-primary w-fit">Generate</button>
      </form>
      {ai.data?.result && <pre className="mt-5 whitespace-pre-wrap rounded-md bg-slate-950 p-4 text-sm leading-6 text-slate-100">{ai.data.result}</pre>}
      <div className="mt-6"><p className="eyebrow">Job match engine</p><div className="mt-3 grid gap-2 md:grid-cols-2">{matches.data?.slice(0, 6).map((match) => <article className="rounded-md border border-slate-200 p-3 dark:border-white/10" key={match.job._id}><strong>{match.job.title}</strong><p className="mt-1 text-sm text-slate-500">{match.score}% match | {match.matchedSkills.join(", ")}</p></article>)}</div></div>
    </section>
  );
}

function DashboardFrame({ title, metrics, chart }) {
  return (
    <section className="space-y-4">
      <div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-md bg-signal text-white"><BarChart3 size={20} /></span><h1 className="text-3xl font-black">{title}</h1></div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{metrics.map(([label, value], index) => <div className="surface relative overflow-hidden rounded-lg p-5" key={label}><span className={`absolute inset-x-0 top-0 h-1 ${index % 2 ? "bg-jade" : "bg-copper"}`} /><p className="text-sm font-semibold text-slate-500">{label}</p><strong className="mt-3 block text-4xl">{value ?? "..."}</strong></div>)}</div>
      {chart?.length > 0 && <div className="surface h-80 rounded-lg p-5"><ResponsiveContainer><BarChart data={chart}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="stage" /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="count" fill="#3157d5" radius={4} /></BarChart></ResponsiveContainer></div>}
    </section>
  );
}

function AdminTable({ title, children }) {
  return <section className="surface rounded-lg p-5"><h2 className="text-xl font-black">{title}</h2><div className="mt-4 max-h-[420px] overflow-auto">{children}</div></section>;
}

function Metric({ label, value }) {
  return <article className="rounded-md bg-slate-50 p-3 dark:bg-white/[.06]"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><strong className="mt-1 block text-xl">{value ?? "..."}</strong></article>;
}
