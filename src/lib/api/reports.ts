import { apiRequest, jsonBody } from "./client";
import { utcDate } from "@/lib/utils/format";
import { ADMIN_PAGE_SIZE } from "./admin";

export const REPORT_CATEGORIES = {
  SPAM: "광고·도배",
  ABUSE: "욕설·괴롭힘",
  HATE: "혐오·차별",
  ILLEGAL: "불법 콘텐츠",
  OTHER: "기타",
} as const;

export type ReportCategory = keyof typeof REPORT_CATEGORIES;
export type ReportTarget =
  | { type: "POST"; postId: number }
  | { type: "COMMENT"; postId: number; commentId: number };
export type ReportDecision = "ACCEPTED" | "REJECTED";
export type ReportSummary = {
  report_id: number;
  reporter_user_id: number | null;
  report_content_type: "POST" | "COMMENT" | "USER";
  post_id: number | null;
  comment_id: number | null;
  reported_user_id: number;
  report_category: string;
  report_reason: string | null;
  report_status: "PENDING" | ReportDecision;
  user_sanction_type: "WARNING" | "SUSPENDED" | "BANNED" | null;
  created_at: string;
};

export type AdminReport = ReportSummary & {
  post_title: string | null; post_content: string | null; comment_content: string | null;
  reviewer_user_id: number | null; processed_at: string | null;
};
export const REPORT_STATUSES = { PENDING: "대기 중", ACCEPTED: "승인", REJECTED: "반려" } as const;

export function reportCategoryLabel(category: string) {
  return Object.hasOwn(REPORT_CATEGORIES, category)
    ? REPORT_CATEGORIES[category as ReportCategory]
    : category;
}

export const reportsApi = {
  create(target: ReportTarget, category: ReportCategory, reason: string) {
    return apiRequest<ReportSummary>("/reports", jsonBody("POST", {
      report_content_type: target.type,
      post_id: target.postId,
      comment_id: target.type === "COMMENT" ? target.commentId : null,
      report_category: category,
      report_reason: reason.trim() || null,
    }));
  },
  async list(page: number, signal?: AbortSignal) {
    const result = await apiRequest<AdminReport[]>(`/admin/reports?page=${page}&size=${ADMIN_PAGE_SIZE}`, { signal });
    return result.map((report) => ({ ...report, created_at: utcDate(report.created_at) }));
  },
  detail: (id: number, signal?: AbortSignal) => apiRequest<AdminReport>(`/admin/reports/${id}`, { signal }),
  process: (id: number, decision: ReportDecision) =>
    apiRequest<AdminReport>(`/admin/reports/${id}/resolve`, jsonBody("PATCH", {
      report_status: decision,
    })),
};
