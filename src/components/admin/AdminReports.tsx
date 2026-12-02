"use client";

import Link from "next/link";
import { Button } from "@/components/common/Button";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { useAdminReports } from "@/hooks/useAdminReports";
import { reportCategoryLabel, REPORT_STATUSES } from "@/lib/api/reports";
import { formatDateTime } from "@/lib/utils/format";
import { AdminFeedback, AdminPage, AdminPager } from "./AdminPage";

export function AdminReports({ page, reportId }: { page: number; reportId?: number }) {
  const state = useAdminReports(page, reportId);
  const { data, selection } = state;
  const accepting = selection?.decision === "ACCEPTED";
  return <AdminPage title={reportId ? `신고 #${reportId}` : "신고 관리"} description="신고 당시의 내용과 처리 이력을 확인하고, 대기 중인 신고를 승인하거나 반려하세요.">
    {reportId && <Link href="/admin/reports" className="text-sm underline">신고 목록</Link>}
    <p className="rounded-md border border-border bg-surface-subtle p-4 text-sm text-fg-secondary">신고는 건별로 처리됩니다. 콘텐츠 숨김은 게시글 관리에서, 회원 제재는 대상 회원 상세에서 별도로 관리할 수 있어요.</p>
    <AdminFeedback loading={state.loading} error={state.error} message={state.notice} reload={state.reload} />
    {data && <>
      {!data.length && <p className="py-10 text-center text-fg-muted">이 페이지에 표시할 신고가 없어요.</p>}
      <ul className="space-y-4">
        {data.map((report) => <li key={report.report_id} className="rounded-lg border border-border p-5">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded bg-surface-muted px-2 py-1">{REPORT_STATUSES[report.report_status]}</span>
            <span>{reportCategoryLabel(report.report_category)}</span>
            <Link href={`/admin/reports/${report.report_id}`} className="underline">신고 #{report.report_id}</Link>
            <span className="text-fg-muted sm:ml-auto">{formatDateTime(report.created_at)}</span>
          </div>
          <h2 className="mt-4 font-medium">{report.post_title || (report.report_content_type === "COMMENT" ? `댓글 #${report.comment_id}` : `회원 #${report.reported_user_id}`)}</h2>
          <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6">{report.report_reason || "상세 신고 사유 없음"}</p>
          <details className="mt-4 rounded-md bg-surface-subtle p-3 text-sm" open={!!reportId}>
            <summary className="cursor-pointer text-fg-secondary">신고 당시 콘텐츠</summary>
            <p className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap break-words leading-6">{report.comment_content ?? report.post_content ?? "저장된 콘텐츠가 없습니다."}</p>
          </details>
          <p className="mt-4 text-xs text-fg-muted">신고자 {report.reporter_user_id === null ? "탈퇴한 회원" : `#${report.reporter_user_id}`}
            {report.processed_at && ` · 처리자 #${report.reviewer_user_id} · ${formatDateTime(report.processed_at)}`}</p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Link className="text-sm underline" href={`/admin/users/${report.reported_user_id}?report=${report.report_id}`}>대상 회원 · 제재 관리</Link>
            {report.post_id !== null && <Link className="text-sm underline" href={`/community/all/${report.post_id}`}>게시글 보기</Link>}
            {report.report_status === "PENDING" && <div className="ml-auto flex gap-2">
              <Button size="sm" variant="secondary" disabled={state.pending} onClick={() => state.select(report, "REJECTED")}>반려</Button>
              <Button size="sm" disabled={state.pending} onClick={() => state.select(report, "ACCEPTED")}>승인</Button>
            </div>}
          </div>
        </li>)}
      </ul>
      {!reportId && <AdminPager page={page} count={data.length} href="/admin/reports" />}
    </>}
    <ConfirmDialog open={!!selection} title={`신고를 ${accepting ? "승인" : "반려"}할까요?`}
      description={`신고 #${selection?.report.report_id ?? ""} 한 건을 처리합니다. 콘텐츠와 회원 이용 상태는 변경되지 않습니다.`}
      confirmLabel={accepting ? "승인하기" : "반려하기"} danger={false} pending={state.pending}
      error={state.processError} onClose={state.close} onConfirm={() => void state.confirm()} />
  </AdminPage>;
}
