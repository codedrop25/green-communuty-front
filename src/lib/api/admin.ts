import { apiRequest, jsonBody } from "./client";

export const ADMIN_PAGE_SIZE = 20;

export type AdminUserSummary = {
  user_id: number;
  user_email: string | null;
};
export type AdminUserDetail = AdminUserSummary & {
  user_nickname: string | null;
  user_role: "USER" | "ADMIN";
  user_is_active: boolean;
};
export type AdminUserList = {
  items: AdminUserSummary[];
  total: number;
  page: number;
  size: number;
  total_pages: number;
};

export function adminListHref(keyword: string, page = 1) {
  const params = new URLSearchParams();
  if (keyword.trim()) params.set("keyword", keyword.trim());
  if (page > 1) params.set("page", String(page));
  return `/admin${params.size ? `?${params}` : ""}`;
}

export function canChangeUserStatus(user: AdminUserDetail, currentUserId?: number) {
  return user.user_id !== currentUserId && !!user.user_email && !!user.user_nickname;
}

export const adminApi = {
  listUsers: (page: number, keyword: string, signal?: AbortSignal) => {
    const params = new URLSearchParams({ page: String(page), size: String(ADMIN_PAGE_SIZE) });
    if (keyword.trim()) params.set("keyword", keyword.trim());
    return apiRequest<AdminUserList>(`/admin/users?${params}`, { signal });
  },
  getUser: (id: number, signal?: AbortSignal) =>
    apiRequest<AdminUserDetail>(`/admin/users/${id}`, { signal }),
  updateStatus: (id: number, active: boolean) =>
    apiRequest<AdminUserDetail>(`/admin/users/${id}/update`, jsonBody("PATCH", { user_is_active: active })),
};
