import { createFileRoute, notFound, Outlet } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

async function verifyAdminSession(): Promise<boolean> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) return false;

  if (session.user.user_metadata?.role === "admin") {
    return true;
  }

  const { data: roleRow } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", session.user.id)
    .eq("role", "admin")
    .maybeSingle();

  return Boolean(roleRow);
}

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    if (typeof window !== "undefined") {
      const isAdmin = await verifyAdminSession();
      if (!isAdmin) {
        localStorage.removeItem("qh_admin");
        localStorage.removeItem("qh_admin_email");
        // Cloaking: Never redirect to /auth (which leaks the admin portal location).
        // Render standard 404 as if the admin route does not exist.
        throw notFound();
      }
    }
  },
  component: () => <Outlet />,
});
