import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays, Loader2, MessageCircle, ExternalLink,
  Clock, MapPin, Plus, Calendar, CheckCircle2, AlertCircle,
  Bus, Navigation, Sparkles, Check, Trash2, Users, Link2, StickyNote,
} from "lucide-react";
import {
  adminListApplications,
  adminScheduleInterview,
  adminUpdateInterviewAttendance,
  adminClearInterview,
  adminClearWave,
  adminSetWaveCapacity,
  normalizeInterviewTime,
  type AdminApplicationRow,
} from "@/lib/applications.functions";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { siteUrl } from "@/lib/site";
import { dossierShortPath } from "@/lib/short-links";

export const Route = createFileRoute("/_authenticated/admin/interviews")({
  head: () => ({
    meta: [
      { title: "Interview waves — QuickHire Admin" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: InterviewsPage,
});

const PRESET_HUBS = [
  {
    name: "Concentrix — Smart Village Building B12",
    address: "KM 28 Cairo-Alex Desert Road, Smart Village, Giza",
    mapsLink: "https://maps.google.com/?q=Smart+Village+Cairo",
    busPoint: "Lebanon Square (Mohandeseen)",
    busTime: "09:30 AM",
  },
  {
    name: "Sutherland — Maadi Degla Plaza",
    address: "Street 216, Maadi Degla, Cairo",
    mapsLink: "https://maps.google.com/?q=Maadi+Degla",
    busPoint: "Maadi Metro Station (Exit 2)",
    busTime: "10:15 AM",
  },
  {
    name: "Vodafone Horizon — Smart Village Building B19",
    address: "Smart Village KM 28, Cairo-Alex Road",
    mapsLink: "https://maps.google.com/?q=Smart+Village+Cairo",
    busPoint: "Abdel Moneim Riad Square",
    busTime: "09:00 AM",
  },
  {
    name: "Teleperformance — 5th Settlement Hub",
    address: "North 90th Street, New Cairo",
    mapsLink: "https://maps.google.com/?q=Teleperformance+Egypt",
    busPoint: "Abbassiya Metro Station",
    busTime: "09:15 AM",
  },
  {
    name: "Online video interview (Google Meet)",
    address: "Online / remote",
    mapsLink: "https://meet.google.com",
    busPoint: "",
    busTime: "",
  },
];

const ATTENDANCE_STATES = ["pending", "confirmed", "reschedule_requested", "attended", "no_show"] as const;
type Attendance = (typeof ATTENDANCE_STATES)[number];

// A candidate can ask to move their interview from the tracking page, which
// lands on the row as reschedule_requested. It is a state the team has to act
// on, so it belongs in the filters and on the badge like every other state.
const ATTENDANCE_LABELS: Record<Attendance, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  reschedule_requested: "Reschedule",
  attended: "Attended",
  no_show: "No show",
};

const NO_WAVE = "__no_wave";

// ─── Small date helpers ───────────────────────────────────────────────────────
// The stored date is a plain YYYY-MM-DD and the time is "11:30 AM". Everything
// on this screen reads those two exactly, so nothing drifts a day either way
// through a UTC conversion.

function localDateString(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function localToday(): string {
  return localDateString(new Date());
}

function tomorrow(): string {
  return localDateString(new Date(Date.now() + 86400000));
}

function minutesOf(time?: string | null): number | null {
  const normalized = normalizeInterviewTime(time || "");
  if (!normalized) return null;
  const [clock, suffix] = normalized.split(" ");
  const [h, m] = clock.split(":").map(Number);
  const isPm = suffix === "PM";
  return ((isPm ? (h % 12) + 12 : h % 12) * 60) + m;
}

function slotTime(app: AdminApplicationRow): number {
  const day = app.interview_date ? new Date(`${app.interview_date}T00:00:00`).getTime() : Number.MAX_SAFE_INTEGER;
  return day + (minutesOf(app.interview_time) ?? 12 * 60) * 60000;
}

function isPastSlot(app: AdminApplicationRow): boolean {
  return slotTime(app) < Date.now();
}

function formatDay(iso?: string | null): string {
  if (!iso) return "Date to be set";
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
}

function statusLabel(status?: string | null): string {
  switch (status) {
    case "hired":
      return "Hired";
    case "rejected":
      return "Rejected";
    case "shortlisted":
      return "Shortlisted";
    case "new":
      return "New";
    default:
      return status || "Application";
  }
}

type Wave = {
  key: string;
  tag: string | null;
  apps: AdminApplicationRow[];
  date: string | null;
  time: string | null;
  site: string | null;
  address: string | null;
  capacity: number | null;
  mixedSlot: boolean;
  past: boolean;
};

function buildWaves(apps: AdminApplicationRow[]): Wave[] {
  const groups = new Map<string, AdminApplicationRow[]>();
  for (const app of apps) {
    const key = app.wave_tag?.trim() || NO_WAVE;
    const list = groups.get(key) ?? [];
    list.push(app);
    groups.set(key, list);
  }

  const waves: Wave[] = [];
  for (const [key, list] of groups) {
    const sorted = [...list].sort((a, b) => slotTime(a) - slotTime(b));
    const first = sorted[0];
    const slots = new Set(sorted.map((a) => `${a.interview_date}|${a.interview_time}`));
    const capacities = sorted
      .map((a) => a.wave_capacity)
      .filter((c): c is number => typeof c === "number" && Number.isFinite(c));
    waves.push({
      key,
      tag: key === NO_WAVE ? null : key,
      apps: sorted,
      date: first?.interview_date ?? null,
      time: first?.interview_time ?? null,
      site: first?.interview_site ?? null,
      address: first?.interview_address ?? null,
      capacity: capacities.length ? Math.max(...capacities) : null,
      mixedSlot: slots.size > 1,
      past: sorted.every(isPastSlot),
    });
  }

  return waves.sort((a, b) => {
    if (a.past !== b.past) return a.past ? 1 : -1;
    const aKey = a.apps[0] ? slotTime(a.apps[0]) : 0;
    const bKey = b.apps[0] ? slotTime(b.apps[0]) : 0;
    return a.past ? bKey - aKey : aKey - bKey;
  });
}

function InterviewsPage() {
  const qc = useQueryClient();
  const [filterAttendance, setFilterAttendance] = useState<"all" | Attendance>("all");

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingExisting, setEditingExisting] = useState(false);
  const [appId, setAppId] = useState("");
  const [date, setDate] = useState(tomorrow());
  const [time, setTime] = useState("11:30 AM");
  const [hubIndex, setHubIndex] = useState(0);
  const [siteName, setSiteName] = useState(PRESET_HUBS[0].name);
  const [siteAddress, setSiteAddress] = useState(PRESET_HUBS[0].address);
  const [mapsLink, setMapsLink] = useState(PRESET_HUBS[0].mapsLink);
  const [busPoint, setBusPoint] = useState(PRESET_HUBS[0].busPoint);
  const [busTime, setBusTime] = useState(PRESET_HUBS[0].busTime);
  const [notes, setNotes] = useState("");
  const [waveTag, setWaveTag] = useState("");
  const [capacity, setCapacity] = useState("");
  const [overCapacityOk, setOverCapacityOk] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Wave + slot actions
  const [capacityDraft, setCapacityDraft] = useState<{ key: string; value: string } | null>(null);
  const [confirmWaveDelete, setConfirmWaveDelete] = useState<string | null>(null);
  const [confirmSlotDelete, setConfirmSlotDelete] = useState<string | null>(null);

  const appsQuery = useQuery({
    queryKey: ["admin", "applications"],
    queryFn: () => adminListApplications({ data: {} }),
  });

  const refresh = () => qc.invalidateQueries({ queryKey: ["admin", "applications"] });

  const scheduleMutation = useMutation({
    mutationFn: adminScheduleInterview,
    onError: (err) => {
      const message = err instanceof Error ? err.message : "The interview could not be saved.";
      setFormError(message);
      toast.error(message);
    },
  });

  const attendanceMutation = useMutation({
    mutationFn: adminUpdateInterviewAttendance,
    onSuccess: () => {
      refresh();
      toast.success("Attendance updated.");
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Attendance was not updated."),
  });

  const clearSlotMutation = useMutation({
    mutationFn: adminClearInterview,
    onSuccess: () => {
      refresh();
      setConfirmSlotDelete(null);
      toast.success("Interview slot removed. The candidate is back in the queue.");
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "The slot was not removed."),
  });

  const clearWaveMutation = useMutation({
    mutationFn: adminClearWave,
    onSuccess: (result) => {
      refresh();
      setConfirmWaveDelete(null);
      toast.success(`Wave deleted. ${result.count} ${result.count === 1 ? "candidate" : "candidates"} returned to the queue.`);
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "The wave was not deleted."),
  });

  const capacityMutation = useMutation({
    mutationFn: adminSetWaveCapacity,
    onSuccess: () => {
      refresh();
      setCapacityDraft(null);
      toast.success("Wave capacity saved.");
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "The capacity was not saved."),
  });

  const allApps = appsQuery.data ?? [];
  const ready = useMemo(
    () => allApps.filter((a) => (a.status === "shortlisted" || a.status === "new") && !a.interview_date),
    [allApps],
  );
  const scheduled = useMemo(() => allApps.filter((a) => Boolean(a.interview_date)), [allApps]);
  const waves = useMemo(() => buildWaves(scheduled), [scheduled]);

  const upcomingCount = scheduled.filter((a) => !isPastSlot(a)).length;
  const confirmedCount = scheduled.filter((a) => a.interview_attendance === "confirmed").length;
  const attendedCount = scheduled.filter((a) => a.interview_attendance === "attended").length;
  const rescheduleCount = scheduled.filter((a) => a.interview_attendance === "reschedule_requested").length;

  const filteredWaves = useMemo(() => {
    if (filterAttendance === "all") return waves;
    return waves
      .map((wave) => ({ ...wave, apps: wave.apps.filter((a) => (a.interview_attendance || "pending") === filterAttendance) }))
      .filter((wave) => wave.apps.length > 0);
  }, [waves, filterAttendance]);

  const selectedApp = allApps.find((a) => a.id === appId) ?? null;
  const selectedWave = waveTag.trim() ? waves.find((w) => w.tag === waveTag.trim()) ?? null : null;
  const selectedWaveCount = selectedWave
    ? selectedWave.apps.filter((a) => a.id !== appId).length
    : 0;
  const wouldExceedCapacity =
    Boolean(selectedWave?.capacity) && selectedWaveCount + 1 > Number(selectedWave?.capacity);

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setModalOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalOpen]);

  function resetForm() {
    setAppId("");
    setDate(tomorrow());
    setTime("11:30 AM");
    setHubIndex(0);
    setSiteName(PRESET_HUBS[0].name);
    setSiteAddress(PRESET_HUBS[0].address);
    setMapsLink(PRESET_HUBS[0].mapsLink);
    setBusPoint(PRESET_HUBS[0].busPoint);
    setBusTime(PRESET_HUBS[0].busTime);
    setNotes("");
    setWaveTag("");
    setCapacity("");
    setOverCapacityOk(false);
    setFormError(null);
    setEditingExisting(false);
  }

  function suggestWaveTag(app: AdminApplicationRow | null): string {
    const company = (app?.offer?.company || "Client").split(" ")[0];
    const month = new Date().toLocaleDateString("en-GB", { month: "short" }).replace(".", "");
    return `Wave-${month}-${company}`;
  }

  function openForCandidate(app: AdminApplicationRow) {
    resetForm();
    setAppId(app.id);
    setEditingExisting(Boolean(app.interview_date));
    if (app.interview_date) {
      setDate(app.interview_date);
      setTime(app.interview_time || "11:30 AM");
      const hubIdx = PRESET_HUBS.findIndex((h) => h.name === app.interview_site);
      if (hubIdx >= 0) {
        setHubIndex(hubIdx);
        setSiteName(PRESET_HUBS[hubIdx].name);
        setSiteAddress(PRESET_HUBS[hubIdx].address);
        setMapsLink(PRESET_HUBS[hubIdx].mapsLink);
        setBusPoint(PRESET_HUBS[hubIdx].busPoint);
        setBusTime(PRESET_HUBS[hubIdx].busTime);
      } else if (app.interview_site) {
        // A hub saved before the presets changed keeps its own name and address
        // instead of being silently rewritten to the first preset.
        setHubIndex(-1);
        setSiteName(app.interview_site);
        setSiteAddress(app.interview_address || "");
        setMapsLink(app.interview_maps_link || "");
        setBusPoint(app.interview_bus_point || "");
        setBusTime(app.interview_bus_time || "");
      }
      setWaveTag(app.wave_tag || "");
      setCapacity(app.wave_capacity ? String(app.wave_capacity) : "");
    } else {
      setWaveTag(app.wave_tag || suggestWaveTag(app));
    }
    setModalOpen(true);
  }

  function openForWave(wave: Wave) {
    resetForm();
    setWaveTag(wave.tag || "");
    setDate(wave.date || tomorrow());
    setTime(wave.time || "11:30 AM");
    const hubIdx = PRESET_HUBS.findIndex((h) => h.name === wave.site);
    if (hubIdx >= 0) {
      setHubIndex(hubIdx);
      setSiteName(PRESET_HUBS[hubIdx].name);
      setSiteAddress(PRESET_HUBS[hubIdx].address);
      setMapsLink(PRESET_HUBS[hubIdx].mapsLink);
      setBusPoint(PRESET_HUBS[hubIdx].busPoint);
      setBusTime(PRESET_HUBS[hubIdx].busTime);
    } else if (wave.site) {
      setHubIndex(-1);
      setSiteName(wave.site);
      setSiteAddress(wave.address || "");
    }
    setCapacity(wave.capacity ? String(wave.capacity) : "");
    setModalOpen(true);
  }

  function handleHubSelect(index: number) {
    setHubIndex(index);
    const hub = PRESET_HUBS[index];
    setSiteName(hub.name);
    setSiteAddress(hub.address);
    setMapsLink(hub.mapsLink);
    setBusPoint(hub.busPoint);
    setBusTime(hub.busTime);
  }

  function handleScheduleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setFormError(null);

    if (!appId) {
      setFormError("Choose the candidate this slot is for.");
      return;
    }
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setFormError("Pick the interview date.");
      return;
    }
    if (date < localToday()) {
      setFormError("That date has already passed. Pick today or a later day.");
      return;
    }
    const normalizedTime = normalizeInterviewTime(time);
    if (!normalizedTime) {
      setFormError("Write the time like 11:30 AM.");
      return;
    }
    if (date === localToday()) {
      const now = new Date();
      if ((minutesOf(normalizedTime) ?? 0) <= now.getHours() * 60 + now.getMinutes()) {
        setFormError("That time has already passed today. Pick a later time.");
        return;
      }
    }
    if (!siteName.trim()) {
      setFormError("Pick the hub the interview happens at.");
      return;
    }
    const capacityValue = capacity.trim() ? Number(capacity.trim()) : null;
    if (capacityValue != null && (!Number.isFinite(capacityValue) || capacityValue < 1)) {
      setFormError("Capacity is a whole number of candidates, 1 or more.");
      return;
    }
    if (wouldExceedCapacity && !overCapacityOk) {
      setFormError(
        `This wave already holds ${selectedWaveCount} of ${selectedWave?.capacity}. Tick the box to book over capacity.`,
      );
      return;
    }

    const candidateName = selectedApp?.full_name ?? "The candidate";
    scheduleMutation.mutate(
      {
        data: {
          id: appId,
          interview_date: date,
          interview_time: normalizedTime,
          interview_site: siteName.trim(),
          interview_address: siteAddress.trim() || null,
          interview_maps_link: mapsLink.trim() || null,
          interview_bus_point: busPoint.trim() || null,
          interview_bus_time: busTime.trim() || null,
          interview_notes: notes.trim() || null,
          wave_tag: waveTag.trim() || null,
          wave_capacity: capacityValue,
        },
      },
      {
        onSuccess: (result) => {
          refresh();
          setModalOpen(false);
          resetForm();
          const where = `${formatDay(date)} at ${normalizedTime} · ${siteName.trim()}`;
          const wavePart = result.waveTag ? ` · ${result.waveTag}` : "";
          toast.success(`${editingExisting ? "Interview moved" : "Interview booked"}: ${candidateName} — ${where}${wavePart}`);
          if (!result.capacitySaved) {
            toast.warning("The interview is saved, but the wave capacity needs the wave_capacity migration before it can be stored.");
          }
        },
      },
    );
  }

  function getGoogleCalendarUrl(app: AdminApplicationRow) {
    const start = slotTime(app);
    const pad = (n: number) => String(n).padStart(2, "0");
    const fmt = (ms: number) => {
      const d = new Date(ms);
      return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
    };
    const title = encodeURIComponent(`Interview: ${app.full_name} — ${app.offer?.title || "Role"}`);
    const details = encodeURIComponent(
      `Candidate: ${app.full_name}\nPhone: ${app.phone || "not given"}\nRole: ${app.offer?.title} @ ${app.offer?.company}\nHub: ${app.interview_site || "to be set"}\nAddress: ${app.interview_address || "to be set"}\nBus: ${app.interview_bus_point || "none"}\nCandidate pass: ${siteUrl(dossierShortPath(app.id, app.dossier_access_code))}`,
    );
    const location = encodeURIComponent(app.interview_address || app.interview_site || "Cairo, Egypt");
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${fmt(start)}/${fmt(start + 3600000)}&details=${details}&location=${location}`;
  }

  function getWhatsAppInviteUrl(app: AdminApplicationRow) {
    const cleanPhone = (app.phone || "").replace(/[^0-9]/g, "");
    const dateFormatted = app.interview_date
      ? new Date(`${app.interview_date}T00:00:00`).toLocaleDateString("ar-EG", { weekday: "long", day: "numeric", month: "long" })
      : "الموعد المحدد";

    const msg =
      `أهلاً يا ${app.full_name.split(" ")[0]} 👋\n` +
      `معاك فريق توظيف QuickHire بخصوص تقديمك على وظيفة *${app.offer?.title || "الكول سنتر"}* في شركة *${app.offer?.company || "شركائنا"}*.\n\n` +
      `تم تحديد موعد المقابلة الشخصية:\n` +
      `📅 *اليوم:* ${dateFormatted}\n` +
      `⏰ *الساعة:* ${app.interview_time || "11:30 AM"}\n` +
      `🏢 *المكان:* ${app.interview_site || "المقر الرئيسي"}\n` +
      (app.interview_address ? `📍 *العنوان:* ${app.interview_address}\n` : "") +
      (app.interview_bus_point ? `🚌 *نقطة تحرك الباص المجاني:* ${app.interview_bus_point} (الساعة ${app.interview_bus_time || "صباحاً"})\n` : "") +
      `\n🔗 *تصريح الدخول واللوكيشن على الخريطة:* ${siteUrl(dossierShortPath(app.id, app.dossier_access_code))}\n\n` +
      `برجاء تأكيد الحضور بالرد على هذه الرسالة. بالتوفيق! 🚀`;

    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`;
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-8 bg-background text-foreground">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-bold text-primary font-mono mb-2">
            <CalendarDays className="size-3.5" /> INTERVIEW WAVES
          </div>
          <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-white">
            Interview waves
          </h1>
          <p className="mt-1 text-sm text-[#E4E4E7]/80 max-w-2xl">
            One wave is one interview day: a date, a time, a hub and the candidates booked into it. Every booking here
            is what the candidate sees on their pass and what the employer sees in their wave roster.
          </p>
        </div>

        <button
          onClick={() => {
            resetForm();
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground shadow-[0_0_12px_rgba(182,255,46,0.3)] hover:shadow-[0_0_20px_rgba(182,255,46,0.6)] hover:bg-[#c2ff47] transition-all cursor-pointer shrink-0"
        >
          <Plus className="size-4" /> Book an interview
        </button>
      </div>

      <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
        {[
          { label: "Upcoming slots", value: upcomingCount, icon: Calendar, tone: "text-white", hint: "Booked for today or later" },
          { label: "Confirmed", value: confirmedCount, icon: CheckCircle2, tone: "text-emerald-400", hint: "Candidate said they are coming" },
          { label: "Attended", value: attendedCount, icon: Sparkles, tone: "text-primary", hint: "Interview happened" },
          { label: "Waiting to be booked", value: ready.length, icon: AlertCircle, tone: "text-amber-400", hint: "Shortlisted, no slot yet" },
        ].map(({ label, value, icon: Icon, tone, hint }) => (
          <div key={label} className="rounded-2xl border border-white/[0.08] bg-surface-1 p-5 shadow-xl">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-xs font-semibold">{label}</span>
              <Icon className={cn("size-4", tone)} />
            </div>
            <div className={cn("font-display text-3xl font-extrabold", tone)}>{value}</div>
            <p className="text-[11px] text-muted-foreground mt-1">{hint}</p>
          </div>
        ))}
      </div>

      {rescheduleCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-500/40 bg-sky-500/10 px-5 py-3.5">
          <p className="text-sm font-semibold text-sky-100">
            {rescheduleCount === 1
              ? "1 candidate asked to move their interview."
              : `${rescheduleCount} candidates asked to move their interview.`}
          </p>
          <button
            onClick={() => setFilterAttendance("reschedule_requested")}
            className="rounded-lg border border-sky-400/50 bg-sky-500/20 px-3 py-1.5 text-xs font-bold text-sky-100 hover:bg-sky-500/30 cursor-pointer"
          >
            Show them
          </button>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-12 items-start">
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl border border-white/[0.08] bg-surface-1 shadow-2xl overflow-hidden">
            <div className="border-b border-white/[0.08] px-5 py-4">
              <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
                <Users className="size-4 text-primary" />
                Waiting to be booked
                <span className="rounded-full bg-primary/20 border border-primary/30 px-2 py-0.5 text-[11px] font-mono text-primary font-bold">
                  {ready.length}
                </span>
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">Shortlisted candidates with no interview slot yet</p>
            </div>

            <div className="divide-y divide-white/[0.06] max-h-[580px] overflow-y-auto">
              {appsQuery.isLoading ? (
                <div className="p-8 text-center text-sm text-muted-foreground flex items-center justify-center gap-2">
                  <Loader2 className="size-4 animate-spin text-primary" /> Loading candidates…
                </div>
              ) : ready.length === 0 ? (
                <div className="p-8 text-center text-sm text-muted-foreground space-y-2">
                  <CheckCircle2 className="size-8 mx-auto text-primary/40" />
                  <p className="text-white font-semibold">Everyone shortlisted has a slot.</p>
                  <p className="text-xs">New shortlists appear here as soon as the pipeline moves them.</p>
                </div>
              ) : (
                ready.map((candidate) => (
                  <div key={candidate.id} className="p-4 hover:bg-surface-2 transition-colors flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <Link
                          to="/admin/applicants/$id"
                          params={{ id: candidate.id }}
                          className="font-bold text-sm text-white truncate hover:text-primary hover:underline"
                        >
                          {candidate.full_name}
                        </Link>
                        {candidate.total_score != null && (
                          <span className="text-[10px] font-mono font-bold bg-primary/10 text-primary px-1.5 py-0.5 rounded border border-primary/20">
                            {candidate.total_score}/30
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#E4E4E7]/70 truncate mt-0.5">
                        {candidate.offer?.title || "Role not set"} · {candidate.offer?.company || "Hiring partner"}
                      </div>
                      <div className="text-[11px] text-muted-foreground mt-0.5 font-mono">
                        {candidate.phone || "No phone on file"}
                      </div>
                    </div>

                    <button
                      onClick={() => openForCandidate(candidate)}
                      className="shrink-0 rounded-lg bg-primary/15 border border-primary/30 px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary hover:text-primary-foreground transition-all cursor-pointer"
                    >
                      Book slot
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 space-y-4">
          <div className="rounded-2xl border border-white/[0.08] bg-surface-1 shadow-2xl overflow-hidden">
            <div className="border-b border-white/[0.08] px-6 py-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
                  Waves
                  <span className="rounded-full bg-surface-2 border border-white/10 px-2.5 py-0.5 text-xs font-mono text-zinc-300">
                    {filteredWaves.length}
                  </span>
                </h2>
                <p className="text-xs text-muted-foreground">Grouped by wave tag. A wave disappears when its last candidate is removed.</p>
              </div>

              <div className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-surface-2 p-1 text-xs">
                {(["all", ...ATTENDANCE_STATES] as const).map((state) => (
                  <button
                    key={state}
                    onClick={() => setFilterAttendance(state)}
                    className={cn(
                      "px-2.5 py-1 rounded-lg capitalize transition-colors font-medium cursor-pointer",
                      filterAttendance === state
                        ? "bg-primary text-primary-foreground font-bold shadow-sm"
                        : "text-zinc-400 hover:text-white",
                    )}
                  >
                    {state === "all" ? "All" : ATTENDANCE_LABELS[state]}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-white/[0.06]">
              {appsQuery.isLoading ? (
                <div className="p-10 text-center text-sm text-muted-foreground flex items-center justify-center gap-2">
                  <Loader2 className="size-4 animate-spin text-primary" /> Loading waves…
                </div>
              ) : filteredWaves.length === 0 ? (
                <div className="p-14 text-center space-y-3">
                  <Calendar className="size-10 mx-auto text-muted-foreground/30" />
                  <p className="font-semibold text-white">
                    {filterAttendance === "all"
                      ? "No interview is booked yet."
                      : filterAttendance === "reschedule_requested"
                        ? "No candidate has asked to move their interview."
                        : filterAttendance === "no_show"
                          ? "Nobody is marked as a no-show."
                          : `No interview is marked ${ATTENDANCE_LABELS[filterAttendance].toLowerCase()}.`}
                  </p>
                  <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                    Pick someone from “Waiting to be booked”, choose a date, a time and a hub, and their wave appears
                    here with the pass the candidate will see.
                  </p>
                </div>
              ) : (
                filteredWaves.map((wave) => {
                  const over = wave.capacity != null && wave.apps.length > wave.capacity;
                  const full = wave.capacity != null && wave.apps.length === wave.capacity;
                  return (
                    <section key={wave.key} className={cn("p-5 md:p-6 space-y-4", wave.past && "opacity-70")}>
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-md border border-violet-500/30 bg-violet-500/10 px-2 py-0.5 text-[11px] font-mono text-violet-300">
                              {wave.tag || "No wave tag"}
                            </span>
                            {wave.past && (
                              <span className="rounded-full border border-white/15 bg-surface-2 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                                Past
                              </span>
                            )}
                            {over && (
                              <span className="rounded-full border border-red-500/40 bg-red-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-red-300">
                                Over capacity
                              </span>
                            )}
                            {full && !over && (
                              <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                                Full
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                            <span className="inline-flex items-center gap-1.5 text-white font-semibold">
                              <Clock className="size-3.5 text-primary" />
                              {formatDay(wave.date)} at {wave.time || "time to be set"}
                            </span>
                            <span className="inline-flex items-center gap-1.5 text-[#E4E4E7]/80">
                              <MapPin className="size-3.5 text-amber-400" />
                              {wave.site || "Hub to be set"}
                            </span>
                          </div>
                          {wave.mixedSlot && (
                            <p className="text-[11px] text-amber-300">
                              These candidates are not all on the same date and time. Each row shows its own slot.
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full border border-white/10 bg-surface-2 px-2.5 py-1 text-xs font-semibold text-zinc-200">
                            {wave.apps.length}
                            {wave.capacity != null ? ` / ${wave.capacity}` : ""} booked
                          </span>

                          {capacityDraft?.key === wave.key ? (
                            <span className="inline-flex items-center gap-1">
                              <input
                                type="number"
                                min={1}
                                value={capacityDraft.value}
                                onChange={(e) => setCapacityDraft({ key: wave.key, value: e.target.value })}
                                className="w-20 rounded-lg border border-white/15 bg-surface-2 px-2 py-1 text-xs text-white outline-none focus:border-primary/70"
                                aria-label="Wave capacity"
                              />
                              <button
                                onClick={() => {
                                  const value = capacityDraft.value.trim();
                                  capacityMutation.mutate({
                                    data: { waveTag: wave.tag || "", capacity: value ? Number(value) : null },
                                  });
                                }}
                                disabled={capacityMutation.isPending}
                                className="rounded-lg border border-primary/40 bg-primary/15 px-2 py-1 text-xs font-bold text-primary hover:bg-primary hover:text-primary-foreground disabled:opacity-60"
                              >
                                {capacityMutation.isPending ? "Saving…" : "Save"}
                              </button>
                              <button
                                onClick={() => setCapacityDraft(null)}
                                className="rounded-lg border border-white/10 px-2 py-1 text-xs text-zinc-300 hover:bg-surface-3"
                              >
                                Cancel
                              </button>
                            </span>
                          ) : (
                            <button
                              onClick={() => setCapacityDraft({ key: wave.key, value: wave.capacity ? String(wave.capacity) : "" })}
                              disabled={!wave.tag}
                              title={wave.tag ? "Set how many candidates this wave can take" : "Give the wave a tag first"}
                              className="rounded-lg border border-white/10 bg-surface-2 px-2.5 py-1 text-xs font-semibold text-zinc-300 hover:text-white disabled:opacity-40"
                            >
                              {wave.capacity != null ? "Change capacity" : "Set capacity"}
                            </button>
                          )}

                          <button
                            onClick={() => openForWave(wave)}
                            className="rounded-lg border border-white/10 bg-surface-2 px-2.5 py-1 text-xs font-semibold text-zinc-300 hover:text-white"
                          >
                            Add candidate
                          </button>

                          {confirmWaveDelete === wave.key ? (
                            <span className="inline-flex items-center gap-1.5">
                              <span className="text-[11px] text-zinc-400">Delete this wave and unbook {wave.apps.length}?</span>
                              <button
                                onClick={() => clearWaveMutation.mutate({ data: { waveTag: wave.tag || "" } })}
                                disabled={clearWaveMutation.isPending || !wave.tag}
                                className="rounded-lg border border-red-500/40 bg-red-500/10 px-2 py-1 text-xs font-bold text-red-300 hover:bg-red-500/20 disabled:opacity-60"
                              >
                                {clearWaveMutation.isPending ? "Deleting…" : "Delete"}
                              </button>
                              <button
                                onClick={() => setConfirmWaveDelete(null)}
                                className="rounded-lg border border-white/10 px-2 py-1 text-xs text-zinc-300 hover:bg-surface-3"
                              >
                                Keep
                              </button>
                            </span>
                          ) : (
                            <button
                              onClick={() => setConfirmWaveDelete(wave.key)}
                              disabled={!wave.tag}
                              title={wave.tag ? "Delete the wave" : "An untagged group has no wave to delete"}
                              className="rounded-lg border border-white/10 bg-surface-2 px-2.5 py-1 text-xs font-semibold text-zinc-300 hover:text-red-300 disabled:opacity-40"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="space-y-2">
                        {wave.apps.map((app) => {
                          const attendance = (app.interview_attendance || "pending") as Attendance;
                          const hasPhone = Boolean((app.phone || "").replace(/[^0-9]/g, ""));
                          return (
                            <div key={app.id} className="rounded-xl border border-white/[0.08] bg-surface-2/60 p-3.5 space-y-2.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2 min-w-0">
                                  <Link
                                    to="/admin/applicants/$id"
                                    params={{ id: app.id }}
                                    className="font-bold text-sm text-white hover:text-primary hover:underline truncate"
                                  >
                                    {app.full_name}
                                  </Link>
                                  <span
                                    className={cn(
                                      "rounded-full px-2 py-0.5 text-[10px] font-bold border capitalize",
                                      attendance === "attended"
                                        ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-400"
                                        : attendance === "confirmed"
                                          ? "border-primary/40 bg-primary/10 text-primary"
                                          : attendance === "reschedule_requested"
                                            ? "border-sky-500/40 bg-sky-500/15 text-sky-300"
                                            : attendance === "no_show"
                                              ? "border-red-500/30 bg-red-500/15 text-red-400"
                                              : "border-amber-500/30 bg-amber-500/15 text-amber-300",
                                    )}
                                  >
                                    {ATTENDANCE_LABELS[attendance]}
                                  </span>
                                  <span className="text-[10px] uppercase tracking-wider text-zinc-500">
                                    {statusLabel(app.status)}
                                  </span>
                                </div>

                                <div className="flex flex-wrap items-center gap-1">
                                  {ATTENDANCE_STATES.map((state) => (
                                    <button
                                      key={state}
                                      onClick={() => attendanceMutation.mutate({ data: { id: app.id, attendance: state } })}
                                      disabled={attendanceMutation.isPending}
                                      className={cn(
                                        "px-2 py-0.5 rounded-md text-[11px] font-semibold border transition-all cursor-pointer disabled:opacity-60",
                                        attendance === state
                                          ? "bg-primary text-primary-foreground border-primary"
                                          : "border-white/10 bg-surface-1 text-zinc-400 hover:text-white",
                                      )}
                                    >
                                      {ATTENDANCE_LABELS[state]}
                                    </button>
                                  ))}
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-zinc-400">
                                <span className="inline-flex items-center gap-1.5">
                                  <Clock className="size-3 text-primary" />
                                  {formatDay(app.interview_date)} at {app.interview_time || "time to be set"}
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                  <MapPin className="size-3 text-amber-400" />
                                  {app.interview_site || "Hub to be set"}
                                </span>
                                {app.interview_bus_point && (
                                  <span className="inline-flex items-center gap-1.5">
                                    <Bus className="size-3 text-blue-400" />
                                    Bus: {app.interview_bus_point} {app.interview_bus_time ? `(${app.interview_bus_time})` : ""}
                                  </span>
                                )}
                                {app.interview_address && (
                                  <span className="inline-flex items-center gap-1.5 truncate max-w-full">
                                    <Navigation className="size-3 text-zinc-500" />
                                    {app.interview_address}
                                  </span>
                                )}
                                {app.interview_maps_link && (
                                  <a
                                    href={app.interview_maps_link}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary/80 hover:text-primary"
                                  >
                                    <MapPin className="size-3" /> Map
                                  </a>
                                )}
                                {app.interview_notes && (
                                  <span className="inline-flex basis-full items-start gap-1.5 text-[11px] text-zinc-300">
                                    <StickyNote className="mt-px size-3 shrink-0 text-primary/70" />
                                    {app.interview_notes}
                                  </span>
                                )}
                                <span className="font-mono">{app.phone || "No phone on file"}</span>
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                {hasPhone ? (
                                  <a
                                    href={getWhatsAppInviteUrl(app)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#25D366] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#20ba59] transition-all"
                                  >
                                    <MessageCircle className="size-3.5" /> WhatsApp pass
                                  </a>
                                ) : (
                                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-amber-300">
                                    <AlertCircle className="size-3.5" /> No phone: cannot send the pass
                                  </span>
                                )}

                                <a
                                  href={getGoogleCalendarUrl(app)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-surface-1 px-2.5 py-1.5 text-[11px] font-medium text-zinc-200 hover:bg-surface-3"
                                >
                                  <Calendar className="size-3.5 text-primary" /> Calendar
                                </a>

                                <Link
                                  to="/c/$id"
                                  params={{ id: app.id }}
                                  target="_blank"
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-surface-1 px-2.5 py-1.5 text-[11px] font-medium text-zinc-300 hover:text-white hover:bg-surface-3"
                                >
                                  <ExternalLink className="size-3" /> Candidate pass
                                </Link>

                                {app.wave_tag && (
                                  <Link
                                    to="/wave/$waveTag"
                                    params={{ waveTag: app.wave_tag }}
                                    target="_blank"
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-violet-500/20 bg-violet-500/10 px-2.5 py-1.5 text-[11px] font-medium text-violet-300 hover:bg-violet-500/20"
                                  >
                                    <Link2 className="size-3" /> Wave roster
                                  </Link>
                                )}

                                <button
                                  onClick={() => openForCandidate(app)}
                                  className="rounded-lg border border-white/10 bg-surface-1 px-2.5 py-1.5 text-[11px] font-semibold text-zinc-300 hover:text-white hover:bg-surface-3"
                                >
                                  Edit slot
                                </button>

                                {confirmSlotDelete === app.id ? (
                                  <span className="inline-flex items-center gap-1.5">
                                    <span className="text-[11px] text-zinc-400">Remove this slot?</span>
                                    <button
                                      onClick={() => clearSlotMutation.mutate({ data: { id: app.id } })}
                                      disabled={clearSlotMutation.isPending}
                                      className="rounded-lg border border-red-500/40 bg-red-500/10 px-2 py-1 text-[11px] font-bold text-red-300 hover:bg-red-500/20 disabled:opacity-60"
                                    >
                                      {clearSlotMutation.isPending ? "Removing…" : "Remove"}
                                    </button>
                                    <button
                                      onClick={() => setConfirmSlotDelete(null)}
                                      className="rounded-lg border border-white/10 px-2 py-1 text-[11px] text-zinc-300 hover:bg-surface-3"
                                    >
                                      Keep
                                    </button>
                                  </span>
                                ) : (
                                  <button
                                    onClick={() => setConfirmSlotDelete(app.id)}
                                    className="rounded-lg border border-white/10 bg-surface-1 px-2.5 py-1.5 text-[11px] font-semibold text-zinc-300 hover:text-red-300"
                                  >
                                    Remove slot
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 backdrop-blur-md p-4 sm:items-center">
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl border border-white/15 bg-surface-1 p-6 md:p-8 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <h3 className="font-display text-xl font-bold text-white">
                  {editingExisting ? "Move this interview" : "Book an interview"}
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {editingExisting
                    ? "The candidate keeps their attendance state; only the slot changes."
                    : "The date, time and hub become the candidate's pass and the employer's wave."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-muted-foreground hover:text-white cursor-pointer"
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleScheduleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5" htmlFor="candidate">
                  Candidate <span className="text-primary">*</span>
                </label>
                <select
                  id="candidate"
                  required
                  value={appId}
                  onChange={(e) => {
                    setAppId(e.target.value);
                    const found = allApps.find((a) => a.id === e.target.value) ?? null;
                    if (found) {
                      if (found.wave_tag && !waveTag) setWaveTag(found.wave_tag);
                      if (found.interview_date) {
                        setDate(found.interview_date);
                        setTime(found.interview_time || "11:30 AM");
                      }
                    }
                  }}
                  className="w-full rounded-xl border border-white/10 bg-surface-2 px-4 py-3 text-sm text-white outline-none focus:border-primary/80 focus:ring-2 focus:ring-primary/40"
                >
                  <option value="">— Choose a candidate —</option>
                  {ready.length > 0 && (
                    <optgroup label="Waiting to be booked">
                      {ready.map((a) => (
                        <option key={a.id} value={a.id} className="bg-surface-1">
                          {a.full_name} — {a.offer?.title || "Role"} ({a.phone || "no phone"})
                        </option>
                      ))}
                    </optgroup>
                  )}
                  {scheduled.length > 0 && (
                    <optgroup label="Already booked (picking one moves their slot)">
                      {scheduled.map((a) => (
                        <option key={a.id} value={a.id} className="bg-surface-1">
                          {a.full_name} — {formatDay(a.interview_date)} {a.interview_time} · {statusLabel(a.status)}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  {allApps.filter((a) => a.status === "hired" || a.status === "rejected").length > 0 && (
                    <optgroup label="Hired or rejected (status will not change)">
                      {allApps
                        .filter((a) => a.status === "hired" || a.status === "rejected")
                        .map((a) => (
                          <option key={a.id} value={a.id} className="bg-surface-1">
                            {a.full_name} — {statusLabel(a.status)} · {a.offer?.title || "Role"}
                          </option>
                        ))}
                    </optgroup>
                  )}
                </select>
                {selectedApp && (selectedApp.status === "hired" || selectedApp.status === "rejected") && (
                  <p className="mt-1.5 text-[11px] text-amber-300">
                    {selectedApp.full_name} is marked {statusLabel(selectedApp.status)}. Booking a slot will not move
                    them back into the shortlist.
                  </p>
                )}
                {selectedApp?.interview_date && (
                  <p className="mt-1.5 text-[11px] text-zinc-400">
                    Currently booked {formatDay(selectedApp.interview_date)} at {selectedApp.interview_time} ·{" "}
                    {selectedApp.interview_site || "no hub"}. Saving moves this interview.
                  </p>
                )}
                {selectedApp?.interview_attendance === "reschedule_requested" && (
                  <p className="mt-1.5 text-[11px] text-sky-300">
                    {selectedApp.full_name} asked to move this interview. Saving a new slot clears the request.
                  </p>
                )}
                {selectedApp && !selectedApp.phone && (
                  <p className="mt-1.5 text-[11px] text-amber-300">
                    No phone on file: the booking is saved, but the pass cannot be sent until a number is added.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5" htmlFor="date">
                    Date <span className="text-primary">*</span>
                  </label>
                  <input
                    id="date"
                    type="date"
                    required
                    min={localToday()}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-surface-2 px-4 py-2.5 text-sm text-white outline-none focus:border-primary/80 focus:ring-2 focus:ring-primary/40"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5" htmlFor="time">
                    Time <span className="text-primary">*</span>
                  </label>
                  <input
                    id="time"
                    type="text"
                    required
                    placeholder="11:30 AM"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-surface-2 px-4 py-2.5 text-sm text-white outline-none focus:border-primary/80 focus:ring-2 focus:ring-primary/40"
                  />
                  <p className="mt-1 text-[11px] text-muted-foreground">Morning or evening: 11:30 AM, 2:00 PM.</p>
                </div>
              </div>

              <div>
                <span className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                  Hub <span className="text-primary">*</span>
                </span>
                <div className="grid grid-cols-1 gap-2">
                  {PRESET_HUBS.map((hub, index) => (
                    <button
                      type="button"
                      key={hub.name}
                      onClick={() => handleHubSelect(index)}
                      className={cn(
                        "text-left p-2.5 rounded-xl border text-xs transition-all flex items-center justify-between gap-2",
                        hubIndex === index
                          ? "border-primary bg-primary/10 text-white font-semibold"
                          : "border-white/10 bg-surface-2 text-zinc-400 hover:text-white hover:bg-surface-3",
                      )}
                    >
                      <span className="min-w-0">
                        <span className="font-bold text-white block truncate">{hub.name}</span>
                        <span className="text-[11px] text-muted-foreground block truncate">{hub.address}</span>
                      </span>
                      {hubIndex === index && <Check className="size-4 text-primary shrink-0" />}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5" htmlFor="wave">
                    Wave tag
                  </label>
                  <input
                    id="wave"
                    type="text"
                    placeholder="Wave-Dec-Concentrix"
                    value={waveTag}
                    onChange={(e) => setWaveTag(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-surface-2 px-4 py-2.5 text-sm text-white font-mono outline-none focus:border-primary/80 focus:ring-2 focus:ring-primary/40"
                  />
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Candidates with the same tag form one wave for the employer.
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5" htmlFor="capacity">
                    Wave capacity
                  </label>
                  <input
                    id="capacity"
                    type="number"
                    min={1}
                    placeholder="e.g. 12"
                    value={capacity}
                    onChange={(e) => setCapacity(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-surface-2 px-4 py-2.5 text-sm text-white outline-none focus:border-primary/80 focus:ring-2 focus:ring-primary/40"
                  />
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {selectedWave?.capacity
                      ? `This wave holds ${selectedWaveCount} of ${selectedWave.capacity}.`
                      : "How many candidates the hub can take that day."}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5" htmlFor="bus">
                    Bus pickup (optional)
                  </label>
                  <input
                    id="bus"
                    type="text"
                    placeholder="Lebanon Square"
                    value={busPoint}
                    onChange={(e) => setBusPoint(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-surface-2 px-4 py-2.5 text-sm text-white outline-none focus:border-primary/80 focus:ring-2 focus:ring-primary/40"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5" htmlFor="notes">
                    Note for the team (optional)
                  </label>
                  <input
                    id="notes"
                    type="text"
                    placeholder="Second floor, ask for HR"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-surface-2 px-4 py-2.5 text-sm text-white outline-none focus:border-primary/80 focus:ring-2 focus:ring-primary/40"
                  />
                </div>
              </div>

              {wouldExceedCapacity && (
                <label className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2.5 text-[11px] text-amber-200">
                  <input
                    type="checkbox"
                    checked={overCapacityOk}
                    onChange={(e) => setOverCapacityOk(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    This wave is at {selectedWaveCount} of {selectedWave?.capacity}. Booking one more goes over the
                    capacity the hub agreed to.
                  </span>
                </label>
              )}

              {formError && (
                <p className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                  {formError}
                </p>
              )}

              <div className="flex flex-col sm:flex-row items-stretch gap-3 pt-4 border-t border-white/10">
                <button
                  type="submit"
                  disabled={scheduleMutation.isPending}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground shadow-[0_0_12px_rgba(182,255,46,0.3)] hover:shadow-[0_0_20px_rgba(182,255,46,0.6)] hover:bg-[#c2ff47] transition-all cursor-pointer disabled:opacity-60"
                >
                  {scheduleMutation.isPending ? <Loader2 className="size-4 animate-spin" /> : <Calendar className="size-4" />}
                  <span>{editingExisting ? "Save changes" : "Save and confirm"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-white/10 bg-surface-2 px-5 py-3 text-sm font-semibold text-zinc-300 hover:text-white hover:bg-surface-3 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
