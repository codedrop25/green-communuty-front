"use client";

import { useCallback, useState } from "react";
import { adminApi, POST_STATUSES, type AdminPost, type PostStatus } from "@/lib/api/admin";
import { useResource } from "./useResource";
import { useAdminMutation } from "./useAdminMutation";

type Change = { post: AdminPost } & ({ status: PostStatus } | { notice: boolean });
export function useAdminPosts(page: number) {
  const load = useCallback((signal: AbortSignal) => adminApi.posts(page, signal), [page]);
  const resource = useResource(`admin-posts:${page}`, load);
  const mutation = useAdminMutation();
  const [selection, setSelection] = useState<Change | null>(null);
  async function confirm() {
    if (!selection) return;
    const success = await mutation.run(() => "status" in selection
      ? adminApi.updatePostStatus(selection.post.post_id, selection.status)
      : adminApi.markNotice(selection.post.post_id, selection.notice), "게시글을 변경했어요.");
    if (success) { setSelection(null); resource.reload(); }
  }
  const actionLabel = selection ? "status" in selection ? `${POST_STATUSES[selection.status]} 상태로 변경` : selection.notice ? "공지로 지정" : "공지 해제" : "";
  return { ...resource, mutation, selection, actionLabel,
    select: setSelection, close: () => { if (!mutation.pending) setSelection(null); }, confirm };
}
