import { Filter, Search } from "lucide-react";
import { useState } from "react";
import { JobCard } from "../components/JobCard";
import { Skeleton } from "../components/Loaders";
import { useJobs } from "../hooks/usePortalData";

export function JobsPage() {
  const [filters, setFilters] = useState({ q: "", workplace: "", type: "", level: "", skills: "", location: "", minSalary: "", maxSalary: "" });
  const jobs = useJobs(filters);
  const change = (event) => setFilters((value) => ({ ...value, [event.target.name]: event.target.value }));
  return (
    <div className="space-y-4">
      <section className="surface rounded-lg p-4">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <label className="field flex items-center gap-2"><Search size={17} /><input className="w-full bg-transparent outline-none" name="q" placeholder="Search jobs or skills" onChange={change} /></label>
          <select className="field" name="workplace" onChange={change}><option value="">Any workplace</option><option value="remote">Remote</option><option value="hybrid">Hybrid</option><option value="onsite">Onsite</option></select>
          <select className="field" name="type" onChange={change}><option value="">Any type</option><option value="internship">Internship</option><option value="full-time">Full time</option><option value="part-time">Part time</option></select>
          <select className="field" name="level" onChange={change}><option value="">Any level</option><option value="entry">Entry</option><option value="mid">Mid</option><option value="senior">Senior</option></select>
          <input className="field" name="skills" placeholder="Skills" onChange={change} />
          <input className="field" name="location" placeholder="Location" onChange={change} />
          <input className="field" name="minSalary" type="number" placeholder="Minimum salary" onChange={change} />
          <input className="field" name="maxSalary" type="number" placeholder="Maximum salary" onChange={change} />
        </div>
      </section>
      <div className="flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-200"><span className="grid h-8 w-8 place-items-center rounded-md bg-copper/10 text-copper"><Filter size={16} /></span>Role filters</div>
      <section className="grid gap-4 xl:grid-cols-2">{jobs.isLoading ? <><Skeleton className="h-72" /><Skeleton className="h-72" /></> : jobs.data?.items?.map((job) => <JobCard job={job} key={job._id} />)}</section>
    </div>
  );
}
