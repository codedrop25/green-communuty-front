"use client";

import { useCallback, useRef, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { adminApi, canChangeUserStatus, USER_STATUSES, type AdminUserDetail, type UserStatus } from "@/lib/api/admin";
import { ApiError, errorMessage } from "@/lib/api/client";
import { useResource } from "./useResource";

export function useAdminUser(id: number) {
  const { user: currentUser } = useAuth();
  const load = useCallback((signal: AbortSignal) => adminApi.getUser(id, signal), [id]);
  const resource = useResource(`admin-user:${id}`, load);
  const [updated, setUpdated] = useState<AdminUserDetail | null>(null);
  const [targetStatus, setTargetStatus] = useState<UserStatus | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const submitting = useRef(false);
  const user = updated ?? resource.data;
  const canChange = !!user && canChangeUserStatus(user, currentUser?.user_id);
  function reload() {
    setUpdated(null);
    setMessage("");
    setError("");
    resource.reload();
  }
  async function confirm() {
    if (!canChange || targetStatus === null || submitting.current) return;
    submitting.current = true;
    setPending(true);
    setError("");
    setMessage("");
    try {
      const result = await adminApi.updateStatus(id, targetStatus);
      setUpdated(result);
      setMessage(`회원을 ${USER_STATUSES[result.user_status]} 상태로 변경했어요.`);
    } catch (error) {
      setError(error instanceof ApiError && error.status >= 500
        ? "상태 변경 결과를 확인하지 못했어요. 새로고침하여 회원 상태를 다시 확인해주세요."
        : errorMessage(error));
    } finally {
      setTargetStatus(null);
      submitting.current = false;
      setPending(false);
    }
  }
  return { user, loading: resource.loading, loadError: resource.error, reload,
    canChange, isSelf: user?.user_id === currentUser?.user_id,
    pending, error, message, targetStatus,
    open: () => { if (user && canChange) { setError(""); setTargetStatus(user.user_status < 8 ? 8 : 1); } },
    close: () => { if (!submitting.current) setTargetStatus(null); }, confirm };
}
