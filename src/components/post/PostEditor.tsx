"use client";

import { useState } from "react";
import { Button } from "@/components/common/Button";
import { FieldLabel, Input, Textarea } from "@/components/common/FormControls";
import { usePostEditor } from "@/hooks/usePostEditor";
import { ImageAttachments } from "./ImageAttachments";
import type { PostDetailData } from "@/types";

export function PostEditor({
  post,
  onSaved,
  onCancel,
  canUpload = true,
}: {
  post?: PostDetailData;
  onSaved?: () => void;
  onCancel?: () => void;
  canUpload?: boolean;
}) {
  const editor = usePostEditor(post, onSaved, onCancel);
  const { title, setTitle, content, setContent, pending, error, savedId, uploads } = editor;
  const [mode, setMode] = useState<"write" | "preview">("write");
  return (
    <form className="mt-6 space-y-5" onSubmit={(event) => { event.preventDefault(); void editor.submit(); }}>
      <fieldset disabled={pending || savedId !== null} className="space-y-5">
        <div>
          <div className="flex justify-between">
            <FieldLabel htmlFor="post-title">제목</FieldLabel>
            <span className="text-xs text-fg-muted">{title.length}/200</span>
          </div>
          <Input
            id="post-title"
            className="mt-1.5"
            maxLength={200}
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="제목을 입력해주세요"
          />
        </div>
        <div>
          <div className="flex items-center justify-between">
            <FieldLabel htmlFor="post-content">본문</FieldLabel>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setMode(mode === "write" ? "preview" : "write")}
            >
              {mode === "write" ? "미리보기" : "작성으로 돌아가기"}
            </Button>
          </div>
          {mode === "write" ? (
            <Textarea
              id="post-content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={12}
              required
              placeholder="나누고 싶은 이야기를 입력해주세요"
              className="mt-1.5 leading-6"
            />
          ) : (
            <div className="mt-1.5 min-h-72 whitespace-pre-wrap break-words rounded-md border border-border p-3 leading-7">
              {content || "미리 볼 내용이 없어요."}
            </div>
          )}
        </div>
      </fieldset>
      {savedId !== null && !pending && (
        <p role="status" className="rounded-md border border-border bg-surface-subtle px-4 py-3 text-sm leading-6 text-fg-secondary">
          게시글은 저장되었습니다. 남은 사진만 다시 업로드할 수 있어요. 저장된 글로 이동하면 아직 업로드하지 않은 사진 선택은 사라집니다.
        </p>
      )}
      {canUpload && <ImageAttachments uploads={uploads} disabled={pending} />}
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2 border-t border-border pt-5">
        <Button type="button" variant="ghost" disabled={pending} onClick={editor.leave}>
          {savedId !== null ? "저장된 글 보기" : "취소"}
        </Button>
        <Button type="submit" variant="brand" loading={pending}>
          {savedId !== null ? (uploads.remaining ? "남은 사진 업로드" : "완료") : post ? "수정 저장" : "게시하기"}
        </Button>
      </div>
    </form>
  );
}
