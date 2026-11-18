import { AuthForm } from "@/components/auth/AuthForm";
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; withdrawn?: string }>;
}) {
  const params = await searchParams;
  return <AuthForm next={typeof params.next === "string" ? params.next : undefined} withdrawn={params.withdrawn === "1"} />;
}
