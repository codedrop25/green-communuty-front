"use client";

import { useCallback, useState } from "react";
import { adminApi, type AdminSanction, type SanctionType } from "@/lib/api/admin";
import { useResource } from "./useResource";
import { useAdminMutation } from "./useAdminMutation";

export function useAdminSanctions(userId: number, initialReportId?: number) {
  const load = useCallback((signal: AbortSignal) => adminApi.sanctions(userId, signal), [userId]);
  const resource = useResource(`admin-sanctions:${userId}`, load);
  const mutation = useAdminMutation();
  const [reportId, setReportId] = useState(initialReportId ? String(initialReportId) : "");
  const [type, setType] = useState<SanctionType>("WARNING");
  const [reason, setReason] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [revoking, setRevoking] = useState<AdminSanction | null>(null);
  async function create() {
    const success = await mutation.run(async () => {
      const report = Number(reportId);
      if (!Number.isSafeInteger(report) || report < 1) throw new Error("근거 신고 번호를 입력해주세요.");
      if (!reason.trim() || reason.trim().length > 500) throw new Error("제재 사유를 1~500자로 입력해주세요.");
      let expiration: string | null = null;
      if (type === "SUSPENDED") {
        const date = new Date(`${expiresAt}:00+09:00`);
        if (!Number.isFinite(date.getTime()) || date.getTime() <= Date.now()) throw new Error("정지 만료 시각을 현재보다 이후로 지정해주세요.");
        expiration = date.toISOString();
      }
      return adminApi.createSanction(userId, { report_id: report, user_sanction_type: type, user_sanction_reason: reason.trim(), expires_at: expiration });
    }, "제재 기록을 등록했어요.");
    if (success) { setReason(""); setReportId(""); setExpiresAt(""); resource.reload(); }
  }
  async function revoke() {
    if (!revoking) return;
    const success = await mutation.run(() => adminApi.revokeSanction(revoking.user_sanction_id), "제재를 해제했어요.");
    if (success) { setRevoking(null); resource.reload(); }
  }
  return { ...resource, mutation, reportId, setReportId, type, setType, reason, setReason, expiresAt, setExpiresAt,
    create, revoking, selectRevoke: setRevoking, revoke, close: () => { if (!mutation.pending) setRevoking(null); } };
}
