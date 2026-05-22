import { motion } from "framer-motion";
import { Code2, Heart, Image, MessageCircle, Share2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { api } from "../services/api";
import { useApiMutation, useFeed } from "../hooks/usePortalData";
import { Skeleton } from "../components/Loaders";
import { timeAgo } from "../utils/format";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

export function FeedPage() {
  const feed = useFeed();
  const { register, handleSubmit, reset, watch, setValue } = useForm({ defaultValues: { kind: "text" } });
  const publish = useApiMutation(async (values) => {
    await api.post("/posts", values.kind === "code" ? { ...values, code: { language: "javascript", snippet: values.body } } : values);
    reset({ kind: "text" });
  }, ["feed"]);
  const act = useApiMutation(({ id, action }) => api.post(`/posts/${id}/${action}`), ["feed"]);

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
      <section className="space-y-4">
        <form className="surface rounded-lg p-4" onSubmit={handleSubmit((values) => publish.mutate(values))}>
          <textarea className="textarea" placeholder="Share a hiring update, project insight, or code snippet" {...register("body", { required: true })} />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {[["text", MessageCircle], ["image", Image], ["code", Code2]].map(([kind, Icon]) => <button className={`btn-soft ${watch("kind") === kind ? "border-signal text-signal" : ""}`} type="button" key={kind} onClick={() => setValue("kind", kind)}><Icon size={17} />{kind}</button>)}
            {watch("kind") === "image" && <input className="field max-w-xs" placeholder="Image URL" {...register("image")} />}
            <button className="btn-primary ml-auto" disabled={publish.isPending}>Post</button>
          </div>
        </form>
        {feed.isLoading && <><Skeleton /><Skeleton /></>}
        {feed.data?.items?.map((post) => (
          <motion.article layout className="surface rounded-lg p-5" key={post._id}>
            <div className="flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-md bg-jade font-black text-white">{post.author?.name?.[0]}</div><div><strong>{post.author?.name}</strong><p className="text-sm text-slate-500">{post.author?.role} | {timeAgo(post.createdAt)}</p></div></div>
            {post.kind === "code" ? <pre className="mt-4 overflow-x-auto rounded-md bg-[#121723] p-4 text-sm text-[#dbe3ff]"><code>{post.body}</code></pre> : <p className="mt-4 whitespace-pre-line leading-7">{post.body}</p>}
            {post.image && <img alt="" className="mt-4 max-h-96 w-full rounded-md object-cover" src={post.image} />}
            <PostActions post={post} act={act} />
          </motion.article>
        ))}
      </section>
      <SavedPosts />
    </div>
  );
}

function PostActions({ post, act }) {
  const [open, setOpen] = useState(false);
  const form = useForm();
  const comments = useQuery({
    queryKey: ["comments", post._id],
    queryFn: async () => (await api.get(`/posts/${post._id}/comments`)).data,
    enabled: open
  });
  const add = useApiMutation(async ({ body }) => {
    await api.post(`/posts/${post._id}/comments`, { body });
    form.reset();
    await comments.refetch();
  }, ["feed"]);
  return <>
    <div className="mt-4 flex flex-wrap gap-2 text-sm"><button className="btn-soft" onClick={() => act.mutate({ id: post._id, action: "like" })}><Heart size={16} />{post.likes?.length}</button><button className="btn-soft" onClick={() => setOpen((value) => !value)}><MessageCircle size={16} />{post.commentsCount}</button><button className="btn-soft" onClick={() => act.mutate({ id: post._id, action: "share" })}><Share2 size={16} />Share</button><button className="btn-soft" onClick={() => act.mutate({ id: post._id, action: "save" })}>Save</button></div>
    {open && <div className="mt-4 space-y-3 rounded-md bg-slate-50 p-3 dark:bg-white/[.05]">{comments.data?.map((item) => <article className="text-sm" key={item._id}><strong>{item.author?.name}</strong><p className="mt-1 text-slate-600 dark:text-slate-300">{item.body}</p></article>)}<form className="flex gap-2" onSubmit={form.handleSubmit((values) => add.mutate(values))}><input className="field" placeholder="Add a comment" {...form.register("body", { required: true })} /><button className="btn-primary">Post</button></form></div>}
  </>;
}

function SavedPosts() {
  const saved = useQuery({ queryKey: ["saved-posts"], queryFn: async () => (await api.get("/posts/saved/me")).data });
  return <aside className="surface h-fit rounded-lg p-5"><p className="eyebrow">Saved posts</p><div className="mt-4 space-y-3">{saved.data?.length ? saved.data.slice(0, 4).map((post) => <article className="rounded-md border border-slate-200 p-3 dark:border-white/10" key={post._id}><strong className="block text-sm">{post.author?.name}</strong><p className="mt-1 line-clamp-3 text-sm text-slate-500">{post.body}</p></article>) : <p className="text-sm text-slate-500">Saved feed items appear here.</p>}</div></aside>;
}
