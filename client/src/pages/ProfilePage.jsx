import { Github, Globe, UploadCloud } from "lucide-react";
import { useEffect } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { api } from "../services/api";
import { useApiMutation, useMyProfile } from "../hooks/usePortalData";
import { Skeleton } from "../components/Loaders";

export function ProfilePage() {
  const profile = useMyProfile();
  const { control, register, handleSubmit, reset, watch } = useForm();
  const experience = useFieldArray({ control, name: "experience" });
  const education = useFieldArray({ control, name: "education" });
  const certifications = useFieldArray({ control, name: "certifications" });
  const projects = useFieldArray({ control, name: "featuredProjects" });
  useEffect(() => {
    if (profile.data) reset({ ...profile.data, skills: profile.data.skills?.join(", ") });
  }, [profile.data, reset]);
  const save = useApiMutation(({ skills, ...values }) => api.patch("/profiles/me", {
    ...values,
    skills: skills.split(",").map((item) => item.trim()).filter(Boolean)
  }), ["profile"]);
  const upload = useApiMutation(async ({ field, file }) => {
    const body = new FormData();
    body.append("file", file);
    await api.post(`/profiles/assets/${field}`, body);
  }, ["profile"]);
  const resumeAnalysis = useApiMutation(async ({ file, text }) => {
    const body = new FormData();
    if (file) body.append("file", file);
    if (text) body.append("text", text);
    return (await api.post("/resumes/analyze", body)).data;
  }, ["profile", "dashboard"]);
  if (profile.isLoading) return <Skeleton className="h-[620px]" />;

  return (
    <div className="space-y-4">
      <section className="relative overflow-hidden rounded-lg bg-ink text-white shadow-glass">
        <img alt="" className="h-48 w-full object-cover opacity-80" src={profile.data?.coverPhoto || "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1600&q=80"} />
        <div className="p-5 sm:flex sm:items-end sm:justify-between">
          <div className="-mt-16 flex items-end gap-4"><div className="grid h-28 w-28 place-items-center overflow-hidden rounded-lg border-4 border-ink bg-[#e8ecfb] text-4xl font-black text-signal">{profile.data?.user?.avatar ? <img className="h-full w-full object-cover" src={profile.data.user.avatar} alt="" /> : profile.data?.user?.name?.[0]}</div><div><h1 className="text-3xl font-black">{profile.data?.user?.name}</h1><p className="text-slate-200">{profile.data?.headline}</p></div></div>
          <p className="mt-4 text-sm">{profile.data?.views || 0} profile views</p>
        </div>
      </section>
      <form className="surface grid gap-4 rounded-lg p-5 lg:grid-cols-2" onSubmit={handleSubmit((values) => save.mutate(values))}>
        <div><label className="text-sm font-bold">Headline</label><input className="field mt-2" {...register("headline")} /></div>
        <div><label className="text-sm font-bold">Location</label><input className="field mt-2" {...register("location")} /></div>
        <div className="lg:col-span-2"><label className="text-sm font-bold">Bio</label><textarea className="textarea mt-2" {...register("bio")} /></div>
        <div className="lg:col-span-2"><label className="text-sm font-bold">Skills</label><input className="field mt-2" placeholder="React, Node, MongoDB" {...register("skills")} /></div>
        <label><span className="mb-2 inline-flex items-center gap-2 text-sm font-bold"><Github size={16} />GitHub</span><input className="field" {...register("github")} /></label>
        <label><span className="mb-2 inline-flex items-center gap-2 text-sm font-bold"><Globe size={16} />Portfolio</span><input className="field" {...register("portfolio")} /></label>
        <ProfileEntries title="Experience" entries={experience} register={register} prefix="experience" />
        <ProfileEntries title="Education" entries={education} register={register} prefix="education" />
        <ProfileEntries title="Certifications" entries={certifications} register={register} prefix="certifications" />
        <ProjectEntries entries={projects} register={register} />
        <button className="btn-primary w-fit">Save profile</button>
      </form>
      <section className="surface flex flex-wrap gap-3 rounded-lg p-5">
        {[["avatar", "Profile photo"], ["coverPhoto", "Cover photo"], ["resume", "Resume PDF"]].map(([field, label]) => <label className="btn-soft cursor-pointer" key={field}><UploadCloud size={17} />{label}<input className="hidden" type="file" onChange={(event) => upload.mutate({ field, file: event.target.files[0] })} /></label>)}
      </section>
      <section className="surface rounded-lg p-5">
        <p className="eyebrow">Resume intelligence</p>
        <div className="mt-4 grid gap-3 lg:grid-cols-[1fr_auto]"><textarea className="textarea" placeholder="Paste resume text for ATS parsing and skill extraction" onBlur={(event) => event.target.value && resumeAnalysis.mutate({ text: event.target.value })} /><label className="btn-soft cursor-pointer"><UploadCloud size={17} />Analyze file<input className="hidden" type="file" onChange={(event) => resumeAnalysis.mutate({ file: event.target.files[0] })} /></label></div>
        {resumeAnalysis.data && <div className="mt-4 rounded-md bg-signal/10 p-4"><strong>ATS score {resumeAnalysis.data.score}</strong><p className="mt-1 text-sm">{resumeAnalysis.data.summary}</p><p className="mt-2 text-xs text-slate-500">Parser: {resumeAnalysis.data.source}. Missing: {resumeAnalysis.data.missing?.join(", ") || "No major structural checks missing"}</p><div className="mt-3 grid gap-2 md:grid-cols-2">{Object.entries(resumeAnalysis.data.sections || {}).filter(([, items]) => items.length).map(([section, items]) => <article className="rounded-md border border-white/60 bg-white/70 p-3 text-xs dark:border-white/10 dark:bg-white/[.06]" key={section}><strong className="block capitalize">{section}</strong><p className="mt-1 line-clamp-3 text-slate-500">{items.slice(0, 3).join(" | ")}</p></article>)}</div></div>}
      </section>
      <section className="surface rounded-lg p-5">
        <p className="eyebrow">Portfolio showcase</p>
        <div className="mt-4 grid gap-3 md:grid-cols-2">{watch("featuredProjects")?.map((project, index) => <article className="rounded-md border border-slate-200 p-4 dark:border-white/10" key={`${project.title}-${index}`}><h2 className="font-black">{project.title || "Untitled project"}</h2><p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{project.summary}</p><div className="mt-3 flex gap-2 text-sm font-semibold text-signal">{project.repoUrl && <a href={project.repoUrl}>Repository</a>}{project.liveUrl && <a href={project.liveUrl}>Live</a>}</div></article>)}</div>
      </section>
    </div>
  );
}

function ProfileEntries({ title, entries, register, prefix }) {
  return <section className="rounded-md border border-slate-200 p-4 dark:border-white/10 lg:col-span-2">
    <div className="flex items-center justify-between gap-2"><h2 className="font-black">{title}</h2><button className="btn-soft h-9" type="button" onClick={() => entries.append({ title: "", organization: "", description: "" })}>Add</button></div>
    <div className="mt-3 grid gap-3">{entries.fields.map((field, index) => <div className="grid gap-2 rounded-md bg-slate-50 p-3 dark:bg-white/[.05] md:grid-cols-2" key={field.id}><input className="field" placeholder="Title" {...register(`${prefix}.${index}.title`)} /><input className="field" placeholder="Organization" {...register(`${prefix}.${index}.organization`)} /><input className="field" type="date" {...register(`${prefix}.${index}.startDate`)} /><input className="field" type="date" {...register(`${prefix}.${index}.endDate`)} /><textarea className="textarea md:col-span-2" placeholder="Description" {...register(`${prefix}.${index}.description`)} /><button className="btn-soft w-fit" type="button" onClick={() => entries.remove(index)}>Remove</button></div>)}</div>
  </section>;
}

function ProjectEntries({ entries, register }) {
  return <section className="rounded-md border border-slate-200 p-4 dark:border-white/10 lg:col-span-2">
    <div className="flex items-center justify-between gap-2"><h2 className="font-black">Featured projects</h2><button className="btn-soft h-9" type="button" onClick={() => entries.append({ title: "", summary: "", repoUrl: "", liveUrl: "" })}>Add</button></div>
    <div className="mt-3 grid gap-3">{entries.fields.map((field, index) => <div className="grid gap-2 rounded-md bg-slate-50 p-3 dark:bg-white/[.05] md:grid-cols-2" key={field.id}><input className="field" placeholder="Project title" {...register(`featuredProjects.${index}.title`)} /><input className="field" placeholder="Skills separated by commas" {...register(`featuredProjects.${index}.skills`)} /><input className="field" placeholder="Repository URL" {...register(`featuredProjects.${index}.repoUrl`)} /><input className="field" placeholder="Live URL" {...register(`featuredProjects.${index}.liveUrl`)} /><textarea className="textarea md:col-span-2" placeholder="Project summary" {...register(`featuredProjects.${index}.summary`)} /><button className="btn-soft w-fit" type="button" onClick={() => entries.remove(index)}>Remove</button></div>)}</div>
  </section>;
}
