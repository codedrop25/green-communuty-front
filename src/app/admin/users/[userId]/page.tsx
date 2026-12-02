import { notFound } from "next/navigation";
import { AdminUserDetail } from "@/components/admin/AdminUserDetail";

export default async function AdminUserPage({ params, searchParams }: {
  params: Promise<{ userId: string }>;
  searchParams: Promise<{ page?: string; keyword?: string; report?: string }>;
}) {
  const { userId } = await params;
  const id = Number(userId);
  if (!/^\d+$/.test(userId) || !Number.isSafeInteger(id) || id < 1) notFound();
  const query = await searchParams;
  const page = Number(query.page);
  const reportId = Number(query.report);
  return <AdminUserDetail key={id} id={id}
    page={Number.isSafeInteger(page) && page > 0 ? page : 1}
    reportId={Number.isSafeInteger(reportId) && reportId > 0 ? reportId : undefined}
    keyword={typeof query.keyword === "string" ? query.keyword.trim() : ""} />;
}
