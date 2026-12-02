"use client";

import Link from "next/link";
import { Button } from "@/components/common/Button";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { FieldLabel, Input, Select, Textarea } from "@/components/common/FormControls";
import { useAdminSanctions } from "@/hooks/useAdminSanctions";
import { SANCTION_TYPES, type SanctionType } from "@/lib/api/admin";
import { formatDateTime } from "@/lib/utils/format";
import { AdminFeedback } from "./AdminPage";

export function AdminSanctions({ userId, reportId }: { userId: number; reportId?: number }) {
  const state = useAdminSanctions(userId, reportId);
  return <section className="mt-10 space-y-5 border-t border-border pt-6" aria-labelledby="sanctions-title">
    <h2 id="sanctions-title" className="text-base font-semibold">회원 제재</h2>
    <p className="text-sm leading-6 text-fg-muted">대상 회원의 신고를 근거로 제재 기록을 등록하거나 해제합니다. 로그인 제한은 위의 이용 상태에서 별도로 관리하세요.</p>
    <form className="space-y-4 rounded-lg border border-border p-5" onSubmit={(event) => { event.preventDefault(); void state.create(); }}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><FieldLabel htmlFor="sanction-report">근거 신고 번호</FieldLabel><Input id="sanction-report" type="number" min={1} step={1} required className="mt-2" value={state.reportId} disabled={state.mutation.pending} onChange={(event) => state.setReportId(event.target.value)} /></div>
        <div><FieldLabel htmlFor="sanction-type">제재 유형</FieldLabel><Select id="sanction-type" className="mt-2" value={state.type} disabled={state.mutation.pending} onChange={(event) => state.setType(event.target.value as SanctionType)}>
          {(Object.keys(SANCTION_TYPES) as SanctionType[]).map((type) => <option key={type} value={type}>{SANCTION_TYPES[type]}</option>)}
        </Select></div>
      </div>
      {state.type === "SUSPENDED" && <div><FieldLabel htmlFor="sanction-expiration">만료 시각 (한국 시간)</FieldLabel><Input id="sanction-expiration" className="mt-2" type="datetime-local" required value={state.expiresAt} disabled={state.mutation.pending} onChange={(event) => state.setExpiresAt(event.target.value)} /></div>}
      <div><FieldLabel htmlFor="sanction-reason">제재 사유</FieldLabel><Textarea id="sanction-reason" className="mt-2" rows={3} required maxLength={500} value={state.reason} disabled={state.mutation.pending} onChange={(event) => state.setReason(event.target.value)} /></div>
      <Button type="submit" loading={state.mutation.pending} disabled={!state.reason.trim()}>제재 등록</Button>
    </form>
    <AdminFeedback error={!state.revoking ? state.mutation.error : undefined} message={state.mutation.message} />
    <AdminFeedback loading={state.loading} error={state.error} reload={state.reload} />
    {state.data && <ul className="space-y-3">
      {!state.data.length && <li className="py-6 text-sm text-fg-muted">제재 이력이 없어요.</li>}
      {state.data.map((sanction) => <li key={sanction.user_sanction_id} className="space-y-3 rounded-lg border border-border p-5">
        <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-sm font-semibold">{SANCTION_TYPES[sanction.user_sanction_type]} · #{sanction.user_sanction_id}{sanction.revoked_at && " · 해제됨"}</h3>
          {!sanction.revoked_at && <Button size="sm" variant="secondary" disabled={state.mutation.pending} onClick={() => state.selectRevoke(sanction)}>제재 해제</Button>}</div>
        <p className="whitespace-pre-wrap break-words text-sm">{sanction.user_sanction_reason}</p>
        <p className="text-xs leading-6 text-fg-muted"><Link className="underline" href={`/admin/reports/${sanction.report_id}`}>근거 신고 #{sanction.report_id}</Link> · 등록 {formatDateTime(sanction.created_at)}<br />
          만료 {sanction.expires_at ? formatDateTime(sanction.expires_at) : "없음"}
          {sanction.revoked_at && ` · 해제 ${formatDateTime(sanction.revoked_at)} (관리자 #${sanction.revoked_by_id})`}</p>
      </li>)}
    </ul>}
    <ConfirmDialog open={!!state.revoking} title="제재를 해제할까요?" description={`제재 #${state.revoking?.user_sanction_id ?? ""}의 해제 시각과 처리 관리자가 기록됩니다.`} confirmLabel="해제하기" danger={false}
      pending={state.mutation.pending} error={state.mutation.error} onClose={state.close} onConfirm={() => void state.revoke()} />
  </section>;
}
