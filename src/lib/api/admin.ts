import { apiRequest, jsonBody } from "./client";

export const ADMIN_PAGE_SIZE = 20;
export const USER_STATUSES = { 0: "휴면", 1: "활성", 2: "제재 중", 3: "탈퇴 유예", 8: "이용 중지", 9: "탈퇴" } as const;
export type UserStatus = keyof typeof USER_STATUSES;
export const POST_STATUSES = { PUBLISHED: "공개", HIDDEN: "숨김", DELETED: "삭제" } as const;
export type PostStatus = keyof typeof POST_STATUSES;
export const SANCTION_TYPES = { WARNING: "경고", SUSPENDED: "기간 정지", BANNED: "영구 정지" } as const;
export type SanctionType = keyof typeof SANCTION_TYPES;

export type AdminPost = {
  post_id: number; author_id: number; post_title: string; post_status: PostStatus;
  post_is_notice: boolean; created_at: string; updated_at: string;
};
export type AdminNotice = AdminPost & { post_content: string };
export type NoticeInput = { post_title: string; post_content: string };
export type AdminSanction = {
  user_sanction_id: number; reported_user_id: number; report_id: number;
  user_sanction_type: SanctionType; user_sanction_reason: string;
  expires_at: string | null; revoked_at: string | null; revoked_by_id: number | null;
  created_at: string; updated_at: string;
};
export type SanctionInput = Pick<AdminSanction, "report_id" | "user_sanction_type" | "user_sanction_reason" | "expires_at">;
export type AdminLog = { log_id: number; admin_id: number; action: string; target_type: string | null; target_id: number | null; created_at: string };

export type AdminUserSummary = {
  user_id: number;
  user_email: string | null;
};
export type AdminUserDetail = AdminUserSummary & {
  user_nickname: string | null;
  user_role: "USER" | "ADMIN";
  user_status: UserStatus;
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
  return user.user_id !== currentUserId && user.user_status !== 9 && !!user.user_email && !!user.user_nickname;
}

export const adminApi = {
  listUsers: (page: number, keyword: string, signal?: AbortSignal) => {
    const params = new URLSearchParams({ page: String(page), size: String(ADMIN_PAGE_SIZE) });
    if (keyword.trim()) params.set("keyword", keyword.trim());
    return apiRequest<AdminUserList>(`/admin/users?${params}`, { signal });
  },
  getUser: (id: number, signal?: AbortSignal) =>
    apiRequest<AdminUserDetail>(`/admin/users/${id}`, { signal }),
  updateStatus: (id: number, status: UserStatus) =>
    apiRequest<AdminUserDetail>(`/admin/users/${id}/update`, jsonBody("PATCH", { user_status: status })),
  sanctions: (id: number, signal?: AbortSignal) =>
    apiRequest<AdminSanction[]>(`/admin/sanctions/${id}`, { signal }),
  createSanction: (id: number, data: SanctionInput) =>
    apiRequest<AdminSanction>(`/admin/sanctions/${id}`, jsonBody("POST", data)),
  revokeSanction: (id: number) =>
    apiRequest<AdminSanction>(`/admin/sanctions/${id}/revoke`, { method: "PATCH" }),
  posts: (page: number, signal?: AbortSignal) =>
    apiRequest<AdminPost[]>(`/admin/posts?page=${page}&size=${ADMIN_PAGE_SIZE}`, { signal }),
  updatePostStatus: (id: number, status: PostStatus) =>
    apiRequest<AdminPost>(`/admin/posts/${id}`, jsonBody("PATCH", { post_status: status })),
  markNotice: (id: number, notice: boolean) =>
    apiRequest<AdminPost>(`/admin/posts/${id}/notice`, jsonBody("PATCH", { post_is_notice: notice })),
  notices: (page: number, signal?: AbortSignal) =>
    apiRequest<AdminNotice[]>(`/admin/notices?page=${page}&size=${ADMIN_PAGE_SIZE}`, { signal }),
  createNotice: (data: NoticeInput) =>
    apiRequest<AdminNotice>("/admin/notices", jsonBody("POST", data)),
  updateNotice: (id: number, data: Partial<NoticeInput> & { post_status?: PostStatus }) =>
    apiRequest<AdminNotice>(`/admin/notices/${id}`, jsonBody("PATCH", data)),
  logs: (page: number, signal?: AbortSignal) =>
    apiRequest<AdminLog[]>(`/admin/logs?page=${page}&size=${ADMIN_PAGE_SIZE}`, { signal }),
};
