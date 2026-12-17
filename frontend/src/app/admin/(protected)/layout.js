import { requireAdmin } from "@/lib/adminAuth";
import AdminShell from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function AdminProtectedLayout({ children }) {
  const { profile } = await requireAdmin();

  return <AdminShell adminProfile={profile}>{children}</AdminShell>;
}
