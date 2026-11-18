"use client";

import { useRef, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { errorMessage } from "@/lib/api/client";

export function useWithdrawal() {
  const { withdraw } = useAuth();
  const [reason, setReason] = useState("");
  const [acknowledged, setAcknowledged] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const submitting = useRef(false);
  const valid = reason.trim().length > 0 && reason.length <= 255 && acknowledged;
  async function submit() {
    if (!valid || !confirming || submitting.current) return;
    submitting.current = true;
    setPending(true);
    setError("");
    try {
      await withdraw(reason);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }
  return { reason, setReason, acknowledged, setAcknowledged, confirming, pending, error, valid,
    open: () => { if (valid) { setError(""); setConfirming(true); } },
    close: () => { if (!submitting.current) setConfirming(false); }, submit };
}
