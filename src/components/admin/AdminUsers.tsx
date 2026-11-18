"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronRight, Search, Users } from "lucide-react";
import { Button } from "@/components/common/Button";
import { FieldLabel, Input } from "@/components/common/FormControls";
import { Pagination } from "@/components/common/Pagination";
import { PostListSkeleton } from "@/components/common/Skeleton";
import { useAdminUsers } from "@/hooks/useAdminUsers";
import { adminListHref } from "@/lib/api/admin";

export function AdminUsers({ page, keyword }: { page: number; keyword: string }) {
  const router = useRouter();
  const [search, setSearch] = useState(keyword);
  const { data, error, loading, reload } = useAdminUsers(page, keyword);
  const detailQuery = new URLSearchParams();
  if (keyword) detailQuery.set("keyword", keyword);
  if (page > 1) detailQuery.set("page", String(page));
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-medium text-fg-muted">관리자</p>
          <h1 className="text-xl font-semibold tracking-tight">회원 관리</h1>
          <p className="mt-2 text-sm text-fg-muted">회원을 검색하고 상세 정보와 이용 상태를 확인하세요.</p>
        </div>
        <Users aria-hidden="true" className="mt-7 size-5 shrink-0 text-fg-muted" />
      </div>
      <form className="mt-8" onSubmit={(event) => { event.preventDefault(); router.push(adminListHref(search)); }}>
        <FieldLabel htmlFor="member-search">닉네임 검색</FieldLabel>
        <div className="mt-2 flex max-w-lg items-center gap-2">
          <Input id="member-search" type="search" placeholder="닉네임으로 회원 검색" value={search}
            onChange={(event) => setSearch(event.target.value)} />
          <Button type="submit" className="h-9 shrink-0" leftIcon={<Search aria-hidden="true" className="size-4" />}>검색</Button>
          {keyword && <Link href="/admin" className="shrink-0 px-2 text-[13px] text-fg-secondary underline">초기화</Link>}
        </div>
      </form>
      <section aria-label="회원 목록" aria-busy={loading} className="mt-6">
        {loading ? (
          <div role="status">
            <span className="sr-only">회원 목록을 불러오고 있어요.</span>
            <div aria-hidden="true"><PostListSkeleton /></div>
          </div>
        ) : error ? (
          <div className="rounded-lg border border-border p-6">
            <p role="alert" className="text-sm text-danger">{error}</p>
            <Button className="mt-4" variant="secondary" onClick={reload}>다시 시도</Button>
          </div>
        ) : data && (
          <>
            <p className="mb-3 break-words text-xs text-fg-muted" role="status">
              {keyword ? `“${keyword}” 검색 결과` : "전체 회원"} <span className="font-medium tabular-nums text-fg">{data.total.toLocaleString("ko-KR")}</span>명
            </p>
            {data.items.length === 0 ? (
              <div className="rounded-lg border border-border px-6 py-12 text-center">
                <p className="font-medium">{keyword ? "검색 결과가 없어요" : "표시할 회원이 없어요"}</p>
                <p className="mt-2 text-sm text-fg-muted">{keyword ? "다른 닉네임으로 검색해보세요." : "회원이 등록되면 이곳에서 확인할 수 있어요."}</p>
                {page > 1 && <Link href={adminListHref(keyword)} className="mt-4 inline-block text-[13px] underline">첫 페이지로 이동</Link>}
              </div>
            ) : (
              <div className="overflow-hidden rounded-lg border border-border">
                <div className="grid grid-cols-[56px_minmax(0,1fr)_auto] gap-3 border-b border-border bg-surface-subtle px-4 py-3 text-xs text-fg-muted sm:grid-cols-[80px_minmax(0,1fr)_auto]">
                  <span>회원 ID</span><span>이메일</span><span>상세</span>
                </div>
                <ul className="divide-y divide-border-subtle">
                  {data.items.map((user) => (
                    <li key={user.user_id}>
                      <Link href={`/admin/users/${user.user_id}${detailQuery.size ? `?${detailQuery}` : ""}`}
                        aria-label={`회원 ${user.user_id} ${user.user_email ?? "탈퇴한 회원"} 상세보기`}
                        className="grid min-h-16 grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 hover:bg-surface-subtle sm:grid-cols-[80px_minmax(0,1fr)_auto]">
                        <span className="text-xs tabular-nums text-fg-muted">{user.user_id}</span>
                        <span className="break-all text-sm font-medium">{user.user_email ?? "탈퇴한 회원"}</span>
                        <ChevronRight aria-hidden="true" className="size-4 text-fg-muted" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <Pagination page={data.page} size={data.size} currentCount={data.items.length}
              totalCount={data.total} totalPages={data.total_pages} href={adminListHref(keyword)} label="회원 목록 페이지" />
          </>
        )}
      </section>
    </main>
  );
}
