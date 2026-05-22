import { useQuery } from "@tanstack/react-query";
import { Bell, Send, UsersRound } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { api } from "../services/api";
import { getSocket } from "../services/socket";
import { useNotifications } from "../hooks/usePortalData";

export function MessagesPage() {
  const [peer, setPeer] = useState(null);
  const [q, setQ] = useState("");
  const [typing, setTyping] = useState(null);
  const [presence, setPresence] = useState({});
  const [messages, setMessages] = useState([]);
  const { register, handleSubmit, reset } = useForm();
  const conversations = useQuery({ queryKey: ["conversations"], queryFn: async () => (await api.get("/messages")).data });
  const users = useQuery({ queryKey: ["message-users", q], queryFn: async () => (await api.get("/users/discover", { params: { q } })).data, enabled: q.length > 0 });
  useEffect(() => {
    const socket = getSocket();
    const add = (message) => {
      setMessages((items) => [...items, message]);
      socket?.emit("message:seen", { messageId: message._id });
    };
    const seen = (message) => setMessages((items) => items.map((item) => item._id === message._id ? message : item));
    const typed = ({ userId, typing: active }) => setTyping(active ? userId : null);
    const updatePresence = ({ userId, online }) => setPresence((value) => ({ ...value, [userId]: online }));
    socket?.on("message:new", add);
    socket?.on("message:seen", seen);
    socket?.on("message:typing", typed);
    socket?.on("presence:update", updatePresence);
    return () => {
      socket?.off("message:new", add);
      socket?.off("message:seen", seen);
      socket?.off("message:typing", typed);
      socket?.off("presence:update", updatePresence);
    };
  }, []);
  useEffect(() => {
    if (!peer && conversations.data?.[0]?.peer) openThread(conversations.data[0].peer);
  }, [conversations.data, peer]);
  async function openThread(selected) {
    setPeer(selected);
    setMessages((await api.get(`/messages/${selected._id}`)).data);
  }
  function send({ body }) {
    getSocket()?.emit("message:send", { recipient: peer?._id, body }, ({ ok, message }) => {
      if (ok) setMessages((items) => [...items, message]);
    });
    reset();
  }
  return (
    <section className="surface grid min-h-[70svh] overflow-hidden rounded-lg lg:grid-cols-[300px_minmax(0,1fr)]">
      <aside className="border-b border-slate-200 p-4 dark:border-white/10 lg:border-b-0 lg:border-r">
        <h1 className="text-2xl font-black">Messages</h1>
        <input className="field mt-4" value={q} onChange={(event) => setQ(event.target.value)} placeholder="Find people" />
        <div className="mt-3 space-y-2">{(users.data || conversations.data || []).map((item) => {
          const candidate = item.peer || item;
          return <button className="flex w-full items-center justify-between rounded-md border border-slate-200 p-2 text-left dark:border-white/10" key={candidate._id} onClick={() => openThread(candidate)}><span><strong className="block text-sm">{candidate.name}</strong><span className="text-xs text-slate-500">{candidate.role}</span></span><span className={`h-2.5 w-2.5 rounded-full ${presence[candidate._id] ? "bg-emerald-500" : "bg-slate-300"}`} /></button>;
        })}</div>
      </aside>
      <div className="grid grid-rows-[1fr_auto]">
        <div className="space-y-3 overflow-y-auto p-4"><div className="border-b border-slate-200 pb-3 dark:border-white/10"><strong>{peer?.name || "Select a conversation"}</strong>{typing === peer?._id && <p className="text-xs text-signal">Typing...</p>}</div>{messages.map((message) => <div className="max-w-xl rounded-md border border-signal/10 bg-signal/10 p-3 text-sm text-slate-800 dark:border-white/10 dark:bg-white/[.08] dark:text-slate-50" key={message._id}>{message.body}{message.seenAt && <span className="ml-2 text-[11px] text-slate-500">Seen</span>}</div>)}</div>
        <form className="flex gap-2 border-t border-slate-200 p-4 dark:border-white/10" onSubmit={handleSubmit(send)}>
          <input className="field" placeholder="Write a professional message" {...register("body", { required: true, onChange: () => getSocket()?.emit("message:typing", { recipient: peer?._id, typing: true }) })} />
          <button className="btn-primary w-11 px-0" title="Send" disabled={!peer}><Send size={18} /></button>
        </form>
      </div>
    </section>
  );
}

export function NotificationsPage() {
  const feed = useNotifications();
  return (
    <section className="surface rounded-lg p-5">
      <h1 className="flex items-center gap-2 text-2xl font-black"><Bell />Notifications</h1>
      <div className="mt-5 divide-y divide-slate-200 dark:divide-white/10">{feed.data?.map((item) => <article className="py-4" key={item._id}><strong>{item.title}</strong><p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{item.body}</p></article>)}</div>
    </section>
  );
}

export function ApplicationsPage() {
  const applications = useQuery({ queryKey: ["applications"], queryFn: async () => (await api.get("/jobs/applications/me")).data });
  return (
    <section className="surface rounded-lg p-5">
      <h1 className="text-2xl font-black">Application tracker</h1>
      <div className="mt-5 grid gap-3">{applications.data?.map((item) => <article className="rounded-md border border-slate-200 p-4 dark:border-white/10" key={item._id}><p className="eyebrow">{item.status}</p><h2 className="mt-2 text-lg font-bold">{item.job?.title}</h2><p className="text-sm text-slate-500">{item.job?.company?.name}</p></article>)}</div>
    </section>
  );
}

export function NetworkPage() {
  const network = useQuery({ queryKey: ["network"], queryFn: async () => (await api.get("/network")).data });
  const suggestions = useQuery({ queryKey: ["network", "suggestions"], queryFn: async () => (await api.get("/network/suggestions")).data });
  const following = useQuery({ queryKey: ["network", "followers"], queryFn: async () => (await api.get("/network/followers")).data });
  async function connect(userId) { await api.post(`/network/${userId}/connect`); }
  async function follow(userId) { await api.post(`/network/${userId}/follow`); }
  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
      <section className="surface rounded-lg p-5">
        <h1 className="flex items-center gap-2 text-2xl font-black"><UsersRound />Network</h1>
        <p className="mt-2 text-sm text-slate-500">{following.data?.followers?.length || 0} followers | {following.data?.following?.length || 0} following</p>
        <div className="mt-5 grid gap-3 md:grid-cols-2">{network.data?.connections?.map((item) => <article className="rounded-md border border-slate-200 p-4 dark:border-white/10" key={item._id}><strong>{item.requester?.name} to {item.recipient?.name}</strong><p className="mt-1 text-sm capitalize text-slate-500">{item.status}</p></article>)}</div>
      </section>
      <aside className="surface rounded-lg p-5"><p className="eyebrow">Suggested connections</p><div className="mt-4 space-y-3">{suggestions.data?.map(({ profile, sharedSkills }) => <article className="rounded-md border border-slate-200 p-3 dark:border-white/10" key={profile._id}><strong>{profile.user?.name}</strong><p className="mt-1 text-xs text-slate-500">{sharedSkills.join(", ") || profile.headline}</p><div className="mt-3 flex gap-2"><button className="btn-primary h-9" onClick={() => connect(profile.user._id)}>Connect</button><button className="btn-soft h-9" onClick={() => follow(profile.user._id)}>Follow</button></div></article>)}</div></aside>
    </div>
  );
  return (
    <section className="surface rounded-lg p-5">
      <h1 className="flex items-center gap-2 text-2xl font-black"><UsersRound />Network</h1>
      <div className="mt-5 grid gap-3 md:grid-cols-2">{network.data?.connections?.map((item) => <article className="rounded-md border border-slate-200 p-4 dark:border-white/10" key={item._id}><strong>{item.requester?.name} → {item.recipient?.name}</strong><p className="mt-1 text-sm capitalize text-slate-500">{item.status}</p></article>)}</div>
    </section>
  );
}

export function ResetPage({ verify = false }) {
  const [message, setMessage] = useState("");
  const { register, handleSubmit } = useForm();
  const token = new URLSearchParams(location.search).get("token");
  async function submit(values) {
    const endpoint = verify ? "/auth/verify-email" : "/auth/reset-password";
    const { data } = await api.post(endpoint, { ...values, token });
    setMessage(data.message);
  }
  return (
    <div className="grid min-h-screen place-items-center p-4">
      <form className="glass w-full max-w-md rounded-lg p-6" onSubmit={handleSubmit(submit)}>
        <h1 className="text-2xl font-black">{verify ? "Verify email" : "Set new password"}</h1>
        {!verify && <input className="field mt-5" type="password" placeholder="New password" {...register("password", { required: true })} />}
        <button className="btn-primary mt-4">{verify ? "Verify" : "Update password"}</button>
        {message && <p className="mt-4 text-sm text-signal">{message}</p>}
      </form>
    </div>
  );
}
