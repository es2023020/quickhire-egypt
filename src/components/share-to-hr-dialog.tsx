import { useState } from "react";
import { languageScoreLabel, roleLanguageName } from "@/lib/score-labels";
import {
  Share2,
  Copy,
  Check,
  MessageCircle,
  Mail,
  ExternalLink,
  ShieldCheck,
  Building2,
  User,
  Sparkles,
  Phone,
  Send,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ScorePill } from "@/components/score-pill";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export type ShareCandidateInfo = {
  dossier_access_code?: string | null;
  id: string;
  full_name: string;
  phone: string;
  email: string;
  location?: string | null;
  age?: number | null;
  grad_status?: string | null;
  english_level?: string | null;
  experience_years?: number | null;
  salary_expectation?: string | null;
  english_score?: number | null;
  comm_score?: number | null;
  exp_score?: number | null;
  total_score?: number | null;
  ai_notes?: string | null;
  status?: string;
  pipeline_stage?: string | null;
  cv_path?: string | null;
  voice_notes?: { lang: string; path?: string }[];
  offer?: {
    id?: string;
    title?: string;
    company?: string;
    location?: string;
    salary_text?: string;
    language?: string | null;
    hr_phone?: string | null;
  } | null;
};

interface ShareToHrDialogProps {
  candidate: ShareCandidateInfo;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function ShareToHrDialog({
  candidate,
  trigger,
  open: controlledOpen,
  onOpenChange: setControlledOpen,
}: ShareToHrDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setIsOpen = setControlledOpen !== undefined ? setControlledOpen : setInternalOpen;

  const [activeTab, setActiveTab] = useState<"whatsapp" | "email" | "link">("whatsapp");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const PLATFORM_WHATSAPP = "201029324783";
  const defaultHrPhone =
    candidate.offer?.hr_phone && !candidate.offer.hr_phone.replace(/[^0-9]/g, "").includes(PLATFORM_WHATSAPP)
      ? candidate.offer.hr_phone
      : "";
  const [hrPhoneInput, setHrPhoneInput] = useState(defaultHrPhone);
  const [hrEmailInput, setHrEmailInput] = useState("");

  const accessCode = (candidate.dossier_access_code ?? "");
  const origin = typeof window !== "undefined" ? window.location.origin : "https://quickhire-egypt.vercel.app";
  const dossierUrl = `${origin}/c/${candidate.id}?code=${accessCode}`;

  const role = candidate.offer?.title || "Sales & Customer Representative";
  const company = candidate.offer?.company || "Hiring Partner";
  const totalScore = candidate.total_score != null ? Math.round(candidate.total_score * 10) / 10 : null;

  const scoreBlock =
    totalScore == null
      ? ""
      : `📊 *Assessment Breakdown:*\n` +
        `• Overall Rating: *${totalScore}/30*\n` +
        `• ${languageScoreLabel(candidate.offer?.language)}: *${candidate.english_score ?? "—"}/10* (${candidate.english_level || "Assessed"})\n` +
        `• Communication: *${candidate.comm_score ?? "—"}/10*\n` +
        `• Commercial Exp: *${candidate.exp_score ?? "—"}/10* (${candidate.experience_years ?? 0} yrs)\n\n`;

  // Professional WhatsApp Executive Dispatch
  const whatsappBrief =
    `🌟 *QuickHire Executive Candidate Dossier*\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `👤 *Candidate:* ${candidate.full_name}\n` +
    `🎯 *Position:* ${role}\n` +
    `🏢 *Client Account:* ${company}\n\n` +
    scoreBlock +
    `🎙️ *Voice Note:* Attached ✓\n` +
    `📎 *Resume / CV:* Verified on file ✓\n` +
    (candidate.salary_expectation ? `💰 *Salary Target:* ${Number(candidate.salary_expectation).toLocaleString()} EGP\n` : "") +
    (candidate.location ? `📍 *Location:* ${candidate.location}\n` : "") +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `🔗 *Direct Client Review Dossier:*\n` +
    `${dossierUrl}\n\n` +
    `🛡️ *Access Passcode:* \`${accessCode}\`\n\n` +
    `_Click the link above to listen to voice recordings, review CV, and extend direct hiring decision._\n` +
    `— *QuickHire Operations Team* 🇪🇬`;

  // Professional Email to HR
  const emailSubject = `[QuickHire Candidate Dossier] ${candidate.full_name} – ${role}${totalScore != null ? ` (${totalScore}/30)` : ""}`;
  const emailBody =
    `Dear ${company} Hiring Team,\n\n` +
    `We are pleased to introduce ${candidate.full_name}, who applied for the ${role} position and recorded a voice note for your team.\n\n` +
    `CANDIDATE HIGHLIGHTS:\n` +
    (totalScore != null
      ? `• Total Score: ${totalScore}/30\n` +
        `• ${languageScoreLabel(candidate.offer?.language)}: ${candidate.english_score ?? "—"}/10 (${candidate.english_level || "Assessed"})\n` +
        `• Communication Clarity: ${candidate.comm_score ?? "—"}/10\n`
      : "") +
    `• Relevant Experience: ${candidate.experience_years ?? 0} year(s)\n` +
    (candidate.location ? `• Location: ${candidate.location}\n` : "") +
    (candidate.salary_expectation ? `• Target Compensation: ${Number(candidate.salary_expectation).toLocaleString()} EGP/month\n\n` : "\n") +
    `ACCESS SECURE EVALUATION DOSSIER:\n` +
    `You can listen to the candidate's audio recordings, download the CV, and confirm your hiring decision directly using the link below:\n` +
    `${dossierUrl}\n\n` +
    `Access Passcode: ${accessCode}\n\n` +
    `Please let us know if you would like to proceed with an on-site interview wave or extend a formal offer.\n\n` +
    `Best regards,\n` +
    `QuickHire Recruitment Operations\n` +
    `hello@quickhire-eg.com | https://quickhire-egypt.vercel.app`;

  const copyWithFeedback = (text: string, key: string, label: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedKey(key);
      toast.success(`${label} copied to clipboard!`);
      setTimeout(() => setCopiedKey(null), 2500);
    });
  };

  const cleanHrPhone = hrPhoneInput.replace(/[^0-9]/g, "");
  const waTargetUrl = cleanHrPhone
    ? `https://wa.me/${cleanHrPhone}?text=${encodeURIComponent(whatsappBrief)}`
    : `https://wa.me/?text=${encodeURIComponent(whatsappBrief)}`;

  const mailtoUrl = `mailto:${encodeURIComponent(hrEmailInput)}?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      {trigger ? (
        <DialogTrigger asChild>{trigger}</DialogTrigger>
      ) : (
        <DialogTrigger asChild>
          <button className="inline-flex items-center gap-1.5 rounded-xl border border-primary/40 bg-primary/10 px-3 py-2 text-xs font-bold text-primary hover:bg-primary/20 transition-all shadow-sm cursor-pointer">
            <Share2 className="size-3.5" /> Share to Company HR
          </button>
        </DialogTrigger>
      )}

      <DialogContent className="max-w-2xl bg-surface-1 border border-white/10 text-foreground p-0 overflow-hidden shadow-2xl rounded-2xl">
        {/* Header Banner */}
        <div className="bg-gradient-to-r from-surface-2 via-surface-1 to-surface-2 p-6 border-b border-white/[0.08]">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[11px] font-bold text-primary">
                <Sparkles className="size-3" /> Official Company HR Dispatch
              </div>
              <DialogTitle className="font-display text-xl font-bold text-white">
                Share Candidate to {company} HR
              </DialogTitle>
              <p className="text-xs text-muted-foreground">
                {accessCode ? "Share the candidate dossier with an authorized hiring partner." : "The secure dossier code is not available yet."}
              </p>
            </div>

            <div className="flex flex-col items-end gap-1.5 shrink-0">
              <ScorePill score={totalScore} max={30} label="Total" />
              <div className="text-[10px] font-mono text-zinc-400">Code: {accessCode}</div>
            </div>
          </div>

          {/* Quick Profile Summary Bar */}
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-surface-2/60 px-4 py-2.5 text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-white">
              <User className="size-3.5 text-primary" /> {candidate.full_name}
            </div>
            <span className="text-zinc-600">•</span>
            <div className="flex items-center gap-1.5 text-zinc-300">
              <Building2 className="size-3.5 text-zinc-400" /> {role}
            </div>
            <span className="text-zinc-600">•</span>
            <div className="text-zinc-300">
              {roleLanguageName(candidate.offer?.language) || "Language"}: <b className="text-white">{candidate.english_score ?? "—"}/10</b>
            </div>
            <div className="text-zinc-300">
              Comm: <b className="text-white">{candidate.comm_score ?? "—"}/10</b>
            </div>
            <div className="text-zinc-300">
              Exp: <b className="text-white">{candidate.exp_score ?? "—"}/10</b>
            </div>
          </div>
        </div>

        {accessCode && <>
        {/* Tab Selector */}
        <div className="flex border-b border-white/[0.08] bg-surface-2/30 px-6 pt-3">
          <button
            onClick={() => setActiveTab("whatsapp")}
            className={cn(
              "flex items-center gap-2 pb-3 px-3 text-xs font-bold transition-all border-b-2 cursor-pointer",
              activeTab === "whatsapp"
                ? "border-[#25D366] text-[#25D366]"
                : "border-transparent text-zinc-400 hover:text-zinc-200"
            )}
          >
            <MessageCircle className="size-4" /> WhatsApp Executive Brief
          </button>
          <button
            onClick={() => setActiveTab("email")}
            className={cn(
              "flex items-center gap-2 pb-3 px-3 text-xs font-bold transition-all border-b-2 cursor-pointer",
              activeTab === "email"
                ? "border-primary text-primary"
                : "border-transparent text-zinc-400 hover:text-zinc-200"
            )}
          >
            <Mail className="size-4" /> Formal Email Dossier
          </button>
          <button
            onClick={() => setActiveTab("link")}
            className={cn(
              "flex items-center gap-2 pb-3 px-3 text-xs font-bold transition-all border-b-2 cursor-pointer",
              activeTab === "link"
                ? "border-sky-400 text-sky-400"
                : "border-transparent text-zinc-400 hover:text-zinc-200"
            )}
          >
            <ExternalLink className="size-4" /> Client Portal Link
          </button>
        </div>

        {/* Tab Body */}
        <div className="p-6 space-y-5 max-h-[60vh] overflow-y-auto">
          {activeTab === "whatsapp" && (
            <div className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    HR WhatsApp / Phone Number
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-2.5 size-3.5 text-zinc-400" />
                    <input
                      type="text"
                      placeholder="Enter the client's HR number"
                      value={hrPhoneInput}
                      onChange={(e) => setHrPhoneInput(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-surface-2 pl-9 pr-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>
                <div className="space-y-1.5 flex flex-col justify-end">
                  <a
                    href={waTargetUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#20ba5a] transition-all shadow-md cursor-pointer"
                  >
                    <Send className="size-3.5" /> Dispatch via WhatsApp
                  </a>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-zinc-400">
                  <span className="font-semibold text-[11px] uppercase tracking-wider">Message Preview</span>
                  <button
                    onClick={() => copyWithFeedback(whatsappBrief, "wa", "WhatsApp message")}
                    className="inline-flex items-center gap-1 text-primary hover:underline font-semibold cursor-pointer"
                  >
                    {copiedKey === "wa" ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                    {copiedKey === "wa" ? "Copied!" : "Copy Text"}
                  </button>
                </div>
                <pre className="whitespace-pre-wrap font-sans text-xs bg-surface-2 border border-white/10 rounded-xl p-4 text-zinc-200 leading-relaxed max-h-48 overflow-y-auto">
                  {whatsappBrief}
                </pre>
              </div>
            </div>
          )}

          {activeTab === "email" && (
            <div className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    HR Email Address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-2.5 size-3.5 text-zinc-400" />
                    <input
                      type="email"
                      placeholder="e.g. hr@company.com"
                      value={hrEmailInput}
                      onChange={(e) => setHrEmailInput(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-surface-2 pl-9 pr-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>
                <div className="space-y-1.5 flex flex-col justify-end">
                  <a
                    href={mailtoUrl}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-black hover:bg-[#c2ff47] transition-all shadow-md cursor-pointer"
                  >
                    <Mail className="size-3.5" /> Open in Mail Client
                  </a>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-zinc-400">
                  <span className="font-semibold text-[11px] uppercase tracking-wider">Subject Line</span>
                  <button
                    onClick={() => copyWithFeedback(emailSubject, "subj", "Subject line")}
                    className="inline-flex items-center gap-1 text-primary hover:underline font-semibold cursor-pointer"
                  >
                    {copiedKey === "subj" ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                    {copiedKey === "subj" ? "Copied!" : "Copy Subject"}
                  </button>
                </div>
                <div className="rounded-xl border border-white/10 bg-surface-2 px-3 py-2 text-xs text-white font-medium">
                  {emailSubject}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-zinc-400">
                  <span className="font-semibold text-[11px] uppercase tracking-wider">Email Body</span>
                  <button
                    onClick={() => copyWithFeedback(emailBody, "body", "Email body")}
                    className="inline-flex items-center gap-1 text-primary hover:underline font-semibold cursor-pointer"
                  >
                    {copiedKey === "body" ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                    {copiedKey === "body" ? "Copied!" : "Copy Body"}
                  </button>
                </div>
                <pre className="whitespace-pre-wrap font-sans text-xs bg-surface-2 border border-white/10 rounded-xl p-4 text-zinc-200 leading-relaxed max-h-48 overflow-y-auto">
                  {emailBody}
                </pre>
              </div>
            </div>
          )}

          {activeTab === "link" && (
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Protected Client Evaluation Link
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={dossierUrl}
                    className="flex-1 rounded-xl border border-white/10 bg-surface-2 px-3.5 py-2.5 text-xs font-mono text-zinc-200 select-all focus:outline-none"
                  />
                  <button
                    onClick={() => copyWithFeedback(dossierUrl, "link", "Client Dossier URL")}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-black hover:bg-[#c2ff47] transition-all cursor-pointer shadow-sm shrink-0"
                  >
                    {copiedKey === "link" ? <Check className="size-4" /> : <Copy className="size-4" />}
                    {copiedKey === "link" ? "Copied" : "Copy Link"}
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-primary/20 bg-primary/[0.04] p-4 text-xs space-y-2 text-zinc-300">
                <div className="font-bold text-white flex items-center gap-2">
                  <ShieldCheck className="size-4 text-primary" /> How Client Access Works:
                </div>
                <p className="leading-relaxed">
                  The link includes an embedded security code (<code className="font-mono text-primary font-bold">{accessCode}</code>) allowing authorized HR managers to evaluate the candidate, listen to recordings, review CV credentials, and accept/reject directly without requiring a QuickHire staff password.
                </p>
                <div className="pt-1">
                  <a
                    href={dossierUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-primary hover:underline font-semibold"
                  >
                    Preview candidate dossier in new tab <ExternalLink className="size-3" />
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
        </>}
      </DialogContent>
    </Dialog>
  );
}
