"use client";

import { useCallback } from "react";
import { communityApi } from "@/lib/api/community";
import { useResource } from "@/hooks/useResource";
import { useAuth } from "@/contexts/AuthContext";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { Pagination } from "@/components/common/Pagination";
import { PostListSkeleton } from "@/components/common/Skeleton";
import { PostList } from "@/components/post/PostList";
import { RightRail } from "@/components/layout/RightRail";
import Link from "next/link";
import { Input } from "@/components/common/FormControls";

export function BoardFeed({ page, keyword = "" }: { page: number; keyword?: string }) {
  const { user } = useAuth();
  const loader = useCallback(
    (signal: AbortSignal) => communityApi.posts(page, signal, keyword),
    [page, keyword],
  );
  const { data, error, loading, reload } = useResource(
    `posts:${user?.user_id}:${page}:${keyword}`,
    loader,
    !!user,
  );
  return (
    <RequireAuth>
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-8 sm:px-6 xl:grid-cols-[minmax(0,1fr)_260px]">
        <main className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight">전체 게시글</h1>
          <p className="mt-1 text-fg-muted">이웃과 나누는 일상의 이야기</p>
          <form action="/community/all" role="search" className="mt-5 flex gap-2">
            <Input key={keyword} name="keyword" aria-label="게시글 제목 및 내용 검색" placeholder="제목과 내용 검색" defaultValue={keyword} maxLength={100} />
            <Button type="submit" className="shrink-0">검색</Button>
            {keyword && <Link href="/community/all" className="shrink-0 self-center text-sm underline">초기화</Link>}
          </form>
          {keyword && <p className="mt-3 text-sm text-fg-muted">“{keyword}” 검색 결과</p>}
          <div className="mt-6 flex items-center justify-between text-sm">
            <span className="font-medium">최신순</span>
            {data && (
              <span className="text-fg-muted">
                {data.total.toLocaleString("ko-KR")}개의 글
              </span>
            )}
          </div>
          {loading ? (
            <PostListSkeleton />
          ) : error ? (
            <div className="mt-6">
              <p role="alert" className="mb-3 text-danger">
                {error}
              </p>
              <Button onClick={reload}>다시 시도</Button>
            </div>
          ) : (
            data && (
              <>
                {data.items.length || data.notices.length ? (
                  <PostList posts={data.items} notices={data.notices} />
                ) : (
                  keyword ? <p className="py-12 text-center text-fg-muted">검색 결과가 없어요. 다른 검색어로 시도해주세요.</p> : <EmptyState />
                )}
                <Pagination
                  page={data.page}
                  size={data.size}
                  currentCount={data.items.length}
                  totalCount={data.total}
                  totalPages={data.total_pages}
                  href={keyword ? `/community/all?${new URLSearchParams({ keyword })}` : "/community/all"}
                />
              </>
            )
          )}
        </main>
        <RightRail />
      </div>
    </RequireAuth>
  );
}
