"use client";

import { useCallback, useState } from "react";
import { adminApi, type AdminNotice, type NoticeInput, type PostStatus } from "@/lib/api/admin";
import { useResource } from "./useResource";
import { useAdminMutation } from "./useAdminMutation";

export function useAdminNotices(page: number) {
  const load = useCallback((signal: AbortSignal) => adminApi.notices(page, signal), [page]);
  const resource = useResource(`admin-notices:${page}`, load);
  const mutation = useAdminMutation();
  const [editing, setEditing] = useState<AdminNotice | "new" | null>(null);
  const [selection, setSelection] = useState<{ notice: AdminNotice; status: PostStatus } | null>(null);
  async function save(data: NoticeInput) {
    if (!editing) return;
    const success = await mutation.run(async () => {
      const payload = { post_title: data.post_title.trim(), post_content: data.post_content.trim() };
      if (!payload.post_title || !payload.post_content) throw new Error("제목과 본문을 입력해주세요.");
      return editing === "new" ? adminApi.createNotice(payload) : adminApi.updateNotice(editing.post_id, payload);
    }, "공지를 저장했어요.");
    if (success) { setEditing(null); resource.reload(); }
  }
  async function confirm() {
    if (!selection) return;
    const success = await mutation.run(() => adminApi.updateNotice(selection.notice.post_id, { post_status: selection.status }), "공지 상태를 변경했어요.");
    if (success) { setSelection(null); resource.reload(); }
  }
  return { ...resource, mutation, editing, edit: setEditing, save, selection, select: setSelection, confirm,
    close: () => { if (!mutation.pending) { setEditing(null); setSelection(null); } } };
}
