import { AdminNotices } from "@/components/admin/AdminNotices";

export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const query = await searchParams;
  const value = Number(query.page);
  const page = Number.isSafeInteger(value) && value > 0 ? value : 1;
  return <AdminNotices key={page} page={page} />;
}
