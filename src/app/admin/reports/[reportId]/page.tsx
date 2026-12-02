import { notFound } from "next/navigation";
import { AdminReports } from "@/components/admin/AdminReports";

export default async function ReportPage({ params }: { params: Promise<{ reportId: string }> }) {
  const { reportId } = await params;
  const id = Number(reportId);
  if (!/^\d+$/.test(reportId) || !Number.isSafeInteger(id) || id < 1) notFound();
  return <AdminReports key={id} page={1} reportId={id} />;
}
