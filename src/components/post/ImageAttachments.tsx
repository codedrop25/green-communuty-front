"use client";

import Image from "next/image";
import { useId } from "react";
import { ImagePlus, X } from "lucide-react";
import { Button } from "@/components/common/Button";
import { IMAGE_ACCEPT } from "@/lib/post-images";
import type { useImageUploads } from "@/hooks/useImageUploads";

export function ImageAttachments({ uploads, disabled = false }: {
  uploads: ReturnType<typeof useImageUploads>;
  disabled?: boolean;
}) {
  const id = useId();
  const locked = disabled || uploads.pending;
  return (
    <div className="rounded-lg border border-border p-4">
      <label htmlFor={id} className="flex items-center gap-2 text-sm font-medium"><ImagePlus aria-hidden="true" className="size-4 text-fg-muted" />사진 첨부</label>
      <p id={`${id}-hint`} className="mt-1 text-xs leading-5 text-fg-muted">JPG, PNG, WebP · 한 장당 최대 10MB · 여러 장 선택 가능<br />업로드 전에는 선택을 취소할 수 있어요. 업로드한 사진은 삭제할 수 없어요.</p>
      <input id={id} type="file" accept={IMAGE_ACCEPT} multiple disabled={locked} aria-describedby={`${id}-hint`}
        className="mt-3 block w-full min-w-0 text-xs text-fg-muted file:mr-3 file:rounded-md file:border file:border-border file:bg-surface file:px-3 file:py-2 file:text-fg disabled:opacity-50"
        onChange={(event) => { if (event.target.files) uploads.add(event.target.files); event.target.value = ""; }} />
      {uploads.error && <p role="alert" className="mt-3 whitespace-pre-wrap break-words text-sm text-danger">{uploads.error}</p>}
      {uploads.items.length > 0 && (
        <>
          <p role="status" className="mt-4 text-xs text-fg-muted">선택한 사진 {uploads.items.length}장 · 업로드 완료 {uploads.items.filter((item) => item.status === "uploaded").length}장{uploads.pending ? " · 업로드 중…" : ""}</p>
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {uploads.items.map((item) => (
              <li key={item.id} className="min-w-0 overflow-hidden rounded-md border border-border">
                <Image src={item.previewUrl} alt={`${item.file.name} 미리보기`} unoptimized width={240} height={160} className="aspect-[3/2] w-full bg-surface-subtle object-cover" />
                <div className="p-2.5">
                  <p className="break-all text-xs font-medium">{item.file.name}</p>
                  <div className="mt-1 flex items-center justify-between gap-1">
                    <span className={`text-xs ${item.status === "failed" ? "text-danger" : "text-fg-muted"}`}>
                      {item.status === "uploaded" ? "완료" : item.status === "uploading" ? "업로드 중…" : item.status === "failed" ? "업로드 실패" : "대기"}
                    </span>
                    {item.status !== "uploaded" && <Button type="button" variant="ghost" size="sm" disabled={locked}
                      aria-label={`${item.file.name} 선택 취소`} onClick={() => uploads.remove(item.id)} className="h-7 px-1.5"><X aria-hidden="true" className="size-3.5" /></Button>}
                  </div>
                  {item.error && <p role="alert" className="mt-2 break-words text-xs leading-5 text-danger">{item.error}</p>}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
