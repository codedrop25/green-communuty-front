"use client";

import Link from "next/link";
import { useAdminLogs } from "@/hooks/useAdminLogs";
import { formatDateTime } from "@/lib/utils/format";
import { AdminFeedback, AdminPage, AdminPager } from "./AdminPage";

const actions: Record<string, string> = {
  "sanction.create": "회원 제재 등록", "sanction.revoke": "회원 제재 해제", "report.resolve": "신고 처리",
  "post.update_status": "게시글 상태 변경", "notice.mark": "공지 지정", "notice.unmark": "공지 해제",
  "notice.create": "공지 작성", "notice.update": "공지 수정",
};
const targets: Record<string, string> = { user: "회원", user_sanction: "제재", report: "신고", post: "게시글" };

export function AdminLogs({ page }: { page: number }) {
  const state = useAdminLogs(page);
  return <AdminPage title="관리자 활동 로그" description="관리 작업의 대상과 처리 시각을 최신순으로 확인하세요.">
    <AdminFeedback loading={state.loading} error={state.error} reload={state.reload} />
    {state.data && <>
      {!state.data.length && <p className="py-10 text-center text-fg-muted">이 페이지에 표시할 활동 로그가 없어요.</p>}
      <ul className="divide-y divide-border rounded-lg border border-border">{state.data.map((log) => <li key={log.log_id} className="flex flex-wrap items-start justify-between gap-3 p-5">
        <div><p className="text-sm font-medium">{actions[log.action] ?? log.action}</p>
          <p className="mt-2 text-xs text-fg-muted"><Link href={`/admin/users/${log.admin_id}`} className="underline">관리자 #{log.admin_id}</Link>
            {log.target_type && ` · ${targets[log.target_type] ?? log.target_type} #${log.target_id ?? "—"}`} · 로그 #{log.log_id}</p></div>
        <span className="text-xs text-fg-muted">{formatDateTime(log.created_at)}</span>
      </li>)}</ul>
      <AdminPager page={page} count={state.data.length} href="/admin/logs" />
    </>}
  </AdminPage>;
}
