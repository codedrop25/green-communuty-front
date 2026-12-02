"use client";

import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { RequireAuth } from "./RequireAuth";

export function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  return (
    <RequireAuth>
      {user?.user_role === "ADMIN" && [0, 1, 2, 3].includes(user.user_status) ? children : (
        <main className="mx-auto max-w-lg px-6 py-16 text-center">
          <h1 className="text-xl font-semibold">관리자 권한이 필요해요</h1>
          <p className="mt-3 text-sm text-fg-muted">이 페이지는 관리자만 이용할 수 있어요.</p>
          <Link href="/community/all" className="mt-6 inline-flex h-9 items-center rounded-md bg-primary px-4 text-[13px] font-medium text-white hover:bg-primary-hover">커뮤니티로 돌아가기</Link>
        </main>
      )}
    </RequireAuth>
  );
}
