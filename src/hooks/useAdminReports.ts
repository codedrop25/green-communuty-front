"use client";

import { useCallback, useRef, useState } from "react";
import { useResource } from "./useResource";
import { errorMessage } from "@/lib/api/client";
import { reportsApi, type ReportDecision, type ReportSummary } from "@/lib/api/reports";

export function useAdminReports(page: number) {
  const load = useCallback((signal: AbortSignal) => reportsApi.pending(page, signal), [page]);
  const resource = useResource(`admin-reports:${page}`, load);
  const [selection, setSelection] = useState<{ report: ReportSummary; decision: ReportDecision } | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const submitting = useRef(false);

  function select(report: ReportSummary, decision: ReportDecision) {
    setError("");
    setSelection({ report, decision });
  }
  function close() {
    if (!submitting.current) setSelection(null);
  }
  async function confirm() {
    if (!selection || submitting.current) return;
    submitting.current = true;
    setPending(true);
    setError("");
    try {
      await reportsApi.process(selection.report.report_id, selection.decision);
      setNotice(`신고를 ${selection.decision === "ACCEPTED" ? "승인" : "반려"}했습니다. 같은 대상의 대기 중 신고도 함께 처리되었습니다.`);
      setSelection(null);
      resource.reload();
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }
  return { ...resource, selection, pending, processError: error, notice, select, close, confirm };
}
