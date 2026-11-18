"use client";

import { useCallback } from "react";
import { useResource } from "./useResource";
import { adminApi } from "@/lib/api/admin";

export function useAdminUsers(page: number, keyword: string) {
  const load = useCallback((signal: AbortSignal) => adminApi.listUsers(page, keyword, signal), [page, keyword]);
  return useResource(`admin-users:${page}:${keyword}`, load);
}
