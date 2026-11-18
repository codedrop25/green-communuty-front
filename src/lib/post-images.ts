import { communityApi } from "./api/community";
import { ApiError, errorMessage } from "./api/client";

export const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp";
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export type ImageUpload = {
  id: string;
  file: File;
  previewUrl: string;
  status: "ready" | "uploading" | "uploaded" | "failed";
  error?: string;
};

export function validateImage(file: File): string | undefined {
  if (!IMAGE_ACCEPT.split(",").includes(file.type)) return "JPG, PNG, WebP 사진만 첨부할 수 있어요.";
  if (file.size === 0) return "내용이 없는 파일은 첨부할 수 없어요.";
  if (file.size > MAX_IMAGE_BYTES) return "사진 한 장당 최대 10MB까지 첨부할 수 있어요.";
}

// The backend accepts one image per request. Never resend successful files.
export async function uploadImageBatch(postId: number, items: ImageUpload[], onChange: (item: ImageUpload) => void) {
  const result: ImageUpload[] = [];
  for (const item of items) {
    if (item.status === "uploaded") {
      result.push(item);
      continue;
    }
    onChange({ ...item, status: "uploading", error: undefined });
    let next: ImageUpload;
    try {
      await communityApi.uploadImage(postId, item.file);
      next = { ...item, status: "uploaded", error: undefined };
    } catch (error) {
      const uncertain = error instanceof ApiError && [0, 502, 504].includes(error.status);
      next = { ...item, status: "failed", error: uncertain
        ? "업로드 결과를 확인하지 못했어요. 게시글에서 사진을 확인한 뒤 재시도해주세요."
        : errorMessage(error) };
    }
    result.push(next);
    onChange(next);
  }
  return result;
}
