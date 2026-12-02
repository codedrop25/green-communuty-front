import { AdminPosts } from "@/components/admin/AdminPosts";

export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const query = await searchParams;
  const value = Number(query.page);
  const page = Number.isSafeInteger(value) && value > 0 ? value : 1;
  return <AdminPosts key={page} page={page} />;
}
