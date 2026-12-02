"use client";

import { useCallback } from "react";
import { adminApi } from "@/lib/api/admin";
import { useResource } from "./useResource";

export function useAdminLogs(page: number) {
  const load = useCallback((signal: AbortSignal) => adminApi.logs(page, signal), [page]);
  return useResource(`admin-logs:${page}`, load);
}
