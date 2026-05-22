import { Search } from "lucide-react";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../services/api";

export function SearchPage() {
  const [q, setQ] = useState("");
  const results = useQuery({
    queryKey: ["search", q],
    queryFn: async () => (await api.get("/search", { params: { q } })).data,
    enabled: q.length > 1
  });
  return (
    <div className="space-y-4">
      <label className="glass flex h-14 items-center gap-3 rounded-lg px-4"><Search /><input className="w-full bg-transparent outline-none" value={q} onChange={(event) => setQ(event.target.value)} placeholder="Developers, skills, companies, jobs" /></label>
      <section className="grid gap-4 lg:grid-cols-3">{Object.entries(results.data || {}).map(([group, items]) => <div className="surface rounded-lg p-5" key={group}><h2 className="text-xl font-black capitalize">{group}</h2><div className="mt-4 space-y-3">{items.map((item) => <p className="rounded-md bg-white/60 p-3 text-sm dark:bg-white/10" key={item._id}>{item.title || item.name || item.headline}</p>)}</div></div>)}</section>
    </div>
  );
}
