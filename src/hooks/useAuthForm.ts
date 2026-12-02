"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { authApi } from "@/lib/api/auth";
import { errorMessage } from "@/lib/api/client";
import { loginDestination } from "@/lib/utils/navigation";
import { useEmailVerification } from "./useEmailVerification";

export function useAuthForm(signup: boolean, next: string) {
  const { login, loading } = useAuth();
  const router = useRouter();
  const verification = useEmailVerification();
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [nickname, setNickname] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [registered, setRegistered] = useState(false);
  const submitting = useRef(false);
  const destination = loginDestination(next);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (submitting.current || loading || verification.pending) return;
    submitting.current = true;
    setPending(true);
    setError("");
    try {
      if (new TextEncoder().encode(password).length > 72)
        throw new Error("비밀번호는 UTF-8 기준 72바이트 이내로 입력해주세요.");
      if (signup && !registered) {
        if (!verification.verified) throw new Error("이메일 인증을 먼저 완료해주세요.");
        if (nickname.trim().length < 2)
          throw new Error("닉네임은 공백을 제외하고 2자 이상 입력해주세요.");
        if (password !== passwordConfirmation)
          throw new Error("비밀번호가 일치하지 않습니다.");
        await authApi.signup(verification.email.trim(), password, nickname.trim());
        setRegistered(true);
      }
      await login(verification.email.trim(), password);
      router.replace(destination);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }
  return { loading, verification, password, setPassword, passwordConfirmation, setPasswordConfirmation,
    nickname, setNickname, pending, error, registered, destination, submit };
}
