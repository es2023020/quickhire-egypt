import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useMemo, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Building2, Users, CheckCircle2, Clock, Download, MapPin, Search,
  Sparkles, RefreshCw, Calendar, ShieldCheck, ArrowUpRight, DollarSign,
  Receipt, Check, X, Briefcase, Phone, Mail, Lock, LogOut, Plus,
  AlertCircle, Loader2, Award, Settings, Copy, ExternalLink, ClipboardList,
} from "lucide-react";
import { toast } from "sonner";
import { QuickHireLogo } from "@/components/logo";
import { VoiceAudioPlayer } from "@/components/voice-audio-player";
import { CvPreviewDialog } from "@/components/cv-preview-dialog";
import { ScorePill } from "@/components/score-pill";
import { openDocumentSafely, downloadDocumentSafely } from "@/lib/document-utils";
import { OUTCOME_CODES, getOutcomeDefinition } from "@/lib/outcome-codes";
import { FIXED_FEE_SCHEDULE, calculateFixedPlacementFee } from "@/lib/pricing";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { roleLanguageName } from "@/lib/score-labels";
import { AI_SCREENING_ENABLED } from "@/lib/ai-screening";
import { SITE_ORIGIN, siteUrl } from "@/lib/site";

export const Route = createFileRoute("/employer")({
  head: () => ({
    meta: [
      { title: "Hire Sales & Call Center Staff in Egypt | QuickHire" },
      {
        name: "description",
        content:
          "Post a role free, hear every candidate's voice note, and pay a fixed fee only when you hire. Scoped pipeline and simple billing.",
      },
      { property: "og:title", content: "QuickHire for Employers — Fixed-Fee Hiring" },
      {
        property: "og:description",
        content:
          "Listen to candidate voice notes in 10 seconds, manage interview waves, and pay a published fixed fee only when you hire.",
      },
    ],
    links: [{ rel: "canonical", href: siteUrl("/employer") }],
  }),
  component: EmployerPortalPage,
});

function employerEffectiveStatus(candidate: any): string {
  const status = candidate?.status || "new";
  if (status === "hired") return "hired";
  if (status === "rejected" || status === "rejected_client") return status;
  if (candidate?.interview_attendance === "attended" || status === "attended") return "attended";
  if (candidate?.wave_tag) return "interview_scheduled";
  return status;
}

function employerStatusChip(status?: string | null): { label: string; cls: string } {
  switch (status) {
    case "shortlisted":
      return { label: "Shortlisted", cls: "border-amber-500/30 bg-amber-500/10 text-amber-300" };
    case "interview_scheduled":
      return { label: "Interview booked", cls: "border-sky-500/30 bg-sky-500/10 text-sky-300" };
    case "attended":
      return { label: "Attended", cls: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" };
    case "hired":
      return { label: "Hired", cls: "border-primary/40 bg-primary/10 text-primary" };
    case "rejected":
    case "rejected_client":
      return { label: "Rejected", cls: "border-rose-500/30 bg-rose-500/10 text-rose-300" };
    default:
      return { label: "New", cls: "border-white/15 bg-surface-2 text-zinc-300" };
  }
}

function EmployerPortalPage() {
  const qc = useQueryClient();
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);

  // Auth form state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Workspace state
  const [selectedCompany, setSelectedCompany] = useState<string>("all");
  const [activeMainTab, setActiveMainTab] = useState<"pipeline" | "post_job" | "waves" | "billing" | "settings">("pipeline");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Company profile state (Settings tab)
  const [profileCompany, setProfileCompany] = useState("");
  const [profileEmail, setProfileEmail] = useState("");
  const [profilePhone, setProfilePhone] = useState("");
  const [profileLoaded, setProfileLoaded] = useState(false);

  // Change password state (Settings tab)
  const [pwNew, setPwNew] = useState("");
  const [pwConfirm, setPwConfirm] = useState("");
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMessage, setPwMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  // Post Job form state
  const [jobTitle, setJobTitle] = useState("");
  const [jobCategory, setJobCategory] = useState("Customer Support");
  const [jobLanguage, setJobLanguage] = useState("English");
  const [jobSalary, setJobSalary] = useState("");
  const [jobLocation, setJobLocation] = useState("Cairo – Smart Village / Maadi");
  const [jobShift, setJobShift] = useState("Rotational Shifts");
  const [jobSummary, setJobSummary] = useState("");
  const [jobRequirements, setJobRequirements] = useState("B2+ spoken fluency\nClear communication skills\nFlexible with rotational shifts");
  const [jobBenefits, setJobBenefits] = useState("Social & medical insurance\nTransportation provided\nPaid training");
  const [jobVoicePrompt, setJobVoicePrompt] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSessionToken(session?.access_token ?? null);
      setUserEmail(session?.user?.email ?? null);
      setAuthReady(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSessionToken(session?.access_token ?? null);
      setUserEmail(session?.user?.email ?? null);
      setAuthReady(true);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const workspaceQuery = useQuery({
    queryKey: ["employer", "workspace", selectedCompany, sessionToken],
    enabled: Boolean(sessionToken),
    queryFn: async () => {
      // no-store: a cached workspace made every action look like it had not
      // happened until the page was reloaded by hand.
      const res = await fetch(`/api/employer?company=${encodeURIComponent(selectedCompany)}`, {
        headers: { Authorization: `Bearer ${sessionToken}` },
        cache: "no-store",
      });
      if (res.status === 401) {
        throw new Error("Please sign in with an authorized employer account.");
      }
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to load employer workspace");
      }
      return res.json();
    },
  });

  async function handleEmployerAuth(e: React.FormEvent) {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError(null);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: loginEmail.trim().toLowerCase(),
        password: loginPassword,
      });
      if (error || !data.session) throw new Error(error?.message || "Invalid credentials");

      setSessionToken(data.session.access_token);
      setUserEmail(data.session.user.email ?? null);
      toast.success("Signed in to Employer Workspace");
    } catch (err: any) {
      const raw = typeof err?.message === "string" ? err.message.trim() : "";
      const message = /invalid login credentials|invalid credentials|email not confirmed/i.test(raw)
        ? "That email and password do not match an employer account. Check both, then try again."
        : raw || "Sign-in failed. Check the email and password, then try again.";
      // A toast can be missed; the form itself has to say what happened.
      setAuthError(message);
      toast.error(message);
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    setSessionToken(null);
    setUserEmail(null);
    qc.clear();
  }

  async function handleChangePassword() {
    setPwMessage(null);
    if (pwNew.length < 10) {
      const text = "Use at least 10 characters.";
      setPwMessage({ kind: "error", text });
      toast.error(text);
      return;
    }
    if (pwNew !== pwConfirm) {
      const text = "The two passwords do not match.";
      setPwMessage({ kind: "error", text });
      toast.error(text);
      return;
    }
    setPwSaving(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: pwNew });
      if (error) {
        const text = error.message || "Could not change the password. Try signing in again first.";
        setPwMessage({ kind: "error", text });
        toast.error(text);
        return;
      }
      setPwNew("");
      setPwConfirm("");
      const text = "Password changed. Use the new one next time you sign in.";
      setPwMessage({ kind: "ok", text });
      toast.success(text);
    } catch (err) {
      const text = err instanceof Error ? err.message : "Could not change the password.";
      setPwMessage({ kind: "error", text });
      toast.error(text);
    } finally {
      setPwSaving(false);
    }
  }

  const updateDecisionMutation = useMutation({
    mutationFn: async (params: {
      id: string;
      outcome_code?: string | null;
      status?: string;
      attendance?: string;
      outcome_notes?: string | null;
      name?: string;
    }) => {
      const { name: _name, ...payload } = params;
      const res = await fetch("/api/employer", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Failed to update candidate decision");
      return json;
    },
    onSuccess: (_json, params) => {
      qc.invalidateQueries({ queryKey: ["employer", "workspace"] });
      if (params.outcome_code) {
        setUndoable((prev) => ({ ...prev, [params.id]: Date.now() }));
        if (params.outcome_code === "rejected_client" || params.outcome_code === "passed_offer") {
          setPendingEmail({
            id: params.id,
            kind: params.outcome_code === "rejected_client" ? "rejection" : "offer",
            name: params.name || "this candidate",
          });
          setEmailPreview(null);
        }
        toast.success("Decision saved.", {
          action: { label: "Undo", onClick: () => undoDecisionMutation.mutate(params.id) },
        });
      } else {
        toast.success("Candidate status updated!");
      }
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Update failed"),
  });

  const UNDO_WINDOW_MS = 15 * 60 * 1000;
  const canUndoDecision = (candidate: { outcome_code?: string | null; updated_at?: string | null }) => {
    if (!candidate.outcome_code || !candidate.updated_at) return false;
    const decidedAt = new Date(candidate.updated_at).getTime();
    return Number.isFinite(decidedAt) && Date.now() - decidedAt < UNDO_WINDOW_MS;
  };

  const [hireTarget, setHireTarget] = useState<{
    id: string;
    full_name: string;
    offer?: { title?: string; company?: string } | null;
    placement_fee_egp?: number | null;
  } | null>(null);
  const [undoable, setUndoable] = useState<Record<string, number>>({});
  const [cvPreview, setCvPreview] = useState<{ src: string; name: string } | null>(null);
  const [pendingEmail, setPendingEmail] = useState<{
    id: string;
    kind: "interview" | "offer" | "rejection";
    name: string;
  } | null>(null);
  const [emailPreview, setEmailPreview] = useState<{ subject: string; text: string } | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  const readPendingEmail = async () => {
    if (!pendingEmail) return;
    setPreviewLoading(true);
    try {
      const res = await fetch("/api/employer", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${sessionToken}` },
        body: JSON.stringify({
          action: "send_stage_email",
          application_id: pendingEmail.id,
          kind: pendingEmail.kind,
          preview: true,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Could not open the message.");
      setEmailPreview({ subject: json.subject || "", text: json.preview || "" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not open the message.");
    } finally {
      setPreviewLoading(false);
    }
  };

  const sendPendingEmail = useMutation({
    mutationFn: async () => {
      if (!pendingEmail) throw new Error("Nothing to send.");
      const res = await fetch("/api/employer", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${sessionToken}` },
        body: JSON.stringify({
          action: "send_stage_email",
          application_id: pendingEmail.id,
          kind: pendingEmail.kind,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "The message could not be sent.");
      return json;
    },
    onSuccess: () => {
      toast.success("Message sent.");
      setPendingEmail(null);
      setEmailPreview(null);
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "The message could not be sent."),
  });

  const undoDecisionMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch("/api/employer", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${sessionToken}` },
        body: JSON.stringify({ action: "undo_decision", id }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Could not undo that decision");
      return json;
    },
    onSuccess: (_json, id) => {
      setUndoable((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      qc.invalidateQueries({ queryKey: ["employer", "workspace"] });
      toast.success("Decision undone. The candidate is back in review.");
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Could not undo that decision"),
  });

  const postJobMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/employer", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          action: "post_job",
          title: jobTitle,
          category: jobCategory,
          language: jobLanguage,
          salary_text: jobSalary,
          location: jobLocation,
          shift_type: jobShift,
          summary: jobSummary,
          requirements: jobRequirements,
          benefits: jobBenefits,
          voice_prompt: jobVoicePrompt,
          company: selectedCompany !== "all" ? selectedCompany : undefined,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Failed to publish job");
      return json;
    },
    onSuccess: (resData) => {
      toast.success(resData.message || "Job is live");
      setJobTitle("");
      setJobSalary("");
      setJobSummary("");
      setJobVoicePrompt("");
      qc.invalidateQueries({ queryKey: ["employer", "workspace"] });
      setActiveMainTab("post_job");
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to publish job"),
  });

  const signoffPlacementsMutation = useMutation({    mutationFn: async (candidateIds: string[]) => {
      const res = await fetch("/api/employer", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          action: "signoff_placements",
          candidateIds,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Sign-off failed");
      return json;
    },
    onSuccess: (d) => {
      qc.invalidateQueries({ queryKey: ["employer", "workspace"] });
      toast.success(d.message || "Placements signed off!");
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Sign-off failed"),
  });

  const profileMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/employer", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          action: "update_employer_profile",
          company_name: profileCompany,
          contact_email: profileEmail,
          hr_phone: profilePhone,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Could not save the company profile");
      return json;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["employer", "workspace"] });
      toast.success("Company profile saved");
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Could not save the company profile"),
  });

  const offerStatusMutation = useMutation({
    mutationFn: async (params: { offerId: string; status: "active" | "on_hold" | "closed" }) => {
      const res = await fetch("/api/employer", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({ action: "set_offer_status", offer_id: params.offerId, status: params.status }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Could not update the role");
      return json;
    },
    onSuccess: (d) => {
      qc.invalidateQueries({ queryKey: ["employer", "workspace"] });
      toast.success(d.message || "Role updated");
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Could not update the role"),
  });

  const data = workspaceQuery.data;
  const isAdminActor = data?.actorRole === "admin";
  const activeCompanyLabel =
    data?.employer?.company_name ||
    (isAdminActor
      ? selectedCompany === "all"
        ? "All Partner Accounts"
        : selectedCompany
      : "Your company");
  const dynamicCompanies: string[] = data?.companies || [];
  const metrics = data?.metrics || {
    totalCandidates: 0,
    scheduledCount: 0,
    hiredCount: 0,
    backupCount: 0,
    pendingCount: 0,
    totalPlacementsCount: 0,
    totalBillableEgp: 0,
    approvedPlacementsCount: 0,
  };
  const candidates: any[] = data?.candidates || [];
  const waves: string[] = data?.waves || [];
  const placements: any[] = data?.placements || [];
  const offers: any[] = data?.offers || [];

  useEffect(() => {
    const emp = data?.employer;
    if (emp && !profileLoaded) {
      setProfileCompany(emp.company_name || "");
      setProfileEmail(emp.contact_email || "");
      setProfilePhone(emp.hr_phone || "");
      setProfileLoaded(true);
    }
  }, [data?.employer, profileLoaded]);

  const liveRoles = offers.filter((o) => o.status === "active" || o.status === "on_hold");
  const applicantsForOffer = (offerId: string) =>
    candidates.filter((c) => c.offer_id === offerId).length;
  const roleStatusLabel = (status: string) =>
    status === "closed" ? "Closed" : status === "on_hold" ? "On hold" : "Live";
  const roleStatusClass = (status: string) =>
    status === "closed"
      ? "bg-zinc-500/15 text-zinc-300 border-zinc-500/30"
      : status === "on_hold"
        ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
        : "bg-primary/15 text-primary border-primary/30";

  const filteredCandidates = useMemo(() => {
    return candidates.filter((c) => {
      if (search.trim()) {
        const q = search.toLowerCase();
        const match =
          c.full_name?.toLowerCase().includes(q) ||
          c.phone?.includes(q) ||
          c.email?.toLowerCase().includes(q) ||
          c.english_level?.toLowerCase().includes(q) ||
          c.offer?.title?.toLowerCase().includes(q);
        if (!match) return false;
      }
      if (statusFilter === "scheduled") return Boolean(c.interview_date);
      if (statusFilter === "hired") return c.status === "hired" || c.outcome_code?.startsWith("passed");
      if (statusFilter === "backup") return c.outcome_code === "passed_backup" || c.status === "shortlisted";
      if (statusFilter === "pending") return !c.outcome_code && c.status !== "rejected" && c.status !== "hired";
      return true;
    });
  }, [candidates, search, statusFilter]);

  function exportBillingCsv() {
    if (!placements.length) return toast.error("No placements to export");
    const headers = [
      "Candidate Name", "Phone", "Email", "Position", "Company", "Language",
      "Hire Date", "Wave", "Placement Fee (EGP)", "Fee Tier", "Billing Status",
    ];
    const rows = placements.map((p) => [
      `"${p.candidateName}"`, `"${p.candidatePhone}"`, `"${p.candidateEmail}"`,
      `"${p.offerTitle}"`, `"${p.company}"`, `"${p.language}"`,
      `"${p.hiredDate?.slice(0, 10) || ""}"`, `"${p.waveTag}"`,
      `"${p.placementFeeEgp}"`, `"${p.feeTier}"`, `"${p.billingStatus}"`,
    ]);
    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map((r) => r.join(","))].join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `QuickHire_Billing_${activeCompanyLabel.replace(/[^a-zA-Z0-9_-]/g, "_")}_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const previewFee = calculateFixedPlacementFee(jobTitle, jobLanguage);

  async function copyRoleLink(slug: string) {
    const url = `${window.location.origin}/offers/${slug}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Apply link copied. Send it to candidates or post it in your hiring group.");
    } catch {
      toast.message("Copy this apply link", { description: url });
    }
  }

  // ── Unauthenticated / Employer Login + Transparent Fixed Fee Schedule ──
  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!sessionToken || workspaceQuery.isError) {
    return (
      <div className="min-h-screen bg-background text-foreground py-16 px-6 md:px-8">
        <div className="mx-auto max-w-6xl grid gap-12 lg:grid-cols-12 items-start">
          {/* Left: Transparent Fixed-Fee Pricing */}
          <div className="lg:col-span-7 space-y-8">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3.5 py-1 text-xs font-bold text-primary">
                <Sparkles className="size-3.5" /> Transparent Fixed-Fee Hiring
              </div>
              <h1 className="font-display text-4xl md:text-5xl font-bold text-white tracking-tight leading-tight">
                Listen to candidates in 10 seconds. Pay a fixed fee only when you hire.
              </h1>
              <p className="text-base text-zinc-300 leading-relaxed">
                No percentage guesswork. Every candidate arrives with their own CV, a voice recording when they choose to send one, and Wave Gate Pass logistics. Zero upfront cost.
              </p>
            </div>

            <div className="rounded-3xl border border-white/10 bg-surface-1 p-6 md:p-8 space-y-5 shadow-2xl">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-white">Published Per-Hire Fee Schedule</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">0 EGP to post jobs · 0 EGP for interviews · Billed only after hire</p>
                </div>
                <span className="rounded-full bg-primary/15 border border-primary/30 px-3 py-1 text-xs font-bold text-primary">
                  Fixed Rate
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {FIXED_FEE_SCHEDULE.map((tier) => (
                  <div key={tier.id} className="rounded-2xl border border-white/10 bg-surface-2 p-4 space-y-2">
                    <div className="text-xs font-bold text-primary uppercase tracking-wider">{tier.languages}</div>
                    <div className="font-display text-2xl font-extrabold text-white">
                      {tier.feeEgp.toLocaleString()} <span className="text-sm font-semibold text-zinc-400">EGP / hire</span>
                    </div>
                    <div className="text-xs text-zinc-300">{tier.label}</div>
                    <div className="text-[11px] text-emerald-400 flex items-center gap-1 pt-1">
                      <ShieldCheck className="size-3.5" /> {tier.guaranteeDays}-day free replacement guarantee
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Employer sign-in */}
          <div className="lg:col-span-5 rounded-3xl border border-white/10 bg-surface-1 p-7 md:p-8 shadow-2xl space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Lock className="size-4 text-primary" />
                <h2 className="font-display text-xl font-bold text-white">Employer Portal</h2>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">QuickHire creates every employer account. Sign in with the account QuickHire provided.</p>

            {workspaceQuery.isError && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300 flex items-center gap-2">
                <AlertCircle className="size-4 shrink-0" />
                <span>{workspaceQuery.error instanceof Error ? workspaceQuery.error.message : "Unauthorized account."}</span>
              </div>
            )}

            <form onSubmit={handleEmployerAuth} className="space-y-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">Work Email *</span>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="hr@yourcompany.com"
                  className="w-full rounded-xl border border-white/10 bg-surface-2 px-4 py-3 text-sm text-white outline-none focus:border-primary"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">Password *</span>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-xl border border-white/10 bg-surface-2 px-4 py-3 text-sm text-white outline-none focus:border-primary"
                />
              </label>

              {authError && (
                <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  <span>{authError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-sm font-bold text-black hover:bg-[#c2ff47] transition-all cursor-pointer disabled:opacity-60"
              >
                {authLoading && <Loader2 className="size-4 animate-spin" />}
                <span>Sign In to Employer Pipeline</span>
              </button>

              <Link
                to="/reset-password"
                className="block text-center text-xs font-semibold text-muted-foreground hover:text-white"
              >
                Forgot your password?
              </Link>
            </form>

            {sessionToken && workspaceQuery.isError && (
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full rounded-xl border border-white/10 bg-surface-2 px-4 py-2 text-xs font-semibold text-zinc-300 hover:text-white cursor-pointer"
              >
                Sign out ({userEmail})
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="border-b border-white/10 bg-surface-1 sticky top-0 z-30 shadow-md">
        <h1 className="sr-only">Employer workspace · {activeCompanyLabel}</h1>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <QuickHireLogo size={36} className="rounded-xl shadow-[0_0_15px_rgba(182,255,46,0.35)]" />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display font-bold text-base text-white tracking-tight">
                  Quick<span className="text-primary">Hire</span>
                </span>
                <span className="text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full border border-primary/30 bg-primary/10 text-primary">
                  {activeCompanyLabel}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Signed in as {userEmail} · Scoped Hiring Pipeline &amp; Fixed-Fee Billing
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => workspaceQuery.refetch()}
              title="Refresh Workspace"
              className="rounded-xl border border-white/10 bg-surface-2 p-2 text-zinc-400 hover:text-white cursor-pointer"
            >
              <RefreshCw className={cn("size-4", workspaceQuery.isFetching && "animate-spin text-primary")} />
            </button>
            <button
              onClick={() => setActiveMainTab("post_job")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-bold text-black hover:bg-[#c2ff47] cursor-pointer"
            >
              <Plus className="size-3.5" /> Post a Job
            </button>
            <button
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-surface-2 px-3 py-2 text-xs font-semibold text-zinc-300 hover:text-white cursor-pointer"
            >
              <LogOut className="size-3.5" /> Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Admin-only Dynamic Company Switcher */}
      {isAdminActor && (
        <div className="border-b border-white/10 bg-surface-2 py-3 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto flex w-full min-w-0 flex-wrap items-center gap-2 sm:flex-nowrap sm:overflow-x-auto">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground shrink-0 flex items-center gap-1.5">
              <Building2 className="size-3.5 text-primary" /> Admin Company View:
            </span>
            <button
              onClick={() => setSelectedCompany("all")}
              className={cn(
                "rounded-lg px-3 py-1 text-xs font-semibold whitespace-nowrap cursor-pointer border",
                selectedCompany === "all"
                  ? "bg-primary text-black border-primary font-bold"
                  : "bg-surface-1 border-white/5 text-zinc-400 hover:text-white"
              )}
            >
              All Companies ({dynamicCompanies.length})
            </button>
            {dynamicCompanies.map((company) => (
              <button
                key={company}
                onClick={() => setSelectedCompany(company)}
                className={cn(
                  "rounded-lg px-3 py-1 text-xs font-semibold whitespace-nowrap cursor-pointer border",
                  selectedCompany === company
                    ? "bg-primary text-black border-primary font-bold"
                    : "bg-surface-1 border-white/5 text-zinc-400 hover:text-white"
                )}
              >
                {company}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="border-b border-white/10 bg-surface-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex w-full min-w-0 flex-wrap items-center gap-x-1 gap-y-0 sm:flex-nowrap sm:gap-2 sm:overflow-x-auto">
          {[
            { key: "pipeline", label: `Candidate Pipeline (${metrics.totalCandidates})`, icon: Users },
            { key: "post_job", label: `Roles & Post a Job (${liveRoles.length} live)`, icon: Plus },
            { key: "waves", label: `Interview Waves (${waves.length})`, icon: Calendar },
            { key: "billing", label: `Fixed-Fee Billing (${metrics.totalPlacementsCount})`, icon: Receipt },
            { key: "settings", label: "Company Settings", icon: Settings },
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setActiveMainTab(key as any)}
              className={cn(
                "flex items-center gap-1.5 px-2.5 py-2.5 text-[13px] font-bold border-b-2 transition-colors cursor-pointer whitespace-nowrap sm:gap-2 sm:px-4 sm:py-3 sm:text-sm",
                activeMainTab === key
                  ? "border-primary text-primary"
                  : "border-transparent text-zinc-400 hover:text-white"
              )}
            >
              <Icon className="size-4" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {[
            { label: "Total Applicants", value: metrics.totalCandidates, cls: "text-white" },
            { label: "Pending Review", value: metrics.pendingCount, cls: "text-amber-300" },
            { label: "Wave Scheduled", value: metrics.scheduledCount, cls: "text-indigo-300" },
            { label: "Hired / Passed", value: metrics.hiredCount, cls: "text-primary" },
            { label: "Billable Upon Hire", value: `${metrics.totalBillableEgp.toLocaleString()} EGP`, cls: "text-emerald-300" },
          ].map((m) => (
            <div key={m.label} className="rounded-2xl border border-white/10 bg-surface-1 p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{m.label}</div>
              <div className={cn("font-display text-2xl font-bold mt-1", m.cls)}>{m.value}</div>
            </div>
          ))}
        </div>

        {/* TAB 1: CANDIDATE PIPELINE */}
        {activeMainTab === "pipeline" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search candidates by name, phone, role…"
                  aria-label="Search candidates"
                  className="w-full rounded-xl border border-white/10 bg-surface-1 pl-10 pr-4 py-2.5 text-sm text-white outline-none focus:border-primary"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-white/10 bg-surface-1 px-4 py-2.5 text-sm text-white outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending Review</option>
                <option value="scheduled">Wave Scheduled</option>
                <option value="backup">Shortlisted / Backup</option>
                <option value="hired">Hired</option>
              </select>
            </div>

            {filteredCandidates.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-surface-1 p-10 text-center space-y-4">
                <Users className="size-10 mx-auto text-muted-foreground/40" />
                {liveRoles.length === 0 ? (
                  <>
                    <h2 className="font-display text-lg font-bold text-white">
                      Your pipeline is empty because you have no live role yet
                    </h2>
                    <p className="text-xs text-muted-foreground max-w-xl mx-auto leading-relaxed">
                      Candidates can only apply to a role you have published. Post your first role (title, language,
                      salary and location), then share its apply link. Every application lands here within seconds with
                      the candidate&apos;s name, phone, their voice note and their CV.
                    </p>
                    <button
                      onClick={() => setActiveMainTab("post_job")}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-black hover:bg-[#c2ff47] cursor-pointer"
                    >
                      <Plus className="size-3.5" /> Post your first role
                    </button>
                  </>
                ) : candidates.length === 0 ? (
                  <>
                    <h3 className="font-display text-lg font-bold text-white">No one has applied yet</h3>
                    <p className="text-xs text-muted-foreground max-w-xl mx-auto leading-relaxed">
                      Your role is live on the QuickHire job board. Applications appear here automatically, newest
                      first, each with the candidate&apos;s CV and, when they recorded one, their voice note. To speed it up, share
                      the apply link directly:
                    </p>
                    <div className="mx-auto max-w-xl space-y-2">
                      {liveRoles.slice(0, 4).map((role) => (
                        <div
                          key={role.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-surface-2 px-3 py-2 text-left"
                        >
                          <span className="text-xs font-semibold text-white truncate max-w-[45%]">{role.title}</span>
                          <span className="flex items-center gap-1.5">
                            <button
                              onClick={() => copyRoleLink(role.slug)}
                              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-surface-1 px-2 py-1 text-[11px] font-semibold text-zinc-200 hover:text-white cursor-pointer"
                            >
                              <Copy className="size-3" /> Copy apply link
                            </button>
                            <Link
                              to="/offers/$slug"
                              params={{ slug: role.slug }}
                              target="_blank"
                              className="inline-flex items-center gap-1 rounded-lg border border-primary/30 bg-primary/10 px-2 py-1 text-[11px] font-bold text-primary"
                            >
                              View listing <ExternalLink className="size-3" />
                            </Link>
                          </span>
                        </div>
                      ))}
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Nothing to chase on our side: applications are never filtered out of this view.
                    </p>
                  </>
                ) : (
                  <>
                    <h3 className="font-display text-lg font-bold text-white">No candidates match this view</h3>
                    <p className="text-xs text-muted-foreground">
                      You have {candidates.length} applicant{candidates.length === 1 ? "" : "s"} in total. Clear the
                      search box or set the status filter back to All Statuses to see them.
                    </p>
                    <button
                      onClick={() => {
                        setSearch("");
                        setStatusFilter("all");
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-surface-2 px-4 py-2 text-xs font-semibold text-zinc-200 hover:text-white cursor-pointer"
                    >
                      Clear filters
                    </button>
                  </>
                )}
              </div>
            ) : (
              <div className="grid gap-4">
                {filteredCandidates.map((candidate) => (
                  <div key={candidate.id} className="rounded-2xl border border-white/10 bg-surface-1 p-5 space-y-4 shadow-lg">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-lg font-bold text-white">{candidate.full_name}</h3>
                          {AI_SCREENING_ENABLED &&
                            (candidate.total_score == null ? <span>Not scored yet</span> : <ScorePill score={candidate.total_score} max={30} label="AI" />)}
                          {candidate.outcome_code && (
                            <span className={cn("rounded-full px-2.5 py-0.5 text-[11px] font-bold border", getOutcomeDefinition(candidate.outcome_code)?.badgeStyle)}>
                              {getOutcomeDefinition(candidate.outcome_code)?.shortLabel || candidate.outcome_code}
                            </span>
                          )}
                          {candidate.pipeline_stage === "offer_extended" && (
                            <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-[11px] font-bold text-sky-300">
                              Offer sent · awaiting candidate
                            </span>
                          )}
                          {candidate.pipeline_stage === "accepted" && (
                            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                              Offer accepted by candidate
                            </span>
                          )}
                          {candidate.pipeline_stage === "offer_declined" && (
                            <span className="rounded-full border border-white/15 bg-surface-2 px-2.5 py-0.5 text-[11px] font-bold text-zinc-300">
                              Offer declined by candidate
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                          <span className="text-primary font-semibold">{candidate.offer?.title || "Position"}</span>
                          <span>·</span>
                          <span>{candidate.offer?.company}</span>
                          <span>·</span>
                          {candidate.status === "hired" ? (
                            <span className="flex items-center gap-1 text-primary">
                              <Phone className="size-3" /> {candidate.phone || "—"}
                              <Mail className="size-3 ml-1" /> {candidate.email || "—"}
                            </span>
                          ) : (
                            <span className="flex items-center gap-1"><Phone className="size-3" /> Contact handled by QuickHire</span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {AI_SCREENING_ENABLED && (
                          <span className="rounded-lg border border-white/10 bg-surface-2 px-2.5 py-1 text-xs text-zinc-200">
                            {roleLanguageName(candidate.offer?.language) || "Language"}: <b>{candidate.english_score ?? "—"}/10</b> · Comm: <b>{candidate.comm_score ?? "—"}/10</b> · Exp: <b>{candidate.exp_score ?? "—"}/10</b>
                          </span>
                        )}
                        {candidate.cv_data || candidate.cv_path ? (
                          <button
                            onClick={() => {
                              const target = candidate.cv_data || candidate.cv_path;
                              if (!target) return;
                              setCvPreview({ src: String(target), name: `${candidate.full_name} — CV` });
                            }}
                            className="rounded-xl border border-white/10 bg-surface-2 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:text-white cursor-pointer"
                          >
                            View CV
                          </button>
                        ) : (
                          <span className="rounded-xl border border-white/10 bg-surface-2 px-3 py-1.5 text-xs text-muted-foreground">
                            No CV attached
                          </span>
                        )}
                        {candidate.dossier_access_code ? (
                        <Link
                          to="/c/$id"
                          params={{ id: candidate.id }}
                          search={{ code: (candidate.dossier_access_code ?? "") }}
                          className="inline-flex items-center gap-1 rounded-xl border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary/20"
                        >
                          Full Dossier <ArrowUpRight className="size-3" />
                        </Link>
                        ) : null}
                      </div>
                    </div>

                    {/* One-Line AI Reason */}
                    {AI_SCREENING_ENABLED && (candidate.ai_reason || candidate.ai_notes) && (
                      <div className="rounded-xl border border-primary/20 bg-primary/[0.04] px-3.5 py-2.5 text-xs text-zinc-200">
                        <span className="font-bold text-primary mr-1.5">AI Verdict:</span>
                        {candidate.ai_reason || candidate.ai_notes}
                      </div>
                    )}

                    {/* 10-Second Voice Audio Playback */}
                    {candidate.voice_notes && candidate.voice_notes.length > 0 && (
                      <div className="grid gap-2 sm:grid-cols-2">
                        {candidate.voice_notes.map((vn: any, i: number) => (
                          <VoiceAudioPlayer
                            key={vn.path || i}
                            candidateId={candidate.id}
                            lang={vn.lang || "English"}
                            path={vn.path}
                            data={vn.data}
                            transcript={vn.transcript || candidate.transcripts?.[vn.lang]}
                          />
                        ))}
                      </div>
                    )}

                    {/* Employer Decision Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-3">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold ${employerStatusChip(employerEffectiveStatus(candidate)).cls}`}>
                          {employerStatusChip(employerEffectiveStatus(candidate)).label}
                        </span>
                        {candidate.wave_tag ? (
                          <span className="inline-flex items-center gap-1.5 text-zinc-300">
                            <Calendar className="size-3.5 text-primary" />
                            Wave: <b>{candidate.wave_tag}</b> ({candidate.interview_attendance || "pending"})
                          </span>
                        ) : (
                          <span>Direct Application · {new Date(candidate.created_at).toLocaleDateString()}</span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {candidate.wave_tag && candidate.interview_attendance !== "attended" && (
                          <button
                            onClick={() => updateDecisionMutation.mutate({ id: candidate.id, attendance: "attended" })}
                            className="inline-flex items-center gap-1 rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-xs font-bold text-sky-300 hover:bg-sky-500/20 cursor-pointer"
                          >
                            <Check className="size-3" /> Mark Attended
                          </button>
                        )}
                        {candidate.status === "hired" ? (
                          <span className="rounded-lg border border-primary/40 bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
                            Hired - final. QuickHire can correct this if it was a mistake.
                          </span>
                        ) : (
                          <>
                        <button
                          onClick={() => setHireTarget(candidate)}
                          className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1 text-xs font-bold text-black hover:bg-[#c2ff47] cursor-pointer"
                        >
                          <Award className="size-3" /> Hire / Extend Offer
                        </button>
                        {(undoable[candidate.id] || canUndoDecision(candidate)) && (
                          <button
                            onClick={() => undoDecisionMutation.mutate(candidate.id)}
                            disabled={undoDecisionMutation.isPending}
                            className="inline-flex items-center gap-1 rounded-lg border border-white/20 bg-surface-2 px-2.5 py-1 text-xs font-bold text-zinc-200 hover:text-white disabled:opacity-60 cursor-pointer"
                          >
                            Undo decision
                          </button>
                        )}
                        <button
                          onClick={() =>
                            updateDecisionMutation.mutate(
                              candidate.interview_date || candidate.status === "interview_scheduled" || candidate.status === "attended"
                                ? { id: candidate.id, outcome_code: "passed_backup" }
                                : { id: candidate.id, status: "shortlisted" },
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-bold text-amber-300 hover:bg-amber-500/20 cursor-pointer"
                        >
                          Shortlist
                        </button>
                        <button
                          onClick={() => updateDecisionMutation.mutate({ id: candidate.id, outcome_code: "rejected_client", name: candidate.full_name })}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-xs font-bold text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                        >
                          <X className="size-3" /> Reject
                        </button>
                          </>
                        )}
                      </div>
                    </div>

                    {hireTarget?.id === candidate.id && (
                      <div className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-4" role="dialog" aria-modal="true" aria-label="Confirm offer extension">
                        <div className="w-full max-w-md rounded-2xl border border-white/10 bg-surface-1 p-6 space-y-4 shadow-2xl">
                          <h3 className="font-display text-lg font-bold text-white">Extend an offer to {candidate.full_name}?</h3>
                          <dl className="space-y-1.5 text-sm text-zinc-300">
                            <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Candidate</dt><dd className="font-semibold text-white text-right">{candidate.full_name}</dd></div>
                            <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Role</dt><dd className="text-right">{candidate.offer?.title || "Position"}</dd></div>
                            <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Company</dt><dd className="text-right">{candidate.offer?.company || "Hiring company"}</dd></div>
                            <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Placement fee</dt><dd className="font-semibold text-primary text-right">{(candidate.placement_fee_egp ?? 0).toLocaleString()} EGP</dd></div>
                          </dl>
                          <p className="text-xs leading-relaxed text-muted-foreground">
                            The candidate is notified and can accept or decline. Accepting creates a billable placement of {(candidate.placement_fee_egp ?? 0).toLocaleString()} EGP for {candidate.offer?.company || "the hiring company"}. You can undo this for 15 minutes.
                          </p>
                          <div className="flex flex-wrap justify-end gap-2 pt-1">
                            <button
                              onClick={() => setHireTarget(null)}
                              className="rounded-xl border border-white/15 bg-surface-2 px-4 py-2 text-xs font-bold text-zinc-200 hover:text-white cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              onClick={() => {
                                const target = hireTarget;
                                setHireTarget(null);
                                if (target) updateDecisionMutation.mutate({ id: target.id, outcome_code: "passed_offer", name: target.full_name });
                              }}
                              className="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-black hover:bg-[#c2ff47] cursor-pointer"
                            >
                              Extend offer
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: POST A JOB + STATED FIXED FEE */}
        {activeMainTab === "post_job" && (
          <div className="space-y-6">
          <div className="grid gap-8 lg:grid-cols-12">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                postJobMutation.mutate();
              }}
              className="lg:col-span-8 rounded-3xl border border-white/10 bg-surface-1 p-7 space-y-5 shadow-xl"
            >
              <div>
                <h2 className="font-display text-2xl font-bold text-white">Post a New Role</h2>
                <p className="text-xs text-muted-foreground mt-1">
                  Published immediately to QuickHire&apos;s job board. Every applicant arrives with their own CV, plus their voice note when they record one.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5">
                  <span className="text-xs font-semibold uppercase text-zinc-300">Job Title *</span>
                  <input
                    required
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g. English Customer Care Advisor"
                    className="w-full rounded-xl border border-white/10 bg-surface-2 px-4 py-2.5 text-sm text-white outline-none focus:border-primary"
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="text-xs font-semibold uppercase text-zinc-300">Required Language *</span>
                  <select
                    value={jobLanguage}
                    onChange={(e) => setJobLanguage(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-surface-2 px-4 py-2.5 text-sm text-white outline-none"
                  >
                    <option value="English">English (B2/C1) — 5,000 EGP/hire</option>
                    <option value="German">German (B2/C1) — 22,000 EGP/hire</option>
                    <option value="Dutch">Dutch (B2/C1) — 22,000 EGP/hire</option>
                    <option value="French">French (B2/C1) — 14,000 EGP/hire</option>
                    <option value="Italian">Italian (B2/C1) — 14,000 EGP/hire</option>
                    <option value="Arabic">Arabic — 3,000 EGP/hire</option>
                  </select>
                </label>
                <label className="space-y-1.5">
                  <span className="text-xs font-semibold uppercase text-zinc-300">Salary Package *</span>
                  <input
                    required
                    value={jobSalary}
                    onChange={(e) => setJobSalary(e.target.value)}
                    placeholder="e.g. 18,000 – 22,000 EGP Gross"
                    className="w-full rounded-xl border border-white/10 bg-surface-2 px-4 py-2.5 text-sm text-white outline-none focus:border-primary"
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="text-xs font-semibold uppercase text-zinc-300">Location *</span>
                  <input
                    required
                    value={jobLocation}
                    onChange={(e) => setJobLocation(e.target.value)}
                    placeholder="e.g. Cairo – Maadi Tech Park"
                    className="w-full rounded-xl border border-white/10 bg-surface-2 px-4 py-2.5 text-sm text-white outline-none focus:border-primary"
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="text-xs font-semibold uppercase text-zinc-300">Category</span>
                  <select
                    value={jobCategory}
                    onChange={(e) => setJobCategory(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-surface-2 px-4 py-2.5 text-sm text-white outline-none"
                  >
                    <option value="Customer Support">Customer Support</option>
                    <option value="Sales">Sales &amp; Telesales</option>
                    <option value="Technical Support">Technical Support</option>
                    <option value="Business Development">Business Development</option>
                  </select>
                </label>
                <label className="space-y-1.5">
                  <span className="text-xs font-semibold uppercase text-zinc-300">Shift Type</span>
                  <input
                    value={jobShift}
                    onChange={(e) => setJobShift(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-surface-2 px-4 py-2.5 text-sm text-white outline-none focus:border-primary"
                  />
                </label>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold uppercase text-zinc-300">Voice Note Prompt for Candidates</span>
                <input
                  value={jobVoicePrompt}
                  onChange={(e) => setJobVoicePrompt(e.target.value)}
                  placeholder={`Introduce yourself in ${jobLanguage} and tell us about your customer/sales experience (45–60s).`}
                  className="w-full rounded-xl border border-white/10 bg-surface-2 px-4 py-2.5 text-sm text-white outline-none focus:border-primary"
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold uppercase text-zinc-300">Requirements (one per line)</span>
                  <textarea
                    rows={4}
                    value={jobRequirements}
                    onChange={(e) => setJobRequirements(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-surface-2 p-3 text-xs text-white outline-none focus:border-primary"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold uppercase text-zinc-300">Benefits (one per line)</span>
                  <textarea
                    rows={4}
                    value={jobBenefits}
                    onChange={(e) => setJobBenefits(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-surface-2 p-3 text-xs text-white outline-none focus:border-primary"
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={postJobMutation.isPending}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-sm font-bold text-black hover:bg-[#c2ff47] cursor-pointer disabled:opacity-60"
              >
                {postJobMutation.isPending && <Loader2 className="size-4 animate-spin" />}
                <span>Publish Job Live</span>
              </button>
            </form>

            {/* Stated Fixed Fee Summary Card */}
            <div className="lg:col-span-4 space-y-4">
              <div className="rounded-3xl border border-primary/30 bg-surface-1 p-6 space-y-4 shadow-xl">
                <div className="text-xs font-bold uppercase tracking-wider text-primary">Stated Fixed Placement Fee</div>
                <div className="font-display text-4xl font-extrabold text-white">
                  {previewFee.fee.toLocaleString()} <span className="text-base font-semibold text-zinc-400">EGP</span>
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  Fixed fee for <strong>{previewFee.tier}</strong>. Charged <strong>only</strong> when you mark a candidate as hired and sign off on placement.
                </p>
                <div className="border-t border-white/10 pt-3 space-y-2 text-xs text-zinc-300">
                  <div className="flex items-center gap-2"><CheckCircle2 className="size-3.5 text-primary" /> 0 EGP upfront to post or screen</div>
                  <div className="flex items-center gap-2"><CheckCircle2 className="size-3.5 text-primary" /> {previewFee.guaranteeDays}-day free replacement guarantee</div>
                  <div className="flex items-center gap-2"><CheckCircle2 className="size-3.5 text-primary" /> No percentage-of-salary surprises</div>
                </div>
              </div>
            </div>
          </div>

          {/* The employer's own roles: what is live, how many applied, and how to close one */}
          <div className="rounded-3xl border border-white/10 bg-surface-1 p-6 space-y-4 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-white">Your roles</h2>
                <p className="text-xs text-muted-foreground mt-1">
                  {offers.length === 0
                    ? "You have not published a role yet."
                    : `${liveRoles.length} live, ${offers.length - liveRoles.length} closed. Applicants per role are shown next to it.`}
                </p>
              </div>
              {offers.length > 0 && (
                <span className="rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-[11px] font-bold text-primary">
                  {metrics.totalCandidates} applicant{metrics.totalCandidates === 1 ? "" : "s"} in total
                </span>
              )}
            </div>

            {offers.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-surface-2 p-8 text-center space-y-2">
                <Briefcase className="size-9 mx-auto text-muted-foreground/40" />
                <p className="text-sm font-bold text-white">Publish your first role above</p>
                <p className="text-xs text-muted-foreground max-w-lg mx-auto leading-relaxed">
                  Fill in the title, language, salary and location, then press Publish Job Live. The role goes on the
                  QuickHire board immediately with your voice-note prompt, and the apply link appears here so you can
                  share it directly.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {offers.map((role) => (
                  <div
                    key={role.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-surface-2 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-sm font-bold text-white truncate">{role.title}</span>
                        <span className={cn("rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase", roleStatusClass(role.status))}>
                          {roleStatusLabel(role.status)}
                        </span>
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                        <span>{role.language || "English"}</span>
                        <span>·</span>
                        <span>{role.salary_text}</span>
                        <span>·</span>
                        <span>{role.location}</span>
                        <span>·</span>
                        <span className="text-zinc-300">
                          {applicantsForOffer(role.id)} applicant{applicantsForOffer(role.id) === 1 ? "" : "s"}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => copyRoleLink(role.slug)}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-surface-1 px-2.5 py-1.5 text-[11px] font-semibold text-zinc-200 hover:text-white cursor-pointer"
                      >
                        <Copy className="size-3" /> Copy apply link
                      </button>
                      {role.status !== "closed" && (
                        <Link
                          to="/offers/$slug"
                          params={{ slug: role.slug }}
                          target="_blank"
                          className="inline-flex items-center gap-1 rounded-lg border border-primary/30 bg-primary/10 px-2.5 py-1.5 text-[11px] font-bold text-primary"
                        >
                          View listing <ExternalLink className="size-3" />
                        </Link>
                      )}
                      <button
                        onClick={() =>
                          offerStatusMutation.mutate({
                            offerId: role.id,
                            status: role.status === "closed" ? "active" : "closed",
                          })
                        }
                        disabled={offerStatusMutation.isPending}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-surface-1 px-2.5 py-1.5 text-[11px] font-semibold text-zinc-300 hover:text-white cursor-pointer disabled:opacity-60"
                      >
                        {role.status === "closed" ? "Reopen role" : "Close role"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          </div>
        )}

        {/* TAB 3: WAVES */}
        {activeMainTab === "waves" && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {waves.length === 0 ? (
              <div className="col-span-full rounded-2xl border border-white/10 bg-surface-1 p-10 text-center space-y-4">
                <Calendar className="size-10 mx-auto text-muted-foreground/40" />
                <h3 className="font-display text-lg font-bold text-white">No interview wave yet</h3>
                <p className="text-xs text-muted-foreground max-w-xl mx-auto leading-relaxed">
                  A wave is one interview day: a batch of your candidates booked into the same date, time and site, each
                  with a check-in pass and transport details. A wave appears here once QuickHire books candidates for
                  you. Until then, work the Candidate Pipeline: listen to the voice notes and mark the people you want to
                  interview.
                </p>
                <button
                  onClick={() => setActiveMainTab("pipeline")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-surface-2 px-4 py-2 text-xs font-semibold text-zinc-200 hover:text-white cursor-pointer"
                >
                  <Users className="size-3.5" /> Go to the pipeline
                </button>
              </div>
            ) : (
              waves.map((waveTag) => {
                const waveCandidates = candidates.filter((c) => c.wave_tag === waveTag);
                const confirmed = waveCandidates.filter((c) => c.interview_attendance === "confirmed" || c.interview_attendance === "attended").length;
                return (
                  <div key={waveTag} className="rounded-2xl border border-white/10 bg-surface-1 p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="font-display font-bold text-white">{waveTag}</span>
                      <span className="rounded-full bg-primary/15 border border-primary/30 px-2.5 py-0.5 text-xs font-bold text-primary">
                        {waveCandidates.length} Candidates
                      </span>
                    </div>
                    <div className="text-xs text-zinc-300">
                      Confirmed / Attended: <b className="text-white">{confirmed}/{waveCandidates.length}</b>
                    </div>
                    <Link
                      to="/wave/$waveTag"
                      params={{ waveTag }}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-surface-2 border border-white/10 px-4 py-2 text-xs font-bold text-white hover:border-primary/40"
                    >
                      Open Wave Check-In Roster <ArrowUpRight className="size-3.5" />
                    </Link>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 4: BILLING */}
        {activeMainTab === "billing" && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-white/10 bg-surface-1 p-5 space-y-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-primary" />
                <h3 className="font-display text-sm font-bold text-white">What you will be charged</h3>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                One fixed fee per hire, by the language of the role. Zero upfront: no charge to post, screen, send voice
                notes or interview. A fee is raised only when you mark someone as Hired, and it is invoiced only after you
                sign it off below.
              </p>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {FIXED_FEE_SCHEDULE.map((tier) => (
                  <div key={tier.id} className="rounded-xl border border-white/10 bg-surface-2 p-3 space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-primary">{tier.languages}</div>
                    <div className="font-display text-lg font-extrabold text-white">
                      {tier.feeEgp.toLocaleString()} <span className="text-[11px] font-semibold text-zinc-400">EGP / hire</span>
                    </div>
                    <div className="text-[10px] text-emerald-400">{tier.guaranteeDays}-day free replacement</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-surface-1 p-5">
              <div>
                <h3 className="font-display text-lg font-bold text-white">Fixed-Fee Placements Statement</h3>
                <p className="text-xs text-muted-foreground">
                  Total billable: <strong className="text-primary">{metrics.totalBillableEgp.toLocaleString()} EGP</strong> ({metrics.approvedPlacementsCount}/{metrics.totalPlacementsCount} signed off)
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={exportBillingCsv}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-surface-2 px-4 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  <Download className="size-3.5" /> Export CSV
                </button>
                {placements.some((p) => p.billingStatus !== "approved") && (
                  <button
                    onClick={() =>
                      signoffPlacementsMutation.mutate(
                        placements.filter((p) => p.billingStatus !== "approved").map((p) => p.candidateId)
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-black cursor-pointer"
                  >
                    <CheckCircle2 className="size-3.5" /> Sign Off All Pending
                  </button>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-surface-1 overflow-x-auto">              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 text-muted-foreground uppercase">
                  <tr>
                    <th className="px-4 py-3">Candidate</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Tier</th>
                    <th className="px-4 py-3">Fixed Fee</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {placements.map((p) => (
                    <tr key={p.candidateId}>
                      <td className="px-4 py-3 font-bold text-white">{p.candidateName}</td>
                      <td className="px-4 py-3 text-zinc-300">{p.offerTitle}</td>
                      <td className="px-4 py-3 text-zinc-400">{p.feeTier}</td>
                      <td className="px-4 py-3 font-mono font-bold text-primary">{p.placementFeeEgp.toLocaleString()} EGP</td>
                      <td className="px-4 py-3">
                        <span className={cn("rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase", p.billingStatus === "approved" || p.billingStatus === "invoiced" ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-300")}>
                          {p.billingStatus === "approved"
                            ? "Signed off"
                            : p.billingStatus === "invoiced"
                              ? "Invoiced"
                              : p.billingStatus === "pending_signoff"
                                ? "Pending sign-off"
                                : p.billingStatus}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {placements.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center">
                        <div className="mx-auto max-w-2xl space-y-3">
                          <Receipt className="size-9 mx-auto text-muted-foreground/40" />
                          <p className="text-sm font-bold text-white">Nothing to bill yet, and nothing owed</p>
                          <p className="text-xs text-muted-foreground leading-relaxed">
                            Posting, screening, voice notes and interviews are free. A fixed fee appears here only when you
                            mark a candidate as Hired in the pipeline, and it is charged only after you sign it off on
                            this page. Each row will show the candidate, the role, the fee tier and the exact EGP amount.
                          </p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
        {/* TAB 5: COMPANY SETTINGS */}
        {activeMainTab === "settings" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                profileMutation.mutate();
              }}
              className="lg:col-span-7 rounded-3xl border border-white/10 bg-surface-1 p-7 space-y-5 shadow-xl"
            >
              <div>
                <h2 className="font-display text-xl font-bold text-white">Company profile</h2>
                <p className="text-xs text-muted-foreground mt-1">
                  This is the name candidates see on your roles, and the contact we use for your placements.
                </p>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">Company name</span>
                <input
                  value={profileCompany}
                  onChange={(e) => setProfileCompany(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-surface-2 px-4 py-2.5 text-sm text-white outline-none focus:border-primary"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">HR contact email</span>
                <input
                  type="email"
                  value={profileEmail}
                  onChange={(e) => setProfileEmail(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-surface-2 px-4 py-2.5 text-sm text-white outline-none focus:border-primary"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">HR WhatsApp phone</span>
                <input
                  type="tel"
                  value={profilePhone}
                  onChange={(e) => setProfilePhone(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-surface-2 px-4 py-2.5 text-sm text-white outline-none focus:border-primary"
                />
              </label>

              <button
                type="submit"
                disabled={profileMutation.isPending}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-bold text-black hover:bg-[#c2ff47] cursor-pointer disabled:opacity-60"
              >
                {profileMutation.isPending && <Loader2 className="size-4 animate-spin" />}
                Save company profile
              </button>
              <p className="text-[11px] text-muted-foreground">
                Changing the company name also renames it on the roles you have already posted.
              </p>
            </form>

            <div className="lg:col-span-5 space-y-4">
              <div className="rounded-3xl border border-white/10 bg-surface-1 p-6 space-y-3">
                <h3 className="font-display text-sm font-bold text-white">Sign-in</h3>
                <p className="text-xs text-zinc-300 break-all">{userEmail}</p>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Your company account is the only way into this workspace. Anyone with this login sees every candidate
                  in your pipeline, including CVs and voice notes, so keep it with HR only.
                </p>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-surface-2 px-4 py-2 text-xs font-semibold text-zinc-200 hover:text-white cursor-pointer"
                >
                  <LogOut className="size-3.5" /> Sign out
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleChangePassword();
                }}
                className="rounded-3xl border border-white/10 bg-surface-1 p-6 space-y-3"
              >
                <h3 className="font-display text-sm font-bold text-white">Change password</h3>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  If we set your password for you, replace it here with one only your team knows.
                </p>
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">New password</span>
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={pwNew}
                    onChange={(e) => setPwNew(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-surface-2 px-4 py-2.5 text-base text-white outline-none focus:border-primary"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">Repeat new password</span>
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={pwConfirm}
                    onChange={(e) => setPwConfirm(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-surface-2 px-4 py-2.5 text-base text-white outline-none focus:border-primary"
                  />
                </label>
                {pwMessage && (
                  <div
                    role="status"
                    className={
                      pwMessage.kind === "ok"
                        ? "rounded-xl border border-primary/40 bg-primary/10 p-3 text-xs text-primary"
                        : "rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200"
                    }
                  >
                    {pwMessage.text}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={pwSaving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-surface-2 px-4 py-2 text-xs font-semibold text-zinc-200 hover:text-white cursor-pointer disabled:opacity-60"
                >
                  {pwSaving && <Loader2 className="size-3.5 animate-spin" />}
                  Change password
                </button>
                <p className="text-[11px] text-muted-foreground">At least 10 characters.</p>
              </form>

              <div className="rounded-3xl border border-white/10 bg-surface-1 p-6 space-y-2">
                <h3 className="font-display text-sm font-bold text-white">What this account costs</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  There is no charge for an employer account, posting roles, screening, or interviewing. You pay a fixed fee per hire, by role language, and
                  only after you mark someone hired and sign it off.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveMainTab("billing")}
                  className="text-xs font-bold text-primary hover:underline cursor-pointer"
                >
                  Open the fee schedule →
                </button>
              </div>

              <div className="rounded-3xl border border-white/10 bg-surface-1 p-6 space-y-2">
                <h3 className="font-display text-sm font-bold text-white">Need something changed?</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Password resets, extra seats and account merges are handled by QuickHire directly. Message us on
                  WhatsApp and we will do it for you.
                </p>
                <a
                  href="https://wa.me/201029324783"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                >
                  Message QuickHire on WhatsApp <ExternalLink className="size-3" />
                </a>
              </div>
            </div>
          </div>
        )}
      </main>

      <CvPreviewDialog
        open={Boolean(cvPreview)}
        onClose={() => setCvPreview(null)}
        source={cvPreview?.src || null}
        fileName={cvPreview?.name || "CV"}
        onDownload={() => {
          if (cvPreview) downloadDocumentSafely(cvPreview.src, cvPreview.name.replace(/\s+/g, "_"));
        }}
      />

      {/* One line, after the fact: the app never mails a candidate because a status changed. */}
      {pendingEmail && (
        <div className="fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-surface-1/95 px-4 py-3 backdrop-blur">
          <div className="mx-auto w-full max-w-3xl space-y-3">
            {emailPreview && (
              <div className="max-h-56 overflow-auto rounded-2xl border border-white/10 bg-surface-2 p-4">
                <p className="text-xs font-bold text-white">{emailPreview.subject}</p>
                <pre className="mt-2 whitespace-pre-wrap break-words font-sans text-xs leading-relaxed text-muted-foreground">
                  {emailPreview.text}
                </pre>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-zinc-200">
                Send the {pendingEmail.kind === "rejection" ? "update" : "offer"} to {pendingEmail.name}?
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {!emailPreview && (
                  <button
                    type="button"
                    onClick={readPendingEmail}
                    disabled={previewLoading}
                    className="rounded-xl px-3 py-2 text-xs font-semibold text-muted-foreground hover:text-white cursor-pointer disabled:opacity-60"
                  >
                    {previewLoading ? "Opening…" : "Read it"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setPendingEmail(null);
                    setEmailPreview(null);
                  }}
                  className="rounded-xl border border-white/15 bg-surface-2 px-4 py-2 text-xs font-bold text-zinc-200 hover:text-white cursor-pointer"
                >
                  Don't send
                </button>
                <button
                  type="button"
                  onClick={() => sendPendingEmail.mutate()}
                  disabled={sendPendingEmail.isPending}
                  className="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-black hover:bg-[#c2ff47] cursor-pointer disabled:opacity-60"
                >
                  {sendPendingEmail.isPending ? "Sending…" : "Send"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
