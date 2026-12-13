import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery, useQuery } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { CheckCircle2, Loader2, Upload, Info, MessageCircle, Mail, Sparkles, ArrowRight, Gift, Copy, Check, Share2, ShieldCheck, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { getOfferBySlug, listOffers } from "@/lib/offers.functions";
import { submitApplication } from "@/lib/applications.functions";
import { VoiceRecorder, type VoiceNoteMeta } from "@/components/voice-recorder";
import { AI_SCREENING_ENABLED } from "@/lib/ai-screening";
import { saveFile } from "@/lib/db";
import { LANGUAGE_BOUNTIES, buildCandidateReferralShareMessage, buildCandidateShareUrl } from "@/lib/referral-engine";
import { uploadCandidateAsset } from "@/lib/storage";
import { normalizeEgyptMobile } from "@/lib/phone";

const QUICKHIRE_WA = "201029324783";
const QUICKHIRE_EMAIL = "quickhireg@gmail.com";

const offerQO = (slug: string) =>
  queryOptions({
    queryKey: ["offer", slug],
    queryFn: () => getOfferBySlug({ data: { slug } }),
  });

export const Route = createFileRoute("/offers/$slug/apply")({
  loader: async ({ context, params }) => {
    const offer = await context.queryClient.ensureQueryData(offerQO(params.slug));
    if (!offer) throw notFound();
    return { offer };
  },
  notFoundComponent: () => (
    <div className="mx-auto max-w-xl px-6 py-20 text-center">
      <h1 className="font-display text-3xl font-bold">This role is closed or unavailable</h1>
      <p className="mt-3 text-muted-foreground">This listing is not accepting applications. You can still apply for other roles.</p>
      <Link to="/offers" className="mt-6 inline-block rounded-xl bg-primary px-5 py-3 font-semibold text-primary-foreground">Browse open roles</Link>
    </div>
  ),
  head: ({ loaderData }) => ({
    meta: [
      { title: loaderData ? `Apply — ${loaderData.offer.title}` : "Apply" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ApplyPage,
});

function fakePath(prefix: string, filename: string) {
  return `${prefix}/${Date.now()}-${filename}`;
}

const ROLE_SPECIFIC_QUESTIONS: Record<string, { label: string; type?: string; options?: string[] }[]> = {
  "Sales Representative": [
    { label: "Do you have your own vehicle or reliable transport?", options: ["Yes", "No"] },
    { label: "What is your typical monthly sales target (EGP)?", type: "text" },
    { label: "How many years in direct sales?" , type: "number" },
  ],
  "Cold Caller": [
    { label: "How many outbound calls can you handle per day?", type: "number" },
    { label: "Do you have experience with any CRM tools?", options: ["Yes – Salesforce", "Yes – HubSpot", "Yes – Other", "No"] },
  ],
  "SDR": [
    { label: "Experience with LinkedIn Sales Navigator?", options: ["Yes", "No", "Learning"] },
    { label: "Can you write cold outreach emails in English?", options: ["Yes – fluently", "Yes – with some help", "No"] },
  ],
  "Customer Service Representative": [
    { label: "Have you handled inbound support tickets before?", options: ["Yes", "No"] },
    { label: "What is your average handle time (AHT) in minutes?", type: "number" },
  ],
  "Call Center Agent": [
    { label: "Do you have a quiet home environment for remote work?", options: ["Yes", "No", "I prefer office"] },
    { label: "Are you comfortable with night/rotating shifts?", options: ["Yes", "Day shifts only", "Flexible"] },
  ],
  "Telemarketer": [
    { label: "Are you comfortable with rejection and high call volumes?", options: ["Yes", "I am building that skill"] },
  ],
  "Account Executive": [
    { label: "Largest deal you have closed (EGP)?", type: "text" },
    { label: "Do you have enterprise B2B experience?", options: ["Yes", "SMB only", "No"] },
  ],
  "Property Consultant": [
    { label: "Do you hold a real estate license or certification?", options: ["Yes", "No", "In progress"] },
    { label: "Which areas/developments are you most familiar with?", type: "text" },
  ],
  "Telesales": [
    { label: "Have you done telesales for financial products?", options: ["Yes", "No"] },
    { label: "Can you commit to a monthly sales quota?", options: ["Yes", "Need more details", "No"] },
  ],
  "Business Development Representative": [
    { label: "Do you have experience generating your own leads?", options: ["Yes", "Partially", "No"] },
    { label: "Comfortable working independently with minimal supervision?", options: ["Yes", "Prefer some guidance", "No"] },
  ],
};

function getRoleQuestions(category: string) {
  const key = Object.keys(ROLE_SPECIFIC_QUESTIONS).find(k =>
    category.toLowerCase().includes(k.toLowerCase()) || k.toLowerCase().includes(category.toLowerCase())
  );
  return key ? ROLE_SPECIFIC_QUESTIONS[key] : [];
}

/**
 * iOS in-app browsers (WhatsApp, Facebook, Instagram, LinkedIn and friends) cannot
 * grant microphone access, so recording dies with a bare permission error. Detect
 * them and point the candidate at Safari instead of leaving them stuck. The rest of
 * the form still works: they can upload an audio file without recording.
 */
function detectIosInAppBrowser(): { inApp: boolean; app: string } {
  if (typeof navigator === "undefined") return { inApp: false, app: "" };
  const ua = navigator.userAgent || "";
  const isIos = /iPhone|iPad|iPod/i.test(ua);
  if (!isIos) return { inApp: false, app: "" };
  const apps: Array<[RegExp, string]> = [
    [/WhatsApp/i, "WhatsApp"],
    [/FBAN|FBAV|FB_IAB|Messenger/i, "Facebook"],
    [/Instagram/i, "Instagram"],
    [/LinkedInApp/i, "LinkedIn"],
    [/Snapchat/i, "Snapchat"],
    [/Line\//i, "LINE"],
    [/TikTok|BytedanceWebview/i, "TikTok"],
  ];
  for (const [re, name] of apps) if (re.test(ua)) return { inApp: true, app: name };
  const isSafari = /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS/i.test(ua);
  return { inApp: !isSafari, app: "this app" };
}

function IosRecordNotice({ app }: { app: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 space-y-2.5">
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="size-4 text-amber-300 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div className="text-sm font-bold text-amber-200">Open this page in Safari to record your voice note</div>
          <p className="text-xs leading-relaxed text-amber-100/85">
            {app === "this app" ? "This in-app browser" : `The ${app} browser`} on iPhone is not allowed to use the
            microphone, so recording cannot start here. Tap the menu at the top of this screen and choose
            &quot;Open in Safari&quot;, or copy the link and paste it into Safari. Everything else on this form works
            here, and you can also upload an audio file instead of recording.
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            const url = typeof window !== "undefined" ? window.location.href : "";
            // iOS honours this scheme by handing the URL to Safari.
            if (url) window.location.href = `x-safari-${url}`;
          }}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-black"
        >
          Open in Safari
        </button>
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(window.location.href);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            } catch {
              setCopied(false);
            }
          }}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-amber-400/40 px-3 py-1.5 text-xs font-bold text-amber-200"
        >
          {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
          {copied ? "Link copied" : "Copy link"}
        </button>
      </div>
    </div>
  );
}

function ApplyPage() {
  const { slug } = Route.useParams();
  const { data: offer } = useSuspenseQuery(offerQO(slug));
  const navigate = useNavigate();
  const [iosInApp] = useState(() => detectIosInAppBrowser());
  const [submitting, setSubmitting] = useState(false);
  const [submitStage, setSubmitStage] = useState("");

  // Warm the upload function while the candidate fills the form. The first
  // invocation after an idle period pays a serverless cold start (measured at
  // ~18s on a 966-byte file), which is exactly the applicant who submits first.
  useEffect(() => {
    const t = setTimeout(() => {
      void fetch("/api/upload", { method: "GET", keepalive: true }).catch(() => undefined);
    }, 1500);
    return () => clearTimeout(t);
  }, []);
  const [submitProgress, setSubmitProgress] = useState<number | null>(null);
  const [done, setDone] = useState(false);

  const allOffersQuery = useQuery({
    queryKey: ["offers", "all-active"],
    queryFn: () => listOffers(),
  });

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [age, setAge] = useState("");
  const [location, setLocation] = useState("");
  const [gradStatus, setGradStatus] = useState("");
  const [englishLevel, setEnglishLevel] = useState("");
  const [experience, setExperience] = useState("");
  const [salaryExp, setSalaryExp] = useState("");
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [voiceBlobs, setVoiceBlobs] = useState<Record<string, Blob | null>>({});
  const [voiceMetas, setVoiceMetas] = useState<Record<string, VoiceNoteMeta>>({});
  const [duplicateError, setDuplicateError] = useState<string | null>(null);
  const [rateLimitError, setRateLimitError] = useState<string | null>(null);
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [newsletterOptIn, setNewsletterOptIn] = useState(false);
  const [voiceAiConsent, setVoiceAiConsent] = useState(false);

  // Questions
  const [workedBefore, setWorkedBefore] = useState("");
  const [hasContract, setHasContract] = useState("");
  const [contactedHR, setContactedHR] = useState("");
  const [roleAnswers, setRoleAnswers] = useState<Record<string, string>>({});

  // Referral states
  const [referralInput, setReferralInput] = useState(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      return (
        params.get("ref") ||
        params.get("referred_by") ||
        localStorage.getItem("qh_pending_ref") ||
        ""
      );
    }
    return "";
  });
  const [generatedRefCode, setGeneratedRefCode] = useState<string>("");
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const urlRef = params.get("ref") || params.get("referred_by");
      if (urlRef) {
        setReferralInput(urlRef.trim().toUpperCase());
        localStorage.setItem("qh_pending_ref", urlRef.trim().toUpperCase());
      }
    }
  }, []);

  useEffect(() => {
    if (referralInput && typeof window !== "undefined") {
      localStorage.setItem("qh_pending_ref", referralInput.trim().toUpperCase());
    }
  }, [referralInput]);

  if (!offer) return null;
  if (offer.status === "on_hold") {
    return (
      <div className="mx-auto max-w-xl px-6 py-20 text-center bg-background text-foreground">
        <div className="rounded-3xl border border-amber-500/30 bg-surface-1 p-10 shadow-2xl">
          <h2 className="font-display text-2xl font-bold text-amber-300">Applications Paused</h2>
          <p className="mt-4 text-sm text-[#E4E4E7]/90 leading-relaxed font-normal">
            Thank you for your interest! The position for <strong>{offer.title}</strong> at <strong>{offer.company}</strong> is currently on hold. We are not accepting applications at this time.
          </p>
          <div className="mt-6">
            <Link to="/offers" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
              ← Browse other opportunities
            </Link>
          </div>
        </div>
      </div>
    );
  }
  const voiceReqs = offer.form_schema?.voice_notes ?? [];
  const roleQuestions = getRoleQuestions(offer.category);

  function blobToBase64(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!offer) return;
    const phoneCheck = normalizeEgyptMobile(phone);
    if (!phoneCheck.ok) {
      toast.error(phoneCheck.reason);
      return;
    }
    if (!cvFile) return toast.error("Please upload your CV (PDF or DOCX)");
    if (cvFile.size > 5 * 1024 * 1024) {
      return toast.error("CV file is too large. Maximum size is 5MB.");
    }
    for (const v of voiceReqs) {
      if (!voiceBlobs[v.lang]) return toast.error(`Please provide your ${v.lang} voice note`);
    }
    if (!privacyConsent) {
      return toast.error("Please agree to the Privacy Policy before submitting.");
    }
    setSubmitting(true);
    try {
      // 1 + 2. Upload the CV and every voice note together, showing real byte progress.
      const totalUploads = 1 + voiceReqs.length;
      const uploadProgress = new Array(totalUploads).fill(0);
      const reportProgress = () => {
        const sum = uploadProgress.reduce((a, b) => a + b, 0);
        setSubmitProgress(Math.round((sum / totalUploads) * 100));
      };

      setSubmitStage(totalUploads > 1 ? "Uploading your CV and voice notes…" : "Uploading your CV…");
      setSubmitProgress(0);

      const [uploadedCv, ...voiceUploads] = await Promise.all([
        uploadCandidateAsset({
          file: cvFile,
          bucket: "resumes",
          fileName: cvFile.name,
          onProgress: (f) => {
            uploadProgress[0] = f;
            reportProgress();
          },
        }),
        ...voiceReqs.map((v, i) => {
          const blob = voiceBlobs[v.lang]!;
          const ext = blob.type.includes("mp4") || blob.type.includes("m4a") ? "m4a"
            : blob.type.includes("mp3") || blob.type.includes("mpeg") ? "mp3"
            : blob.type.includes("wav") ? "wav"
            : blob.type.includes("ogg") ? "ogg" : "webm";
          return uploadCandidateAsset({
            file: blob,
            bucket: "voice-notes",
            fileName: `${v.lang.toLowerCase()}_recording.${ext}`,
            onProgress: (f) => {
              uploadProgress[i + 1] = f;
              reportProgress();
            },
          });
        }),
      ]);

      let cvPath = fakePath("cvs", cvFile.name);
      let cvDataUrl: string | null = null;
      if (uploadedCv?.publicUrl) {
        cvPath = uploadedCv.publicUrl;
      } else {
        try {
          cvDataUrl = await blobToBase64(cvFile);
        } catch (err) {
          console.warn("Failed to encode CV base64:", err);
        }
      }

      const voiceNotes: Array<{ lang: string; path: string; uploadReceipt: string; duration_seconds?: number }> = [];
      for (let i = 0; i < voiceReqs.length; i++) {
        const v = voiceReqs[i];
        const uploaded = voiceUploads[i];
        if (!uploaded?.uploadReceipt) throw new Error(`Could not upload the ${v.lang} voice note. Please try again.`);
        voiceNotes.push({ lang: v.lang, path: uploaded.path, uploadReceipt: uploaded.uploadReceipt, duration_seconds: voiceMetas[v.lang]?.duration_seconds });
      }

      setSubmitStage("Saving your application…");

      const answers: Record<string, string> = {
        worked_before_at_company: workedBefore,
        has_contract_or_resigned: hasContract,
        contacted_hr_before: contactedHR,
        ...roleAnswers,
      };

      setDuplicateError(null);
      const { id: appId, referral_code } = await submitApplication({
        data: {
          offer_id: offer.id,
          full_name: fullName,
          email,
          phone: phoneCheck.e164,
          age: age ? Number(age) : null,
          location: location || null,
          grad_status: gradStatus || null,
          english_level: englishLevel || null,
          experience_years: experience ? Number(experience) : null,
          salary_expectation: salaryExp || null,
          answers,
          cv_path: cvPath,
          cv_data: uploadedCv?.publicUrl ? null : cvDataUrl,
          voice_notes: voiceNotes,
          ...(AI_SCREENING_ENABLED && voiceAiConsent ? { voice_ai_consent: "ember-vertex-audio-v1" as const } : {}),
          referred_by: referralInput.trim() || null,
          newsletter_opt_in: newsletterOptIn,
        },
      });
      if (referral_code) setGeneratedRefCode(referral_code);

      setSubmitStage("Finishing up…");
      await saveFile(`${appId}-cv`, cvFile);
      for (let i = 0; i < voiceReqs.length; i++) {
        const blob = voiceBlobs[voiceReqs[i].lang]!;
        await saveFile(`${appId}-voice-${voiceReqs[i].lang}`, blob);
      }

      setDone(true);
      toast.success("Application submitted successfully!");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Something went wrong";
      if (msg.includes("already applied") || msg.includes("already submitted") || msg.includes("one application")) {
        setDuplicateError(msg);
        toast.error("You have already applied for this position.");
      } else if (msg.includes("Too many")) {
        // A limited applicant keeps everything they typed; the panel stays until
        // they succeed, so the retry instruction does not vanish with the toast.
        setRateLimitError(msg);
        toast.error(msg);
      } else {
        toast.error(msg);
      }
    } finally {
      setSubmitting(false);
      setSubmitStage("");
      setSubmitProgress(null);
    }
  }

  if (done) {
    const waText = encodeURIComponent(
      `Hi QuickHire! I just submitted my application for *${offer.title}* at *${offer.company}*.\nMy name is ${fullName} and my WhatsApp is ${phone}. Please confirm you received it. Thank you!`
    );
    const mailSubject = encodeURIComponent(`Application Confirmation — ${offer.title} at ${offer.company}`);
    const mailBody = encodeURIComponent(
      `Hi QuickHire,\n\nI just submitted my application for ${offer.title} at ${offer.company}.\n\nMy details:\n- Name: ${fullName}\n- Phone: ${phone}\n- Email: ${email}\n\nPlease confirm receipt.\n\nThank you!`
    );

    return (
      <div className="mx-auto flex min-h-[75vh] max-w-xl flex-col items-center justify-center px-6 py-16 text-center bg-background text-foreground">
        <div className="grid size-20 place-items-center rounded-full border border-primary/40 bg-primary/10 text-primary shadow-[0_0_20px_rgba(182,255,46,0.35)]">
          <CheckCircle2 className="size-10" />
        </div>
        <h1 className="mt-8 font-display text-4xl md:text-5xl font-bold text-white tracking-tight">Application Sent</h1>
        <p className="mt-4 text-base text-[#E4E4E7]/90 leading-relaxed max-w-md font-normal">
          {AI_SCREENING_ENABLED
            ? `Your profile for ${offer.title} is currently being scored by our AI engine.`
            : `Your application for ${offer.title} is with the hiring team, along with your voice note.`}
          Shortlisted candidates receive a direct call or WhatsApp from HR within <b>24–48 hours</b>.
        </p>

        {/* ── Personalized Referral & Bounty Pass ── */}
        {generatedRefCode && (
          <div className="mt-8 w-full rounded-2xl border border-primary/30 bg-surface-1 p-6 text-left shadow-xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                  <Gift className="size-3.5" /> Your Personal Ambassador Code
                </span>
                <div className="font-mono text-xl font-bold text-white mt-1">
                  {generatedRefCode}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(buildCandidateShareUrl(generatedRefCode));
                  toast.success("Personalized referral link copied!");
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-primary/30 bg-primary/10 px-3.5 py-2 text-xs font-bold text-primary hover:bg-primary/20 transition-all cursor-pointer"
              >
                <Copy className="size-3.5" /> Copy Link
              </button>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              Earn <b>1,000 to 3,500 EGP cash</b> directly to your InstaPay or Vodafone Cash for every friend who applies through your link and gets hired!
            </p>

            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                buildCandidateReferralShareMessage({
                  referrerName: fullName,
                  code: generatedRefCode,
                  offerTitle: offer.title,
                  company: offer.company,
                  shareUrl: buildCandidateShareUrl(generatedRefCode),
                })
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-xs font-bold text-primary-foreground shadow-[0_0_15px_rgba(182,255,46,0.25)] hover:bg-[#c2ff47] transition-all"
            >
              <Share2 className="size-4" /> Share on WhatsApp to Earn Bounties
            </a>
          </div>
        )}

        <div className="mt-6 w-full rounded-2xl border border-white/10 bg-surface-1 p-6 text-left shadow-xl space-y-4">
          <div>
            <p className="text-sm font-bold text-white">Confirm Your Contact Number</p>
            <p className="text-xs text-muted-foreground mt-1">
              Send a quick ping on WhatsApp to verify we have your correct contact:
            </p>
          </div>
          <a
            href={`https://wa.me/${QUICKHIRE_WA}?text=${waText}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3.5 text-sm font-bold text-primary-foreground shadow-[0_0_15px_rgba(182,255,46,0.35)] hover:shadow-[0_0_22px_rgba(182,255,46,0.6)] hover:bg-[#c2ff47] transition-all"
          >
            <MessageCircle className="size-4" /> Confirm on WhatsApp
          </a>
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            to="/track"
            search={{ phone }}
            className="rounded-xl border border-primary/40 bg-primary/10 px-6 py-3 text-sm font-bold text-primary hover:bg-primary/20 transition-all shadow-sm"
          >
            Track Status Live
          </Link>
          <Link
            to="/offers"
            className="rounded-xl border border-white/10 bg-surface-2 px-6 py-3 text-sm font-semibold text-white hover:bg-surface-3 transition-colors"
          >
            Browse More Jobs
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-12 md:px-8 md:py-16 space-y-10 bg-background text-foreground">
      {/* Header */}
      <div className="space-y-4">
        <Link
          to="/offers/$slug"
          params={{ slug }}
          className="text-sm font-medium text-muted-foreground hover:text-white inline-flex items-center gap-1.5 transition-colors"
        >
          ← Back to job listing
        </Link>
        <h1 className="font-display text-3xl md:text-5xl font-bold tracking-tight text-white">
          Apply · {offer.title}
        </h1>
        <div className="text-base text-muted-foreground">
          {offer.company} · {offer.location}
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-surface-1 px-4 py-2.5 text-xs text-zinc-300">
          <ShieldCheck className="size-4 text-primary shrink-0" />
          <span>Takes ~5 minutes. Your personal details stay strictly confidential until shortlisted.</span>
        </div>
      </div>

      <form onSubmit={onSubmit} className="space-y-8">
        {/* Personal Details */}
        <section className="rounded-2xl border border-white/[0.08] bg-surface-1 p-7 md:p-8 shadow-xl shadow-black/40 space-y-6">
          <h2 className="font-display text-2xl font-bold text-white">Your Contact Profile</h2>
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Full name" required value={fullName} onChange={setFullName} placeholder="Mohamed Ahmed" autoComplete="name" />
            <Field label="Email address" type="email" autoComplete="email" required value={email} onChange={setEmail} placeholder="you@example.com" />
            <Field label="WhatsApp phone number" type="tel" inputMode="tel" autoComplete="tel" required value={phone} onChange={setPhone} placeholder="+20 10 0000 0000" />
            <Field label="Age" type="number" value={age} onChange={setAge} placeholder="e.g. 24" />
            <Field label="City / Area" value={location} onChange={setLocation} placeholder="Cairo, Maadi, Giza…" />
            <Select label="Graduation status" value={gradStatus} onChange={setGradStatus}
              options={["", "Graduate", "Undergraduate", "Dropout"]} />
            <Select label="English level" value={englishLevel} onChange={setEnglishLevel}
              options={["", "B1 – Intermediate", "B2 – Upper Intermediate", "C1 – Advanced", "C2 – Fluent / Native"]} />
            <Field label="Years of relevant experience" type="number" value={experience} onChange={setExperience} placeholder="0" />
            <Field label="Expected monthly salary (EGP)" inputMode="numeric" value={salaryExp} onChange={setSalaryExp} placeholder="e.g. 15000" className="md:col-span-2" />
          </div>
        </section>

        {/* Company-specific questions */}
        <section className="rounded-2xl border border-white/[0.08] bg-surface-1 p-7 md:p-8 shadow-xl shadow-black/40 space-y-5">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">Pre-Screening Questions</h2>
            <p className="text-xs text-muted-foreground mt-1">Please answer accurately to fast-track hiring review.</p>
          </div>
          <div className="space-y-4">
            <Select
              label={`Have you worked at ${offer.company} previously?`}
              value={workedBefore}
              onChange={setWorkedBefore}
              options={["", "Yes – full time employee", "Yes – contractor / intern", "No"]}
            />
            <Select
              label="What is your current notice period / contract status?"
              value={hasContract}
              onChange={setHasContract}
              options={["", "Immediately available (0 notice)", "1-2 weeks notice period", "1 month notice period", "Active contract"]}
            />
            <Select
              label={`Have you been interviewed by ${offer.company} in the last 6 months?`}
              value={contactedHR}
              onChange={setContactedHR}
              options={["", "Yes – within last 3 months", "Yes – 3 to 6 months ago", "No"]}
            />
          </div>
        </section>

        {/* Role-specific questions */}
        {roleQuestions.length > 0 && (
          <section className="rounded-2xl border border-white/[0.08] bg-surface-1 p-7 md:p-8 shadow-xl shadow-black/40 space-y-5">
            <div>
              <h2 className="font-display text-2xl font-bold text-white">Role-Specific Benchmarks</h2>
              <p className="text-xs text-muted-foreground mt-1">Specific criteria for <b>{offer.category}</b> roles.</p>
            </div>
            <div className="space-y-4">
              {roleQuestions.map((q) => (
                <div key={q.label}>
                  {q.options ? (
                    <Select
                      label={q.label}
                      value={roleAnswers[q.label] ?? ""}
                      onChange={(v) => setRoleAnswers(prev => ({ ...prev, [q.label]: v }))}
                      options={["", ...q.options]}
                    />
                  ) : (
                    <Field
                      label={q.label}
                      type={q.type ?? "text"}
                      value={roleAnswers[q.label] ?? ""}
                      onChange={(v) => setRoleAnswers(prev => ({ ...prev, [q.label]: v }))}
                    />
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* CV Upload */}
        <section className="rounded-2xl border border-white/[0.08] bg-surface-1 p-7 md:p-8 shadow-xl shadow-black/40 space-y-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">Upload Your CV</h2>
            <p className="text-xs text-muted-foreground mt-1">PDF or DOCX format, up to 5MB.</p>
          </div>
          <label className="flex cursor-pointer items-center gap-5 rounded-2xl border-2 border-dashed border-white/15 bg-surface-2 p-6 hover:border-primary/60 hover:bg-surface-3 transition-colors group">
            <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary group-hover:bg-primary/20 transition-colors">
              <Upload className="size-6" />
            </div>
            <div className="flex-1 min-w-0">
              {cvFile ? (
                <div>
                  <div className="font-bold text-sm text-white truncate">{cvFile.name}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {cvFile.size >= 1024 * 1024
                      ? `${(cvFile.size / (1024 * 1024)).toFixed(1)} MB`
                      : `${Math.max(1, Math.round(cvFile.size / 1024))} KB`}{" "}
                    · Tap to replace
                  </div>
                </div>
              ) : (
                <div>
                  <div className="font-bold text-sm text-primary">Tap to choose your CV</div>
                  <div className="text-xs text-muted-foreground mt-0.5">PDF or Word document (max 5MB)</div>
                </div>
              )}
            </div>
            {cvFile && <CheckCircle2 className="size-6 text-primary shrink-0" />}
            <input
              type="file"
              accept=".pdf,.doc,.docx"
              onChange={(e) => {
                const file = e.target.files?.[0] ?? null;
                if (file) {
                  // The accept attribute is only a hint the picker can ignore,
                  // so the file itself is checked rather than trusted.
                  const looksAllowed = /\.(pdf|doc|docx)$/i.test(file.name);
                  const mimeAllowed = /^(application\/pdf|application\/msword|application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document)$/i.test(file.type);
                  if (!looksAllowed && !mimeAllowed) {
                    toast.error("That file is not a PDF or Word document. Choose your CV as PDF or DOCX.");
                    e.target.value = "";
                    setCvFile(null);
                    return;
                  }
                  if (file.size > 5 * 1024 * 1024) {
                    toast.error("CV file is too large. Maximum size allowed is 5MB.");
                    e.target.value = "";
                    setCvFile(null);
                    return;
                  }
                }
                setCvFile(file);
              }}
              className="hidden"
            />
          </label>
        </section>

        {/* Voice Notes */}
        {voiceReqs.length > 0 && (
          <section className="space-y-4">
            {iosInApp.inApp && <IosRecordNotice app={iosInApp.app} />}
            <div>
              <h2 className="font-display text-2xl font-bold text-white">
                {AI_SCREENING_ENABLED ? "AI Voice Assessment" : "Your Voice Note"}
              </h2>
              <p className="text-xs text-muted-foreground mt-1">
                {AI_SCREENING_ENABLED
                  ? "Record directly or upload audio. Our AI evaluates pronunciation, confidence and tone."
                  : "Record directly or upload audio. The hiring team listens to it themselves."}
              </p>
            </div>
            {voiceReqs.map((v) => (
              <VoiceRecorder
                key={v.lang}
                lang={v.lang}
                prompt={v.prompt}
                required
                onChange={(b, meta) => {
                  setVoiceBlobs((prev) => ({ ...prev, [v.lang]: b }));
                  if (meta) {
                    setVoiceMetas((prev) => ({ ...prev, [v.lang]: meta }));
                  }
                }}
              />
            ))}
          </section>
        )}

        {/* Optional Referral Code */}
        <section className="rounded-2xl border border-white/10 bg-surface-2 p-6 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-white font-bold text-sm">
              <Gift className="size-4 text-primary" />
              <span>Referral Ambassador Code (Optional)</span>
            </div>
            {referralInput && (
              <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[11px] font-mono font-bold text-primary">
                <Check className="size-3" /> Active: {referralInput}
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            If an existing employee, student, or ambassador referred you, enter their unique code so their bounty is credited upon your placement.
          </p>
          <input
            type="text"
            value={referralInput}
            onChange={(e) => setReferralInput(e.target.value.toUpperCase())}
            placeholder="e.g. REF-AHMED-1029"
            className="w-full rounded-xl border border-white/10 bg-surface-1 px-4 py-3 text-sm text-white uppercase tracking-wider font-mono outline-none focus:border-primary/80 focus:ring-2 focus:ring-primary/40 transition-all"
          />
        </section>

        {/* Rate limited: say it plainly and keep the form intact */}
        {rateLimitError && (
          <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5 flex items-start gap-3">
            <AlertTriangle className="size-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-amber-300 text-sm">Please wait a moment</div>
              <p className="text-xs text-amber-200/80 mt-1 leading-relaxed">{rateLimitError}</p>
              <p className="text-xs text-amber-200/60 mt-2 leading-relaxed">
                Everything you entered is still here. Come back in a little while and press submit again - it will go through.
              </p>
            </div>
          </div>
        )}

        {/* Duplicate Application Error */}
        {duplicateError && (
          <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5 flex items-start gap-3">
            <AlertTriangle className="size-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-amber-300 text-sm">Already Applied</div>
              <p className="text-xs text-amber-200/80 mt-1 leading-relaxed">{duplicateError}</p>
              <div className="mt-3 flex gap-2 flex-wrap">
                <Link
                  to="/track"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-1.5 text-xs font-bold text-black hover:bg-[#c2ff47] transition-all"
                >
                  Track your application →
                </Link>
                <Link
                  to="/offers"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-primary/30 bg-primary/10 px-3.5 py-1.5 text-xs font-bold text-primary hover:bg-primary/20 transition-all"
                >
                  Browse Other Offers →
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Newsletter opt-in: unticked, and staying unticked is a fine answer */}
        <label className="flex items-start gap-3 rounded-2xl border border-white/10 bg-surface-1 p-5 cursor-pointer hover:border-white/20 transition-colors">
          <input
            type="checkbox"
            checked={newsletterOptIn}
            onChange={(e) => setNewsletterOptIn(e.target.checked)}
            className="mt-0.5 size-4 rounded border-white/20 accent-primary cursor-pointer shrink-0"
          />
          <span className="text-xs leading-relaxed text-zinc-300">
            Send me the QuickHire letter on Sundays: the roles that are open and the pay as the employer wrote it.
            <span className="text-zinc-500"> Optional. We email you once to confirm, and every letter has a working unsubscribe.</span>
          </span>
        </label>

        {/* Privacy Consent */}
        <label className="flex items-start gap-3 rounded-2xl border border-white/10 bg-surface-1 p-5 cursor-pointer hover:border-white/20 transition-colors">
          <input
            type="checkbox"
            checked={privacyConsent}
            onChange={(e) => setPrivacyConsent(e.target.checked)}
            className="mt-0.5 size-4 rounded border-white/20 accent-primary cursor-pointer shrink-0"
          />
          <span className="text-xs leading-relaxed text-zinc-300">
            I consent to QuickHire collecting and evaluating my CV, phone number, and voice recording for this role and sharing my dossier with the hiring employer in accordance with the{" "}
            <Link to="/privacy" target="_blank" className="text-primary font-semibold hover:underline">
              Privacy Policy &amp; Terms
            </Link>.
          </span>
        </label>

        {AI_SCREENING_ENABLED && (
        <label className="flex items-start gap-3 rounded-2xl border border-white/10 bg-surface-1 p-5 cursor-pointer hover:border-white/20 transition-colors">
          <input
            type="checkbox"
            checked={voiceAiConsent}
            onChange={(e) => setVoiceAiConsent(e.target.checked)}
            className="mt-0.5 size-4 rounded border-white/20 accent-primary cursor-pointer shrink-0"
          />
          <span className="text-xs leading-relaxed text-zinc-300">
            Optional: I agree that QuickHire may send my recording to OpenRouter and the AI model provider it routes to, Google or Meta, so the recording can be transcribed and scored for this role. Neither provider trains AI models on it; the provider may keep it for up to 30 days. I can still apply without agreeing.
          </span>
        </label>

        )}

        {/* Submit (1 Primary Lime Action) */}
        <div className="space-y-4 pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="group inline-flex w-full items-center justify-center gap-3 rounded-xl bg-primary px-8 py-4.5 text-base font-bold text-primary-foreground shadow-[0_0_15px_rgba(182,255,46,0.35)] hover:shadow-[0_0_25px_rgba(182,255,46,0.65)] hover:bg-[#c2ff47] active:scale-[0.98] disabled:opacity-60 transition-all duration-200 cursor-pointer"
          >
            {submitting && <Loader2 className="size-5 animate-spin" />}
            <span>
              {submitting
                ? `${submitStage || "Submitting your application…"}${submitProgress !== null ? ` ${submitProgress}%` : ""}`
                : "Submit Application Now"}
            </span>
            {!submitting && <ArrowRight className="size-4.5 transition-transform duration-200 group-hover:translate-x-1" />}
          </button>
          {submitting && (
            <div className="space-y-1.5" aria-live="polite">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-200"
                  style={{ width: `${submitProgress ?? 8}%` }}
                />
              </div>
              <p className="text-center text-[11px] text-muted-foreground">
                Keep this page open. You only need to submit once.
              </p>
            </div>
          )}
          <p className="text-center text-xs text-muted-foreground">
            QuickHire is 100% free for candidates. Your information is processed under strict privacy guidelines.
          </p>
        </div>
      </form>
    </div>
  );
}

function Field({
  label, value, onChange, type = "text", required, placeholder, className = "", inputMode, autoComplete,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
  placeholder?: string;
  className?: string;
  inputMode?: "text" | "tel" | "numeric" | "email" | "url" | "search" | "decimal";
  autoComplete?: string;
}) {
  return (
    <label className={`block space-y-2 ${className}`}>
      <span className="block text-xs font-semibold uppercase tracking-wider text-zinc-300">
        {label}{required && <span className="ml-1 text-primary">*</span>}
      </span>
      <input
        type={type}
        inputMode={inputMode}
        autoComplete={autoComplete}
        value={value}
        required={required}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-white/10 bg-surface-2 px-4 py-3 text-base text-white placeholder:text-muted-foreground outline-none focus:border-primary/80 focus:ring-2 focus:ring-primary/40 focus:shadow-[0_0_12px_rgba(182,255,46,0.2)] transition-all sm:text-sm"
      />
    </label>
  );
}

function Select({
  label, value, onChange, options,
}: { label: string; value: string; onChange: (v: string) => void; options: string[] }) {
  return (
    <label className="block space-y-2">
      <span className="block text-xs font-semibold uppercase tracking-wider text-zinc-300">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-white/10 bg-surface-2 px-4 py-3 text-base text-white outline-none focus:border-primary/80 focus:ring-2 focus:ring-primary/40 transition-all sm:text-sm"
      >
        {options.map((o) => (
          <option key={o} value={o} className="bg-surface-1 text-white">
            {o || "— Please Select —"}
          </option>
        ))}
      </select>
    </label>
  );
}
