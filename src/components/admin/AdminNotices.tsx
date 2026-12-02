"use client";

import { useState } from "react";
import { Button } from "@/components/common/Button";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { FieldLabel, Input, Textarea } from "@/components/common/FormControls";
import { useAdminNotices } from "@/hooks/useAdminNotices";
import { POST_STATUSES, type AdminNotice, type NoticeInput, type PostStatus } from "@/lib/api/admin";
import { formatDateTime } from "@/lib/utils/format";
import { AdminFeedback, AdminPage, AdminPager } from "./AdminPage";

function NoticeForm({ notice, pending, save, cancel }: { notice: AdminNotice | "new"; pending: boolean; save: (data: NoticeInput) => Promise<void>; cancel: () => void }) {
  const [title, setTitle] = useState(notice === "new" ? "" : notice.post_title);
  const [content, setContent] = useState(notice === "new" ? "" : notice.post_content);
  return <form className="space-y-4 rounded-lg border border-border p-5" onSubmit={(event) => { event.preventDefault(); void save({ post_title: title, post_content: content }); }}>
    <h2 className="font-semibold">{notice === "new" ? "새 공지 작성" : `공지 #${notice.post_id} 수정`}</h2>
    <div><FieldLabel htmlFor="notice-title">제목</FieldLabel><Input id="notice-title" className="mt-2" required maxLength={200} value={title} disabled={pending} onChange={(event) => setTitle(event.target.value)} /></div>
    <div><FieldLabel htmlFor="notice-content">본문</FieldLabel><Textarea id="notice-content" className="mt-2" rows={8} required value={content} disabled={pending} onChange={(event) => setContent(event.target.value)} /></div>
    <div className="flex gap-2"><Button type="submit" loading={pending} disabled={!title.trim() || !content.trim()}>저장</Button><Button type="button" variant="secondary" disabled={pending} onClick={cancel}>취소</Button></div>
  </form>;
}

export function AdminNotices({ page }: { page: number }) {
  const state = useAdminNotices(page);
  return <AdminPage title="공지 관리" description="새 공지를 작성하고 제목·본문·공개 상태를 관리하세요.">
    <Button disabled={state.mutation.pending || !!state.editing} onClick={() => state.edit("new")}>새 공지 작성</Button>
    {state.editing && <NoticeForm key={state.editing === "new" ? "new" : state.editing.post_id} notice={state.editing} pending={state.mutation.pending} save={state.save} cancel={state.close} />}
    <AdminFeedback error={!state.selection ? state.mutation.error : undefined} message={state.mutation.message} />
    <AdminFeedback loading={state.loading} error={state.error} reload={state.reload} />
    {state.data && <>
      {!state.data.length && <p className="py-10 text-center text-fg-muted">이 페이지에 표시할 공지가 없어요.</p>}
      <ul className="space-y-4">{state.data.map((notice) => <li key={notice.post_id} className="rounded-lg border border-border p-5">
        <p className="text-xs text-fg-muted">#{notice.post_id} · {POST_STATUSES[notice.post_status]} · {formatDateTime(notice.updated_at)}</p>
        <h2 className="mt-3 break-words font-semibold">{notice.post_title}</h2>
        <p className="mt-3 max-h-48 overflow-auto whitespace-pre-wrap break-words text-sm leading-6 text-fg-secondary">{notice.post_content}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" disabled={state.mutation.pending || !!state.editing} onClick={() => state.edit(notice)}>수정</Button>
          {(Object.keys(POST_STATUSES) as PostStatus[]).filter((status) => status !== notice.post_status).map((status) => <Button key={status} size="sm" variant={status === "DELETED" ? "danger" : "secondary"} disabled={state.mutation.pending || !!state.editing} onClick={() => state.select({ notice, status })}>{POST_STATUSES[status]}</Button>)}
        </div>
      </li>)}</ul>
      <AdminPager page={page} count={state.data.length} href="/admin/notices" />
    </>}
    <ConfirmDialog open={!!state.selection} title="공지 상태를 변경할까요?"
      description={state.selection ? `공지 #${state.selection.notice.post_id}을 ${POST_STATUSES[state.selection.status]} 상태로 변경합니다.` : ""}
      confirmLabel="변경하기" danger={state.selection?.status === "DELETED"} pending={state.mutation.pending} error={state.mutation.error}
      onClose={state.close} onConfirm={() => void state.confirm()} />
  </AdminPage>;
}
