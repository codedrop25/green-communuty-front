import { RequireAdmin } from "@/components/auth/RequireAdmin";
import { AppShell } from "@/components/layout/AppShell";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <RequireAdmin><AppShell>{children}</AppShell></RequireAdmin>;
}
