import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { CheckCircle2, Loader2, Upload, Info, MessageCircle, Mail, Sparkles, ArrowRight, Gift, Copy, Check, Share2, ShieldCheck, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { getOfferBySlug, listOffers } from "@/lib/offers.functions";
import { submitApplication } from "@/lib/applications.functions";
import { VoiceRecorder, type VoiceNoteMeta } from "@/components/voice-recorder";
import { AI_SCREENING_ENABLED } from "@/lib/ai-screening";
import { languageLevelLabel, languageLevelOptions } from "@/lib/score-labels";
import { saveFile } from "@/lib/db";
import { LANGUAGE_BOUNTIES, buildCandidateReferralShareMessage, buildCandidateShareUrl } from "@/lib/referral-engine";
import { uploadCandidateAsset } from "@/lib/storage";
import { normalizeEgyptMobile } from "@/lib/phone";
import { applyCopy, type ApplyLocale } from "@/lib/apply-copy";

const QUICKHIRE_WA = "201029324783";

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

/**
 * The benchmark questions are QuickHire's own, so they are written in Arabic
 * too. The answer keys stay the English label: the stored dossier and the
 * scoring rules were built on those keys, and translating a key would split
 * the same answer across two of them.
 */
const ROLE_QUESTION_AR: Record<string, { label?: string; options?: Record<string, string> }> = {
  "Do you have your own vehicle or reliable transport?": { label: "عندك عربية أو مواصلات مضمونة؟", options: { Yes: "أيوه", No: "لا" } },
  "What is your typical monthly sales target (EGP)?": { label: "هدف المبيعات الشهري المعتاد (جنيه)؟" },
  "How many years in direct sales?": { label: "كام سنة خبرة في البيع المباشر؟" },
  "How many outbound calls can you handle per day?": { label: "تقدر تعمل كام مكالمة في اليوم؟" },
  "Do you have experience with any CRM tools?": {
    label: "عندك خبرة في أي برامج CRM؟",
    options: { "Yes – Salesforce": "أيوه – Salesforce", "Yes – HubSpot": "أيوه – HubSpot", "Yes – Other": "أيوه – برنامج تاني", No: "لا" },
  },
  "Experience with LinkedIn Sales Navigator?": { label: "خبرة في LinkedIn Sales Navigator؟", options: { Yes: "أيوه", No: "لا", Learning: "بتعلمه" } },
  "Can you write cold outreach emails in English?": {
    label: "تقدر تكتب إيميلات تواصل بالإنجليزي؟",
    options: { "Yes – fluently": "أيوه – بطلاقة", "Yes – with some help": "أيوه – بمساعدة بسيطة", No: "لا" },
  },
  "Have you handled inbound support tickets before?": { label: "اشتغلت على تذاكر دعم واردة قبل كده؟", options: { Yes: "أيوه", No: "لا" } },
  "What is your average handle time (AHT) in minutes?": { label: "متوسط وقت معالجة المكالمة (AHT) بالدقايق؟" },
  "Do you have a quiet home environment for remote work?": {
    label: "عندك مكان هادي في البيت للشغل عن بعد؟",
    options: { Yes: "أيوه", No: "لا", "I prefer office": "أفضل المكتب" },
  },
  "Are you comfortable with night/rotating shifts?": {
    label: "مرتاح مع الشفتات الليلية أو المتغيرة؟",
    options: { Yes: "أيوه", "Day shifts only": "شفتات نهار بس", Flexible: "مرن" },
  },
  "Are you comfortable with rejection and high call volumes?": {
    label: "مرتاح مع الرفض وعدد مكالمات كبير؟",
    options: { Yes: "أيوه", "I am building that skill": "بطور المهارة دي" },
  },
  "Largest deal you have closed (EGP)?": { label: "أكبر صفقة قفلتها (جنيه)؟" },
  "Do you have enterprise B2B experience?": { label: "عندك خبرة B2B مع شركات كبيرة؟", options: { Yes: "أيوه", "SMB only": "شركات صغيرة ومتوسطة بس", No: "لا" } },
  "Do you hold a real estate license or certification?": { label: "معاك رخصة أو شهادة عقارية؟", options: { Yes: "أيوه", No: "لا", "In progress": "بتطلع" } },
  "Which areas/developments are you most familiar with?": { label: "أكتر مناطق أو مشاريع بتعرفها؟" },
  "Have you done telesales for financial products?": { label: "اشتغلت تيلي سيلز لمنتجات مالية؟", options: { Yes: "أيوه", No: "لا" } },
  "Can you commit to a monthly sales quota?": { label: "تقدر تلتزم بحصة بيع شهرية؟", options: { Yes: "أيوه", "Need more details": "محتاج تفاصيل أكتر", No: "لا" } },
  "Do you have experience generating your own leads?": { label: "عندك خبرة إنك تجيب عملاء بنفسك؟", options: { Yes: "أيوه", Partially: "إلى حد ما", No: "لا" } },
  "Comfortable working independently with minimal supervision?": {
    label: "مرتاح تشتغل لوحدك بإشراف قليل؟",
    options: { Yes: "أيوه", "Prefer some guidance": "أفضل شوية توجيه", No: "لا" },
  },
};

function localizedQuestion(
  q: { label: string; type?: string; options?: string[] },
  locale: "en" | "ar",
) {
  if (locale !== "ar") return q;
  const ar = ROLE_QUESTION_AR[q.label];
  if (!ar) return q;
  return {
    ...q,
    label: ar.label ?? q.label,
    options: q.options?.map((o) => ar.options?.[o] ?? o),
  };
}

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

function IosRecordNotice({ app, locale }: { app: string; locale: ApplyLocale }) {
  const t = applyCopy(locale);
  const [copied, setCopied] = useState(false);
  return (
    <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 space-y-2.5">
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="size-4 text-amber-300 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div className="text-sm font-bold text-amber-200">{t.iosTitle}</div>
          <p className="text-xs leading-relaxed text-amber-100/85">
            {t.iosBody(app)}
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
          {t.iosOpen}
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
          {copied ? t.iosCopied : t.iosCopy}
        </button>
      </div>
    </div>
  );
}

export type ApplyOffer = NonNullable<Awaited<ReturnType<typeof getOfferBySlug>>>;

export function ApplyForm({ offer, locale }: { offer: ApplyOffer; locale: ApplyLocale }) {
  const t = applyCopy(locale);
  const dir = locale === "ar" ? "rtl" : "ltr";
  const slug = offer.slug;
  const listingHref = `${locale === "ar" ? "/ar" : ""}/offers`;
  const [iosInApp] = useState(() => detectIosInAppBrowser());
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ name?: string; email?: string; phone?: string; cv?: string }>({});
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

  if (offer.status === "on_hold") {
    return (
      <div dir={dir} lang={locale} className="mx-auto max-w-xl px-6 py-20 text-center bg-background text-foreground">
        <div className="rounded-3xl border border-amber-500/30 bg-surface-1 p-10 shadow-2xl">
          <h2 className="font-display text-2xl font-bold text-amber-300">{t.pausedTitle}</h2>
          <p className="mt-4 text-sm text-[#E4E4E7]/90 leading-relaxed font-normal">
            {t.pausedBody(offer.title, offer.company)}
          </p>
          <div className="mt-6">
            <a href={listingHref} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
              {t.pausedBrowse}
            </a>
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

    // Inline errors instead of the browser's own bubble: the message sits
    // under the field it belongs to and says what is missing.
    const nextErrors: { name?: string; email?: string; phone?: string; cv?: string } = {};
    if (!fullName.trim()) nextErrors.name = t.errFullName;
    if (!email.trim()) nextErrors.email = t.errEmail;
    else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) nextErrors.email = t.errEmailInvalid;
    if (!phone.trim()) nextErrors.phone = t.errPhoneEmpty;
    if (!cvFile) nextErrors.cv = t.errCvRequired;
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      const first = document.querySelector<HTMLElement>("[data-field-error='true']");
      first?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setFieldErrors({});

    const phoneCheck = normalizeEgyptMobile(phone);
    if (!phoneCheck.ok) {
      setFieldErrors({ phone: t.errPhone || phoneCheck.reason });
      return;
    }
    if (cvFile.size > 5 * 1024 * 1024) {
      return toast.error(t.errCvTooLarge);
    }
    if (!privacyConsent) {
      return toast.error(t.errPrivacy);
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

      setSubmitStage(totalUploads > 1 ? t.stageUploadBoth : t.stageUploadCv);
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
          // A recording is optional: a candidate who attaches none still applies,
          // and the upload only runs for the languages they actually recorded.
          const blob = voiceBlobs[v.lang];
          if (!blob) return Promise.resolve(null);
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
        if (!uploaded?.uploadReceipt) continue;
        voiceNotes.push({ lang: v.lang, path: uploaded.path, uploadReceipt: uploaded.uploadReceipt, duration_seconds: voiceMetas[v.lang]?.duration_seconds });
      }

      setSubmitStage(t.stageSaving);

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
        },
      });
      if (referral_code) setGeneratedRefCode(referral_code);

      setSubmitStage(t.stageFinishing);
      await saveFile(`${appId}-cv`, cvFile);
      for (let i = 0; i < voiceReqs.length; i++) {
        const blob = voiceBlobs[voiceReqs[i].lang]!;
        await saveFile(`${appId}-voice-${voiceReqs[i].lang}`, blob);
      }

      setDone(true);
      toast.success(t.toastSubmitted);
    } catch (err) {
      const msg = err instanceof Error ? err.message : t.errGeneric;
      if (msg.includes("already applied") || msg.includes("already submitted") || msg.includes("one application")) {
        setDuplicateError(msg);
        toast.error(t.toastDuplicate);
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
      locale === "ar"
        ? `السلام عليكم، أنا ${fullName}. قدمت على وظيفة *${offer.title}* في *${offer.company}*. رقم الواتساب بتاعي ${phone}. يا ريت تأكدوا إن الطلب وصل. شكرًا!`
        : `Hi QuickHire! I just submitted my application for *${offer.title}* at *${offer.company}*.\nMy name is ${fullName} and my WhatsApp is ${phone}. Please confirm you received it. Thank you!`
    );
    const mailSubject = encodeURIComponent(`Application Confirmation — ${offer.title} at ${offer.company}`);
    const mailBody = encodeURIComponent(
      `Hi QuickHire,\n\nI just submitted my application for ${offer.title} at ${offer.company}.\n\nMy details:\n- Name: ${fullName}\n- Phone: ${phone}\n- Email: ${email}\n\nPlease confirm receipt.\n\nThank you!`
    );

    return (
      <div dir={dir} lang={locale} className="mx-auto flex min-h-[75vh] max-w-xl flex-col items-center justify-center px-6 py-16 text-center bg-background text-foreground">
        <div className="grid size-20 place-items-center rounded-full border border-primary/40 bg-primary/10 text-primary shadow-[0_0_20px_rgba(182,255,46,0.35)]">
          <CheckCircle2 className="size-10" />
        </div>
        <h1 className="mt-8 font-display text-4xl md:text-5xl font-bold text-white tracking-tight">{t.successTitle}</h1>
        <p className="mt-4 text-base text-[#E4E4E7]/90 leading-relaxed max-w-md font-normal">
          {AI_SCREENING_ENABLED ? t.successScoring(offer.title) : t.successWithTeam(offer.title, voiceReqs.some((v) => Boolean(voiceBlobs[v.lang])))} {t.successNext}
        </p>

        {/* ── Personalized Referral & Bounty Pass ── */}
        {generatedRefCode && (
          <div className="mt-8 w-full rounded-2xl border border-primary/30 bg-surface-1 p-6 text-left shadow-xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                  <Gift className="size-3.5" /> {t.ambassador}
                </span>
                <div className="font-mono text-xl font-bold text-white mt-1">
                  {generatedRefCode}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(buildCandidateShareUrl(generatedRefCode));
                  toast.success(t.copied);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-primary/30 bg-primary/10 px-3.5 py-2 text-xs font-bold text-primary hover:bg-primary/20 transition-all cursor-pointer"
              >
                <Copy className="size-3.5" /> {t.copyLink}
              </button>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              {t.bounty}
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
              <Share2 className="size-4" /> {t.shareWa}
            </a>
          </div>
        )}

        <div className="mt-6 w-full rounded-2xl border border-white/10 bg-surface-1 p-6 text-left shadow-xl space-y-4">
          <div>
            <p className="text-sm font-bold text-white">{t.confirmPhoneTitle}</p>
            <p className="text-xs text-muted-foreground mt-1">
              {t.confirmPhoneNote}
            </p>
          </div>
          <a
            href={`https://wa.me/${QUICKHIRE_WA}?text=${waText}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3.5 text-sm font-bold text-primary-foreground shadow-[0_0_15px_rgba(182,255,46,0.35)] hover:shadow-[0_0_22px_rgba(182,255,46,0.6)] hover:bg-[#c2ff47] transition-all"
          >
            <MessageCircle className="size-4" /> {t.confirmWa}
          </a>
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            to="/track"
            search={{ phone }}
            className="rounded-xl border border-primary/40 bg-primary/10 px-6 py-3 text-sm font-bold text-primary hover:bg-primary/20 transition-all shadow-sm"
          >
            {t.trackStatus}
          </Link>
          <a
            href={listingHref}
            className="rounded-xl border border-white/10 bg-surface-2 px-6 py-3 text-sm font-semibold text-white hover:bg-surface-3 transition-colors"
          >
            {t.browseMoreJobs}
          </a>
        </div>
      </div>
    );
  }

  return (
    <div dir={dir} lang={locale} className="mx-auto max-w-3xl px-6 py-12 md:px-8 md:py-16 space-y-10 bg-background text-foreground">
      {/* Header */}
      <div className="space-y-4">
        <a
          href={`${locale === "ar" ? "/ar" : ""}/offers/${slug}`}
          className="text-sm font-medium text-muted-foreground hover:text-white inline-flex items-center gap-1.5 transition-colors"
        >
          {t.backToListing}
        </a>
        <h1 className="font-display text-3xl md:text-5xl font-bold tracking-tight text-white">
          {t.applyHeading(offer.title)}
        </h1>
        <div className="text-base text-muted-foreground">
          {offer.company}
          {offer.location ? ` · ${offer.location}` : ""}
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-surface-1 px-4 py-2.5 text-xs text-zinc-300">
          <ShieldCheck className="size-4 text-primary shrink-0" />
          <span>{t.confidential}</span>
        </div>
      </div>

      <form onSubmit={onSubmit} noValidate className="space-y-8">
        {/* Personal Details */}
        <section className="rounded-2xl border border-white/[0.08] bg-surface-1 p-7 md:p-8 shadow-xl shadow-black/40 space-y-6">
          <h2 className="font-display text-2xl font-bold text-white">{t.contactProfile}</h2>
          <div className="grid gap-5 md:grid-cols-2">
            <Field label={t.fullName} required value={fullName} onChange={setFullName} placeholder={t.fullNamePlaceholder} autoComplete="name" error={fieldErrors.name} />
            <Field label={t.email} type="email" autoComplete="email" required value={email} onChange={setEmail} placeholder={t.emailPlaceholder} error={fieldErrors.email} />
            <Field label={t.phone} type="tel" inputMode="tel" autoComplete="tel" required value={phone} onChange={setPhone} placeholder={t.phonePlaceholder} error={fieldErrors.phone} />
            <Field label={t.age} type="number" value={age} onChange={setAge} placeholder={t.agePlaceholder} />
            <Field label={t.city} value={location} onChange={setLocation} placeholder={t.cityPlaceholder} />
            <Select label={t.graduation} value={gradStatus} onChange={setGradStatus}
              options={t.graduationOptions} placeholder={t.selectPlaceholder} />
            <Select label={languageLevelLabel(offer.language, locale)} value={englishLevel} onChange={setEnglishLevel}
              options={languageLevelOptions(offer.language, locale)} placeholder={t.selectPlaceholder} />
            <Field label={t.experience} type="number" value={experience} onChange={setExperience} placeholder={t.experiencePlaceholder} />
            <Field label={t.salary} inputMode="numeric" value={salaryExp} onChange={setSalaryExp} placeholder={t.salaryPlaceholder} className="md:col-span-2" />
          </div>
        </section>

        {/* Company-specific questions */}
        <section className="rounded-2xl border border-white/[0.08] bg-surface-1 p-7 md:p-8 shadow-xl shadow-black/40 space-y-5">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">{t.prescreen}</h2>
            <p className="text-xs text-muted-foreground mt-1">{t.prescreenNote}</p>
          </div>
          <div className="space-y-4">
            <Select
              label={t.workedBefore(offer.company)}
              value={workedBefore}
              onChange={setWorkedBefore}
              options={t.workedBeforeOptions}
              placeholder={t.selectPlaceholder}
            />
            <Select
              label={t.notice}
              value={hasContract}
              onChange={setHasContract}
              options={t.noticeOptions}
              placeholder={t.selectPlaceholder}
            />
            <Select
              label={t.interviewed(offer.company)}
              value={contactedHR}
              onChange={setContactedHR}
              options={t.interviewedOptions}
              placeholder={t.selectPlaceholder}
            />
          </div>
        </section>

        {/* Role-specific questions */}
        {roleQuestions.length > 0 && (
          <section className="rounded-2xl border border-white/[0.08] bg-surface-1 p-7 md:p-8 shadow-xl shadow-black/40 space-y-5">
            <div>
              <h2 className="font-display text-2xl font-bold text-white">{t.roleHeading}</h2>
              <p className="text-xs text-muted-foreground mt-1">{t.roleNote(offer.category)}</p>
            </div>
            <div className="space-y-4">
              {roleQuestions.map((rawQ) => {
                const q = localizedQuestion(rawQ, locale);
                return (
                <div key={rawQ.label}>
                  {rawQ.options ? (
                    <Select
                      label={q.label}
                      value={roleAnswers[rawQ.label] ?? ""}
                      onChange={(v) => setRoleAnswers(prev => ({ ...prev, [rawQ.label]: v }))}
                      options={["", ...(q.options ?? [])]}
                      placeholder={t.selectPlaceholder}
                    />
                  ) : (
                    <Field
                      label={q.label}
                      type={q.type ?? "text"}
                      value={roleAnswers[rawQ.label] ?? ""}
                      onChange={(v) => setRoleAnswers(prev => ({ ...prev, [rawQ.label]: v }))}
                    />
                  )}
                </div>
                );
              })}
            </div>
          </section>
        )}

        {/* CV Upload */}
        <section className="rounded-2xl border border-white/[0.08] bg-surface-1 p-7 md:p-8 shadow-xl shadow-black/40 space-y-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">{t.cvHeading}</h2>
            <p className="text-xs text-muted-foreground mt-1">{t.cvNote}</p>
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
                    {t.cvReplace}
                  </div>
                </div>
              ) : (
                <div>
                  <div className="font-bold text-sm text-primary">{t.cvChoose}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{t.cvChooseSub}</div>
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
                    toast.error(t.errCvType);
                    e.target.value = "";
                    setCvFile(null);
                    return;
                  }
                  if (file.size > 5 * 1024 * 1024) {
                    toast.error(t.errCvTooLarge2);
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
          {fieldErrors.cv && (
            <p role="alert" data-field-error="true" className="text-xs font-semibold text-rose-400">
              {fieldErrors.cv}
            </p>
          )}
        </section>

        {/* Voice Notes */}
        {voiceReqs.length > 0 && (
          <section className="space-y-4">
            {iosInApp.inApp && <IosRecordNotice app={iosInApp.app} locale={locale} />}
            <div>
              <h2 className="font-display text-2xl font-bold text-white">
                {AI_SCREENING_ENABLED ? t.voiceHeadingAi : t.voiceHeadingHuman}
              </h2>
              <p className="text-xs text-muted-foreground mt-1">
                {AI_SCREENING_ENABLED ? t.voiceNoteAi : t.voiceNoteHuman}
              </p>
              <p className="mt-1 text-xs font-semibold text-primary">{t.voiceOptional}</p>
            </div>
            {voiceReqs.map((v) => (
              <VoiceRecorder
                key={v.lang}
                lang={v.lang}
                prompt={v.prompt}
                locale={locale}
                required={false}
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
              <span>{t.referralTitle}</span>
            </div>
            {referralInput && (
              <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[11px] font-mono font-bold text-primary">
                <Check className="size-3" /> {t.referralActive} {referralInput}
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            {t.referralNote}
          </p>
          <input
            type="text"
            value={referralInput}
            dir="ltr"
            onChange={(e) => setReferralInput(e.target.value.toUpperCase())}
            placeholder={t.referralPlaceholder}
            className="w-full rounded-xl border border-white/10 bg-surface-1 px-4 py-3 text-sm text-white uppercase tracking-wider font-mono outline-none focus:border-primary/80 focus:ring-2 focus:ring-primary/40 transition-all"
          />
        </section>

        {/* Rate limited: say it plainly and keep the form intact */}
        {rateLimitError && (
          <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5 flex items-start gap-3">
            <AlertTriangle className="size-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-amber-300 text-sm">{t.rateLimitTitle}</div>
              <p className="text-xs text-amber-200/80 mt-1 leading-relaxed">{rateLimitError}</p>
              <p className="text-xs text-amber-200/60 mt-2 leading-relaxed">
                {t.rateLimitKeep}
              </p>
            </div>
          </div>
        )}

        {/* Duplicate Application Error */}
        {duplicateError && (
          <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5 flex items-start gap-3">
            <AlertTriangle className="size-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-amber-300 text-sm">{t.duplicateTitle}</div>
              <p className="text-xs text-amber-200/80 mt-1 leading-relaxed">{duplicateError}</p>
              <div className="mt-3 flex gap-2 flex-wrap">
                <Link
                  to="/track"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-1.5 text-xs font-bold text-black hover:bg-[#c2ff47] transition-all"
                >
                  {t.trackLink}
                </Link>
                <a
                  href={listingHref}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-primary/30 bg-primary/10 px-3.5 py-1.5 text-xs font-bold text-primary hover:bg-primary/20 transition-all"
                >
                  {t.browseOffersLink}
                </a>
              </div>
            </div>
          </div>
        )}

        {/* Privacy Consent */}
        <label className="flex items-start gap-3 rounded-2xl border border-white/10 bg-surface-1 p-5 cursor-pointer hover:border-white/20 transition-colors">
          <input
            type="checkbox"
            checked={privacyConsent}
            onChange={(e) => setPrivacyConsent(e.target.checked)}
            className="mt-0.5 size-4 rounded border-white/20 accent-primary cursor-pointer shrink-0"
          />
          <span className="text-xs leading-relaxed text-zinc-300">
            {t.privacyBefore}{" "}
            <Link to="/privacy" target="_blank" className="text-primary font-semibold hover:underline">
              {t.privacyLink}
            </Link>{t.privacyAfter}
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
            {t.aiConsent}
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
                ? `${submitStage || t.submitting}${submitProgress !== null ? ` ${submitProgress}%` : ""}`
                : t.submit}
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
                {t.keepOpen}
              </p>
            </div>
          )}
          <p className="text-center text-xs text-muted-foreground">
            {t.freeNote}
          </p>
        </div>
      </form>
    </div>
  );
}

function Field({
  label, value, onChange, type = "text", required, placeholder, className = "", inputMode, autoComplete, error,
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
  error?: string;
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
        dir="auto"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "field-error" : undefined}
        data-field-error={error ? "true" : undefined}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full rounded-xl border bg-surface-2 px-4 py-3 text-base text-white placeholder:text-muted-foreground outline-none focus:ring-2 focus:shadow-[0_0_12px_rgba(182,255,46,0.2)] transition-all sm:text-sm ${
          error ? "border-rose-500/60 focus:border-rose-400 focus:ring-rose-500/30" : "border-white/10 focus:border-primary/80 focus:ring-primary/40"
        }`}
      />
      {error && (
        <span id="field-error" role="alert" className="block text-xs font-semibold text-rose-400">
          {error}
        </span>
      )}
    </label>
  );
}

function Select({
  label, value, onChange, options, placeholder = "— Please Select —",
}: { label: string; value: string; onChange: (v: string) => void; options: string[]; placeholder?: string }) {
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
            {o || placeholder}
          </option>
        ))}
      </select>
    </label>
  );
}
