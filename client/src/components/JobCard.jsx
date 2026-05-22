import { Bookmark, MapPin, Send } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { api } from "../services/api";
import { useApiMutation } from "../hooks/usePortalData";
import { money } from "../utils/format";

export function JobCard({ job }) {
  const [applying, setApplying] = useState(false);
  const { register, handleSubmit, reset } = useForm();
  const save = useApiMutation(() => api.post(`/jobs/${job._id}/save`), ["jobs"]);
  const apply = useApiMutation(async (values) => {
    await api.post(`/jobs/${job._id}/apply`, values);
    reset();
    setApplying(false);
  }, ["applications"]);
  return (
    <article className="surface group rounded-lg p-5 transition hover:-translate-y-0.5 hover:border-signal/30 hover:shadow-lift">
      <div className="flex gap-4">
        <div className="grid h-14 w-14 shrink-0 place-items-center rounded-md bg-signal/10 text-lg font-black text-signal dark:bg-signal/20 dark:text-blue-100">
          {job.company?.name?.[0] || "J"}
        </div>
        <div className="min-w-0 flex-1">
          <p className="eyebrow">{job.company?.name || "Company"} · {job.level}</p>
          <h2 className="mt-1 text-xl font-bold">{job.title}</h2>
          <p className="mt-2 flex flex-wrap gap-3 text-sm text-slate-600 dark:text-slate-300"><span className="inline-flex items-center gap-1"><MapPin size={15} />{job.workplace} {job.location}</span><span>{job.type}</span><span>{money(job.salary)}</span></p>
        </div>
      </div>
      <p className="mt-4 line-clamp-3 text-sm leading-6 text-slate-700 dark:text-slate-200">{job.description}</p>
      <div className="mt-4 flex flex-wrap gap-2">{job.skills?.map((skill) => <span className="pill border-jade/15 bg-jade/10 text-jade dark:text-emerald-200" key={skill}>{skill}</span>)}</div>
      <div className="mt-5 flex gap-2">
        <button className="btn-primary" onClick={() => setApplying((value) => !value)}><Send size={17} />Apply</button>
        <button className="btn-soft w-11 px-0" onClick={() => save.mutate()} title="Save job"><Bookmark size={17} /></button>
      </div>
      {applying && <form className="mt-4 grid gap-2 border-t border-slate-200 pt-4 dark:border-white/10" onSubmit={handleSubmit((values) => apply.mutate(values))}>
        <input className="field" placeholder="Resume URL, optional if your profile resume is uploaded" {...register("resume")} />
        <textarea className="textarea" placeholder="Write a tailored cover letter" {...register("coverLetter")} />
        <button className="btn-primary w-fit" disabled={apply.isPending}>Submit application</button>
      </form>}
    </article>
  );
}
