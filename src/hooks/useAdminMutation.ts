"use client";

import { useRef, useState } from "react";
import { errorMessage } from "@/lib/api/client";

export function useAdminMutation() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const submitting = useRef(false);
  async function run(action: () => Promise<unknown>, successMessage: string) {
    if (submitting.current) return false;
    submitting.current = true;
    setPending(true);
    setError("");
    setMessage("");
    try {
      await action();
      setMessage(successMessage);
      return true;
    } catch (error) {
      setError(errorMessage(error));
      return false;
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }
  return { pending, error, message, run };
}
