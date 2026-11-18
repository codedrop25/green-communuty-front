"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { communityApi } from "@/lib/api/community";
import { errorMessage } from "@/lib/api/client";
import type { PostDetailData } from "@/types";
import { useImageUploads } from "./useImageUploads";

export function usePostEditor(post?: PostDetailData, onSaved?: () => void, onCancel?: () => void) {
  const router = useRouter();
  const [title, setTitle] = useState(post?.title ?? "");
  const [content, setContent] = useState(post?.content.join("\n\n") ?? "");
  const [savedId, setSavedId] = useState<number | null>(null);
  const saved = useRef<number | null>(null);
  const submitting = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const uploads = useImageUploads();
  function finish(id: number) {
    if (post && onSaved) onSaved();
    else router.replace(`/community/all/${id}`);
  }
  function leave() {
    if (submitting.current) return;
    if (saved.current !== null) finish(saved.current);
    else if (onCancel) onCancel();
    else router.push("/community/all");
  }
  async function submit() {
    if (submitting.current) return;
    setError("");
    if (!title.trim() || !content.trim()) {
      setError("제목과 본문을 입력해주세요.");
      return;
    }
    submitting.current = true;
    setPending(true);
    try {
      if (saved.current === null) {
        if (post) {
          await communityApi.update(post.id, title.trim(), content.trim());
          saved.current = post.id;
        } else {
          const created = await communityApi.create(title.trim(), content.trim());
          saved.current = created.id;
        }
        setSavedId(saved.current);
      }
      if (await uploads.upload(saved.current)) finish(saved.current);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }
  return { title, setTitle, content, setContent, savedId, pending, error, uploads, submit, leave };
}
