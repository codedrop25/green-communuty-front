"use client";

import Link from "next/link";
import { Button } from "@/components/common/Button";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { useAdminPosts } from "@/hooks/useAdminPosts";
import { POST_STATUSES, type PostStatus } from "@/lib/api/admin";
import { formatDateTime } from "@/lib/utils/format";
import { AdminFeedback, AdminPage, AdminPager } from "./AdminPage";

export function AdminPosts({ page }: { page: number }) {
  const state = useAdminPosts(page);
  return <AdminPage title="게시글 관리" description="공개·숨김·삭제 상태를 변경하고 기존 게시글을 공지로 지정하세요.">
    <AdminFeedback loading={state.loading} error={state.error} reload={state.reload} message={state.mutation.message} />
    {state.data && <>
      {!state.data.length && <p className="py-10 text-center text-fg-muted">이 페이지에 표시할 게시글이 없어요.</p>}
      <ul className="divide-y divide-border rounded-lg border border-border">
        {state.data.map((post) => <li key={post.post_id} className="space-y-3 p-5">
          <div className="flex flex-wrap gap-2 text-xs text-fg-muted">
            <span>#{post.post_id}</span><span>{POST_STATUSES[post.post_status]}</span>{post.post_is_notice && <span className="text-brand">공지</span>}
            <span className="sm:ml-auto">{formatDateTime(post.created_at)}</span>
          </div>
          <h2 className="break-words font-medium">{post.post_title}</h2>
          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/admin/users/${post.author_id}`} className="mr-2 text-sm underline">작성자 #{post.author_id}</Link>
            {post.post_status === "PUBLISHED" && <Link href={`/community/all/${post.post_id}`} className="mr-2 text-sm underline">게시글 보기</Link>}
            {(Object.keys(POST_STATUSES) as PostStatus[]).filter((status) => status !== post.post_status).map((status) =>
              <Button key={status} size="sm" variant={status === "DELETED" ? "danger" : "secondary"} disabled={state.mutation.pending}
                onClick={() => state.select({ post, status })}>{POST_STATUSES[status]}</Button>)}
            <Button size="sm" variant="secondary" disabled={state.mutation.pending} onClick={() => state.select({ post, notice: !post.post_is_notice })}>
              {post.post_is_notice ? "공지 해제" : "공지로 지정"}
            </Button>
          </div>
        </li>)}
      </ul>
      <AdminPager page={page} count={state.data.length} href="/admin/posts" />
    </>}
    <ConfirmDialog open={!!state.selection} title={`${state.actionLabel}할까요?`}
      description={`게시글 #${state.selection?.post.post_id ?? ""} ${state.selection?.post.post_title ?? ""}`}
      confirmLabel={state.actionLabel} danger={!!state.selection && "status" in state.selection && state.selection.status === "DELETED"}
      pending={state.mutation.pending} error={state.mutation.error} onClose={state.close} onConfirm={() => void state.confirm()} />
  </AdminPage>;
}
