import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Inbox, Mail, Phone, RefreshCw, AlertTriangle, Check, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/admin/messages")({
  head: () => ({
    meta: [{ title: "Contact messages — QuickHire Admin" }, { name: "robots", content: "noindex" }],
  }),
  component: MessagesPage,
});

type Message = {
  id: string;
  created_at: string;
  name: string;
  email: string;
  phone: string | null;
  audience: string;
  message: string;
  source_page: string | null;
  email_status: string;
  email_error: string | null;
  read_at: string | null;
};

async function loadMessages(): Promise<{ ok: boolean; tableReady: boolean; messages: Message[]; error?: string }> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Not signed in.");
  const res = await fetch("/api/contact", { headers: { Authorization: `Bearer ${token}` } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body?.error || "Could not load messages.");
  return body;
}

function when(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function MessagesPage() {
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const q = useQuery({ queryKey: ["admin", "contact-messages"], queryFn: loadMessages, refetchOnWindowFocus: false });
  const rows = q.data?.messages ?? [];
  const shown = filter === "unread" ? rows.filter((m) => !m.read_at) : rows;
  const unread = rows.filter((m) => !m.read_at).length;

  async function deleteMessage(id: string) {
    setDeletingId(id);
    setDeleteError(null);
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("Not signed in.");
      const res = await fetch("/api/contact", {
        method: "DELETE",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ id }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body?.error || "That message could not be deleted.");
      setConfirmId(null);
      await q.refetch();
    } catch (err) {
      setDeleteError((err as Error).message);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-white flex items-center gap-2">
            <Inbox className="size-5 text-primary" /> Contact messages
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Every message sent through the contact form is stored here, whether or not the email went out.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setFilter(filter === "all" ? "unread" : "all")}
            className="rounded-lg border border-white/10 bg-surface-1 px-3 py-2 text-xs font-semibold text-zinc-200 hover:bg-surface-3"
          >
            {filter === "all" ? `Unread (${unread})` : "Show all"}
          </button>
          <button
            onClick={() => q.refetch()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-surface-1 px-3 py-2 text-xs font-semibold text-zinc-200 hover:bg-surface-3"
          >
            <RefreshCw className="size-3.5" /> Refresh
          </button>
        </div>
      </div>

      {q.isLoading && <p className="text-sm text-zinc-400">Loading…</p>}
      {q.isError && (
        <p className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {(q.error as Error).message}
        </p>
      )}

      {deleteError && (
        <p className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">{deleteError}</p>
      )}

      {q.data && !q.data.tableReady && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-200 flex gap-2">
          <AlertTriangle className="size-4 shrink-0 mt-0.5" />
          <span>
            The contact_messages table does not exist yet, so nothing can be stored. Paste the migration
            (supabase/migrations/20261214170000_contact_messages.sql) in the Supabase SQL editor and this list starts
            filling. {q.data.error ? `Database said: ${q.data.error}` : ""}
          </span>
        </div>
      )}

      {q.data?.tableReady && shown.length === 0 && (
        <p className="rounded-xl border border-white/10 bg-surface-1 px-4 py-6 text-sm text-zinc-400">
          {filter === "unread" ? "Nothing unread." : "No messages yet."}
        </p>
      )}

      <div className="space-y-3">
        {shown.map((m) => (
          <article key={m.id} className="rounded-2xl border border-white/10 bg-surface-1 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-white">{m.name}</span>
                <span className="rounded-full border border-white/15 bg-surface-2 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-zinc-300">
                  {m.audience.replace("candidate-", "")}
                </span>
                {!m.read_at && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary/20 px-2 py-0.5 text-[10px] font-bold text-primary">
                    <Check className="size-3" /> new
                  </span>
                )}
              </div>
              <span className="text-xs text-zinc-500">{when(m.created_at)}</span>
            </div>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-zinc-200">{m.message}</p>
            <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-zinc-400">
              <a href={`mailto:${m.email}`} className="inline-flex items-center gap-1.5 hover:text-primary">
                <Mail className="size-3.5" /> {m.email}
              </a>
              {m.phone && (
                <a href={`https://wa.me/${m.phone.replace(/[^0-9]/g, "").replace(/^0/, "20")}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:text-primary">
                  <Phone className="size-3.5" /> WhatsApp
                </a>
              )}
              {m.source_page && <span>from {m.source_page}</span>}
              <span className={m.email_status === "sent" ? "text-primary" : "text-amber-300"}>
                email: {m.email_status}
              </span>
              {confirmId === m.id ? (
                <span className="ml-auto inline-flex items-center gap-3">
                  <span className="text-zinc-500">Delete this message for good?</span>
                  <button
                    onClick={() => deleteMessage(m.id)}
                    disabled={deletingId === m.id}
                    className="rounded-md border border-red-500/40 bg-red-500/10 px-2.5 py-1 text-xs font-semibold text-red-300 hover:bg-red-500/20 disabled:opacity-60"
                  >
                    {deletingId === m.id ? "Deleting…" : "Delete"}
                  </button>
                  <button
                    onClick={() => setConfirmId(null)}
                    className="rounded-md border border-white/10 px-2.5 py-1 text-xs font-semibold text-zinc-300 hover:bg-surface-3"
                  >
                    Keep
                  </button>
                </span>
              ) : (
                <button
                  onClick={() => setConfirmId(m.id)}
                  className="ml-auto inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-red-300"
                >
                  <Trash2 className="size-3.5" /> Delete
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
