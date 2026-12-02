"use client";

import { useRef, useState } from "react";
import { authApi } from "@/lib/api/auth";
import { errorMessage } from "@/lib/api/client";

export function useEmailVerification() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [verified, setVerified] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const submitting = useRef(false);
  function changeEmail(value: string) {
    if (submitting.current) return;
    setEmail(value);
    setCode("");
    setSent(false);
    setVerified(false);
    setError("");
    setMessage("");
  }
  async function request(verify: boolean) {
    if (submitting.current || verified) return;
    submitting.current = true;
    setPending(true);
    setError("");
    setMessage("");
    try {
      if (verify) {
        if (!/^[0-9]{6}$/.test(code)) throw new Error("인증번호 6자리를 입력해주세요.");
        const result = await authApi.verifyEmailCode(email, code);
        setVerified(true);
        setMessage(result.message);
      } else {
        const result = await authApi.sendEmailCode(email);
        setSent(true);
        setCode("");
        setMessage(`${result.message} 5분 이내에 입력해주세요.`);
      }
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }
  return { email, changeEmail, code, setCode, sent, verified, pending, error, message,
    send: () => request(false), verify: () => request(true) };
}
