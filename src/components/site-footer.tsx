import { Link, useLocation } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { QuickHireLogo } from "@/components/logo";
import { Phone, Mail, MapPin, Sparkles } from "lucide-react";
import { listOffers } from "@/lib/offers.functions";
import { hubPath, liveHubs } from "@/lib/job-hubs";

const footerOffersQO = queryOptions({
  queryKey: ["offers", "public"],
  queryFn: () => listOffers(),
  staleTime: 0,
});

export function SiteFooter() {
  const location = useLocation();
  if (
    location.pathname.startsWith("/admin") ||
    location.pathname.startsWith("/wave") ||
    location.pathname.startsWith("/c/")
  )
    return null;

  const isArabic = location.pathname === "/ar" || location.pathname.startsWith("/ar/");
  return <SiteFooterContent isArabic={isArabic} />;
}

function SiteFooterContent({ isArabic }: { isArabic: boolean }) {
  const { data: offers } = useSuspenseQuery(footerOffersQO);
  const hubs = liveHubs(offers.filter((offer) => offer.status !== "on_hold"));

  if (isArabic) {
    return (
      <footer dir="rtl" className="border-t border-white/[0.08] bg-[#0A0B0F]">
        <div className="mx-auto grid max-w-7xl gap-8 px-6 py-12 md:grid-cols-4 md:px-8">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <QuickHireLogo size={32} className="rounded-xl ring-1 ring-white/10" />
              <div className="font-display text-xl font-bold tracking-tight text-white">
                Quick<span className="text-primary">Hire</span>
              </div>
            </div>
            <p className="text-sm leading-loose text-muted-foreground">
              وظائف كول سنتر وخدمة عملاء وسيلز في مصر، بمرتب مكتوب، والشركة بتسمع صوتك بنفسها.
            </p>
          </div>

          <div className="space-y-3 text-sm">
            <div className="text-xs font-bold uppercase tracking-wider text-white">الموقع</div>
            <ul className="space-y-2 text-muted-foreground">
              <li><Link to="/ar/offers" className="hover:text-white">الوظائف</Link></li>
              <li><Link to="/ar/salaries" className="hover:text-white">المرتبات</Link></li>
              <li><Link to="/ar/resources" className="hover:text-white">موارد</Link></li>
              <li><Link to="/ar/about" className="hover:text-white">عننا</Link></li>
              <li><Link to="/ar/contact" className="hover:text-white">كلّمنا</Link></li>
              <li><Link to="/track" className="hover:text-white">تابع طلبك</Link></li>
            </ul>
          </div>

          <div className="space-y-3 text-sm">
            <div className="text-xs font-bold uppercase tracking-wider text-white">تصفح الوظائف</div>
            <ul className="space-y-2 text-xs text-zinc-300">
              {hubs.map((hub) => (
                <li key={hub.slug}>
                  <a href={hubPath(hub, "ar")} className="transition-colors hover:text-white">
                    {hub.ar.h1}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3 text-sm">
            <div className="text-xs font-bold uppercase tracking-wider text-white">تواصل</div>
            <Link to="/ar/contact" className="flex items-center gap-2 text-muted-foreground hover:text-white">
              <Mail className="size-4 text-primary" /> ابعتلنا رسالة من صفحة كلّمنا
            </Link>
            <a href="https://wa.me/201029324783" target="_blank" rel="noreferrer" className="flex items-center gap-2 text-muted-foreground hover:text-white">
              <Phone className="size-4 text-primary" /> كلّمنا على واتساب
            </a>
            <p className="text-xs text-muted-foreground">القاهرة، مصر</p>
          </div>
        </div>
        <div className="border-t border-white/[0.06] px-6 py-5 text-center text-xs text-muted-foreground md:px-8">
          © {new Date().getFullYear()} QuickHire Egypt
        </div>
      </footer>
    );
  }

  return (
    <footer dir="ltr" className="border-t border-white/[0.08] bg-[#0A0B0F] relative overflow-hidden">
      {/* Subtle midnight ambient glow */}
      <div className="absolute left-1/2 top-0 -translate-x-1/2 w-3/4 h-24 bg-primary/[0.03] blur-3xl pointer-events-none" />

      <div className="mx-auto grid max-w-7xl gap-12 px-6 py-18 md:grid-cols-5 md:px-8">
        <div className="md:col-span-2 space-y-5">
          <div className="flex items-center gap-3">
            <QuickHireLogo size={36} className="ring-1 ring-white/10 rounded-xl" />
            <div className="font-display text-2xl font-bold tracking-tight text-white">
              Quick<span className="text-primary">Hire</span>
            </div>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
            Egypt's premier recruitment and hiring platform for high-velocity sales, call center,
            and business development talent. Direct HR connection: your voice note goes straight to the hiring team.
          </p>
          <div className="space-y-2.5 text-sm text-muted-foreground pt-1">
            <div className="flex items-center gap-2.5 text-zinc-300">
              <MapPin className="size-4 shrink-0 text-primary" /> Cairo, Egypt
            </div>
            <Link to="/contact" className="flex items-center gap-2.5 text-zinc-300 hover:text-primary transition-colors">
              <Mail className="size-4 shrink-0 text-primary" /> Send us a message
            </Link>
            <a
              href="https://wa.me/201029324783"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2.5 text-zinc-300 hover:text-primary transition-colors group"
            >
              <Phone className="size-4 shrink-0 text-primary" />
              <span>Message us on WhatsApp</span>
            </a>
          </div>
        </div>

        <div>
          <div className="mb-4 text-xs font-bold uppercase tracking-wider text-white">Candidates</div>
          <ul className="space-y-3 text-sm text-muted-foreground">
            <li>
              <Link to="/offers" className="hover:text-white transition-colors">
                Browse Live Jobs
              </Link>
            </li>
            <li>
              <Link to="/track" className="hover:text-white transition-colors">
                Track Application
              </Link>
            </li>
            <li>
              <Link to="/salaries" className="hover:text-white transition-colors">
                Pay by Language
              </Link>
            </li>
            <li>
              <Link to="/resources" className="hover:text-white transition-colors">
                Guides &amp; Resources
              </Link>
            </li>
            <li>
              <Link to="/prep" className="hover:text-white transition-colors">
                Interview Prep Kit
              </Link>
            </li>
            <li>
              <Link to="/newsletter" className="hover:text-white transition-colors">
                The QuickHire Letter
              </Link>
            </li>
            <li>
              <Link to="/how-it-works" className="hover:text-white transition-colors">
                How It Works
              </Link>
            </li>
            <li>
              <Link to="/referrals" className="text-primary hover:underline font-semibold flex items-center gap-1.5">
                <span>Refer &amp; Earn Bounties</span>
                <span className="text-[10px] bg-primary/20 border border-primary/30 px-1.5 py-0.2 rounded-full">Cash</span>
              </Link>
            </li>
          </ul>

          <div className="mb-3 mt-8 text-xs font-bold uppercase tracking-wider text-white">Key Roles</div>
          <ul className="space-y-2 text-xs text-muted-foreground">
            {[
              "Inbound Customer Care",
              "Technical Support",
              "Outbound Sales & Upselling",
              "Renewals & Retention",
              "Cold Calling & SDR",
              "Back Office, Chat & Email",
            ].map((r) => (
              <li key={r} className="flex items-center gap-2">
                <span className="size-1 rounded-full bg-primary/70" />
                <span>{r}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <div className="mb-4 text-xs font-bold uppercase tracking-wider text-white">Browse jobs</div>
          <ul className="space-y-2 text-xs text-zinc-300">
            {hubs.map((hub) => (
              <li key={hub.slug}>
                <a href={hubPath(hub, "en")} className="transition-colors hover:text-white">
                  {hub.en.h1}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-6">
          <div>
            <div className="mb-4 text-xs font-bold uppercase tracking-wider text-white">Company</div>
            <ul className="space-y-3 text-sm text-muted-foreground">
              <li>
                <Link to="/about" className="hover:text-white transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white transition-colors">
                  Contact
                </Link>
              </li>
              <li>
                <Link to="/employer" className="hover:text-white transition-colors">
                  For Employers &amp; Pricing
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="hover:text-white transition-colors">
                  Privacy &amp; Terms
                </Link>
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-white/10 bg-surface-2 p-5 shadow-lg">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary">
              <Sparkles className="size-3.5" /> 100% Free For Candidates
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              QuickHire never charges candidates. We only earn a fee from vetted employers when you get successfully hired.
            </p>
          </div>
        </div>
      </div>

      <div className="border-t border-white/[0.06] bg-[#07080A] py-6 px-6 md:px-8">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <div>© {new Date().getFullYear()} QuickHire Egypt. All rights reserved.</div>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-primary animate-pulse" />
              <span>Operational & Hiring 24/7</span>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
