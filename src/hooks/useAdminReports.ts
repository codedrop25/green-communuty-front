"use client";

import { useCallback, useRef, useState } from "react";
import { useResource } from "./useResource";
import { errorMessage } from "@/lib/api/client";
import { reportsApi, REPORT_STATUSES, type ReportDecision, type ReportSummary } from "@/lib/api/reports";

export function useAdminReports(page: number, reportId?: number) {
  const load = useCallback(async (signal: AbortSignal) => reportId
    ? [await reportsApi.detail(reportId, signal)] : reportsApi.list(page, signal), [page, reportId]);
  const resource = useResource(`admin-reports:${page}:${reportId}`, load);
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
      const result = await reportsApi.process(selection.report.report_id, selection.decision);
      setNotice(`신고 #${result.report_id} 처리 결과: ${REPORT_STATUSES[result.report_status]}`);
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
