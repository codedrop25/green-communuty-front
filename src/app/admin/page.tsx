import { AdminUsers } from "@/components/admin/AdminUsers";

export default async function AdminPage({ searchParams }: {
  searchParams: Promise<{ page?: string; keyword?: string }>;
}) {
  const query = await searchParams;
  const requestedPage = Number(query.page);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const keyword = typeof query.keyword === "string" ? query.keyword.trim() : "";
  return <AdminUsers key={`${page}:${keyword}`} page={page} keyword={keyword} />;
}
