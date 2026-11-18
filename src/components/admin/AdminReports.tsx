"use client";

import Link from "next/link";
import { Flag } from "lucide-react";
import { Button } from "@/components/common/Button";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { Pagination } from "@/components/common/Pagination";
import { PostListSkeleton } from "@/components/common/Skeleton";
import { useAdminReports } from "@/hooks/useAdminReports";
import { reportCategoryLabel, type ReportSummary } from "@/lib/api/reports";

function targetLabel(report: ReportSummary) {
  if (report.report_content_type === "COMMENT") return `댓글 #${report.comment_id}`;
  if (report.report_content_type === "USER") return `회원 #${report.reported_user_id}`;
  return `게시글 #${report.post_id}`;
}

export function AdminReports({ page }: { page: number }) {
  const reports = useAdminReports(page);
  const { data, loading, error, selection } = reports;
  const accepting = selection?.decision === "ACCEPTED";
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-medium text-fg-muted">관리자</p>
          <h1 className="text-xl font-semibold tracking-tight">신고 관리</h1>
          <p className="mt-2 text-sm text-fg-muted">접수된 신고 내용을 확인하고 승인 또는 반려하세요.</p>
        </div>
        <Flag aria-hidden="true" className="mt-7 size-5 shrink-0 text-fg-muted" />
      </div>
      <p className="mt-6 rounded-md border border-border bg-surface-subtle px-4 py-3 text-[13px] leading-6 text-fg-secondary">
        같은 게시글·댓글·회원에 대한 대기 중 신고는 함께 처리됩니다. 승인해도 콘텐츠가 숨겨지거나 회원이 제재되지는 않습니다.
      </p>
      {reports.notice && <p role="status" className="mt-4 text-sm text-brand">{reports.notice}</p>}
      <section aria-label="대기 중 신고 목록" aria-busy={loading} className="mt-6">
        {loading ? (
          <div role="status"><span className="sr-only">신고 목록을 불러오고 있어요.</span><div aria-hidden="true"><PostListSkeleton /></div></div>
        ) : error ? (
          <div className="rounded-lg border border-border p-6">
            <p role="alert" className="text-sm text-danger">{error}</p>
            <Button className="mt-4" variant="secondary" onClick={reports.reload}>다시 시도</Button>
          </div>
        ) : data && (
          <>
            <p className="mb-3 text-xs text-fg-muted" role="status">대기 중 <span className="font-medium tabular-nums text-fg">{data.total.toLocaleString("ko-KR")}</span>건</p>
            {data.items.length === 0 ? (
              <div className="rounded-lg border border-border px-6 py-12 text-center">
                <p className="font-medium">{data.total > 0 ? "이 페이지에 표시할 신고가 없어요" : "대기 중인 신고가 없어요"}</p>
                <p className="mt-2 text-sm text-fg-muted">{data.total > 0 ? "신고 처리로 목록이 변경되었습니다. 첫 페이지에서 남은 신고를 확인해주세요." : "새로운 신고가 접수되면 이곳에서 확인할 수 있어요."}</p>
                {page > 1 && <Link href="/admin/reports" className="mt-4 inline-block text-[13px] underline">첫 페이지로 이동</Link>}
              </div>
            ) : (
              <ul className="divide-y divide-border-subtle overflow-hidden rounded-lg border border-border">
                {data.items.map((report) => (
                  <li key={report.report_id} className="p-4 sm:p-5">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded border border-border bg-surface-subtle px-2 py-0.5 text-fg-secondary">대기 중</span>
                      <span className="font-medium">{reportCategoryLabel(report.report_category)}</span>
                      <span className="text-fg-muted">신고 #{report.report_id}</span>
                      <time dateTime={report.created_at} className="text-fg-muted sm:ml-auto">{new Date(report.created_at).toLocaleString("ko-KR", { timeZone: "Asia/Seoul" })}</time>
                    </div>
                    <h2 className="mt-3 text-sm font-semibold">{targetLabel(report)}</h2>
                    <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-fg-secondary">{report.report_reason || "상세 사유가 입력되지 않았습니다."}</p>
                    <p className="mt-3 text-xs text-fg-muted">신고자 {report.reporter_user_id === null ? "탈퇴한 회원" : `#${report.reporter_user_id}`} · 대상 회원 #{report.reported_user_id}</p>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      {report.post_id !== null ? <Link href={`/community/all/${report.post_id}`} className="text-[13px] text-fg-secondary underline underline-offset-4">게시글에서 확인</Link> : <span className="text-xs text-fg-muted">연결된 게시글 없음</span>}
                      <div className="ml-auto flex gap-2">
                        <Button size="sm" variant="secondary" aria-label={`신고 ${report.report_id} 반려`} onClick={() => reports.select(report, "REJECTED")}>반려</Button>
                        <Button size="sm" aria-label={`신고 ${report.report_id} 승인`} onClick={() => reports.select(report, "ACCEPTED")}>승인</Button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {data.items.length > 0 && <Pagination page={data.page} size={data.size} currentCount={data.items.length} totalCount={data.total}
              totalPages={data.total_pages} href="/admin/reports" label="신고 목록 페이지" />}
          </>
        )}
      </section>
      <ConfirmDialog open={!!selection} title={`신고를 ${accepting ? "승인" : "반려"}할까요?`}
        description={selection ? `${targetLabel(selection.report)}에 대한 대기 중 신고가 모두 함께 ${accepting ? "승인" : "반려"}됩니다. 콘텐츠 숨김과 회원 제재는 적용되지 않습니다.` : ""}
        confirmLabel={accepting ? "승인하기" : "반려하기"} danger={false} pending={reports.pending}
        error={reports.processError} onClose={reports.close} onConfirm={() => void reports.confirm()} />
    </main>
  );
}
