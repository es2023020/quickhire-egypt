import { createFileRoute, notFound, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

const ADMIN_SESSION_MAX_AGE_MS = 6 * 60 * 60 * 1000; // 6 hours

function isSessionExpired(): boolean {
  if (typeof window === "undefined") return true;
  const startedAt = localStorage.getItem("qh_admin_session");
  if (!startedAt) {
    // A signed-in admin whose start time was never written (storage cleared, a
    // different browser profile, a fresh tab) is not an expired one. Start the
    // clock now instead of booting them out with no explanation.
    localStorage.setItem("qh_admin_session", new Date().toISOString());
    return false;
  }
  const elapsed = Date.now() - new Date(startedAt).getTime();
  return Number.isNaN(elapsed) || elapsed >= ADMIN_SESSION_MAX_AGE_MS;
}

function clearAdminLocalState() {
  localStorage.removeItem("qh_admin");
  localStorage.removeItem("qh_admin_email");
  localStorage.removeItem("qh_admin_session");
}

async function verifyAdminSession(): Promise<boolean> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) return false;

  if (isSessionExpired()) {
    await supabase.auth.signOut();
    clearAdminLocalState();
    return false;
  }

  return session.user.app_metadata?.role === "admin";
}

function AuthenticatedAdminLayout() {
  const navigate = useNavigate();

  useEffect(() => {
    const interval = setInterval(async () => {
      if (isSessionExpired()) {
        await supabase.auth.signOut();
        clearAdminLocalState();
        toast.info("Admin session expired after 6 hours. Please sign in again.");
        navigate({ to: "/" });
      }
    }, 60 * 1000);

    return () => clearInterval(interval);
  }, [navigate]);

  return <Outlet />;
}

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    if (typeof window !== "undefined") {
      const isAdmin = await verifyAdminSession();
      if (!isAdmin) {
        clearAdminLocalState();
        // Cloaking: Never redirect to /auth (which leaks the admin portal location).
        // Render standard 404 as if the admin route does not exist.
        throw notFound();
      }
    }
  },
  component: AuthenticatedAdminLayout,
});
