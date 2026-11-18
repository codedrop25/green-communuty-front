import { AdminReports } from "@/components/admin/AdminReports";

export default async function AdminReportsPage({ searchParams }: {
  searchParams: Promise<{ page?: string }>;
}) {
  const query = await searchParams;
  const requestedPage = Number(query.page);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  return <AdminReports key={page} page={page} />;
}
