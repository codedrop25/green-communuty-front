import { apiRequest, jsonBody } from "./client";
import type { Page } from "./community";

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
  async pending(page: number, signal?: AbortSignal) {
    const result = await apiRequest<Page<ReportSummary>>(`/admin/reports?page=${page}&size=20`, { signal });
    return {
      ...result,
      items: result.items.map((report) => ({
        ...report,
        created_at: /(?:Z|[+-]\d{2}:\d{2})$/i.test(report.created_at)
          ? report.created_at : `${report.created_at}Z`,
      })),
    };
  },
  process: (id: number, decision: ReportDecision) =>
    apiRequest<void>(`/admin/reports/${id}`, jsonBody("PATCH", {
      report_status: decision,
      user_sanction_type: null,
      expires_at: null,
    })),
};
