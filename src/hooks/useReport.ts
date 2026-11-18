"use client";

import { useRef, useState } from "react";
import { reportsApi, type ReportCategory, type ReportTarget } from "@/lib/api/reports";
import { errorMessage } from "@/lib/api/client";

export function useReport(target: ReportTarget) {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<ReportCategory | "">("");
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const submitting = useRef(false);
  async function submit() {
    if (!category || submitting.current || submitted) return;
    submitting.current = true;
    setPending(true);
    setError("");
    try {
      await reportsApi.create(target, category, reason);
      setSubmitted(true);
      setOpen(false);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }
  return {
    open, category, setCategory, reason, setReason, pending, submitted, error, submit,
    show: () => { if (!submitted) { setError(""); setOpen(true); } },
    close: () => { if (!submitting.current) setOpen(false); },
  };
}
