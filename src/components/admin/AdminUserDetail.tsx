"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/common/Button";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { useAdminUser } from "@/hooks/useAdminUser";
import { adminListHref, USER_STATUSES } from "@/lib/api/admin";
import { AdminSanctions } from "./AdminSanctions";

export function AdminUserDetail({ id, page, keyword, reportId }: { id: number; page: number; keyword: string; reportId?: number }) {
  const state = useAdminUser(id);
  const user = state.user;
  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <Link href={adminListHref(keyword, page)} className="inline-flex items-center gap-1.5 text-[13px] text-fg-secondary hover:text-fg">
        <ArrowLeft aria-hidden="true" className="size-3.5" />회원 목록
      </Link>
      <div className="mt-6 flex items-center justify-between gap-4">
        <h1 className="text-xl font-semibold tracking-tight">회원 상세</h1>
        <Button variant="secondary" disabled={state.loading || state.pending} onClick={state.reload}>새로고침</Button>
      </div>
      {state.loading ? <p role="status" className="mt-8 text-sm text-fg-muted">회원 정보를 불러오고 있어요.</p>
        : state.loadError ? <p role="alert" className="mt-6 rounded-lg border border-border p-6 text-sm text-danger">{state.loadError}</p>
        : user && (
          <>
            <p className="mt-2 text-sm text-fg-muted">회원 #{user.user_id}의 정보와 이용 상태를 관리합니다.</p>
            <dl className="mt-8 divide-y divide-border-subtle rounded-lg border border-border">
              {[
                ["회원 ID", String(user.user_id)],
                ["이메일", user.user_email ?? "정보 없음 (탈퇴한 회원)"],
                ["닉네임", user.user_nickname ?? "탈퇴한 회원"],
                ["권한", user.user_role === "ADMIN" ? "관리자" : "일반 회원"],
              ].map(([label, value]) => (
                <div key={label} className="grid gap-2 px-5 py-4 sm:grid-cols-[100px_minmax(0,1fr)] sm:gap-4">
                  <dt className="text-[13px] text-fg-muted">{label}</dt>
                  <dd className="break-all text-sm font-medium">{value}</dd>
                </div>
              ))}
              <div className="grid gap-2 px-5 py-4 sm:grid-cols-[100px_minmax(0,1fr)] sm:gap-4">
                <dt className="text-[13px] text-fg-muted">이용 상태</dt>
                <dd><span className="inline-flex rounded bg-surface-muted px-2 py-0.5 text-xs font-medium">{USER_STATUSES[user.user_status]}</span></dd>
              </div>
            </dl>
            <section className="mt-8 border-t border-border pt-6" aria-labelledby="member-status-title">
              <h2 id="member-status-title" className="text-base font-semibold">이용 상태 변경</h2>
              <p className="mt-2 text-sm leading-6 text-fg-secondary">
                {state.isSelf ? "본인의 활성 상태는 변경할 수 없어요."
                  : !state.canChange ? "탈퇴로 회원 정보가 삭제된 계정은 활성 상태를 변경할 수 없어요."
                    : user.user_status < 8 ? "이용을 중지하면 해당 회원의 로그인과 서비스 이용이 제한됩니다."
                      : "활성화하면 해당 회원이 다시 로그인하여 서비스를 이용할 수 있습니다."}
              </p>
              {state.error && <p role="alert" className="mt-4 text-sm text-danger">{state.error}</p>}
              {state.message && <p role="status" className="mt-4 text-sm text-brand">{state.message}</p>}
              <Button className="mt-4" variant={user.user_status < 8 ? "danger" : "primary"}
                disabled={!state.canChange || state.pending} onClick={state.open}>
                {user.user_status < 8 ? "이용 중지" : "활성으로 변경"}
              </Button>
            </section>
            <ConfirmDialog open={state.targetStatus !== null} title={state.targetStatus === 1 ? "회원 이용을 다시 허용할까요?" : "회원 이용을 제한할까요?"}
              description={`${user.user_nickname ?? "탈퇴한 회원"} (#${user.user_id}) 회원을 ${state.targetStatus === 1 ? "활성" : "이용 중지"} 상태로 변경합니다.`}
              confirmLabel={state.targetStatus === 1 ? "활성으로 변경" : "이용 중지"}
              danger={state.targetStatus === 8} pending={state.pending} onClose={state.close} onConfirm={() => void state.confirm()} />
            <AdminSanctions key={`${id}:${reportId}`} userId={id} reportId={reportId} />
          </>
        )}
    </main>
  );
}
