"use client";

import Image from "next/image";
import { Button } from "@/components/common/Button";
import { usePostImages } from "@/hooks/usePostImages";
import { ImageAttachments } from "./ImageAttachments";

export function PostImages({ postId, hasImages, canUpload, onUploaded }: {
  postId: number;
  hasImages: boolean;
  canUpload: boolean;
  onUploaded: () => void;
}) {
  const enabled = hasImages || canUpload;
  const { data, loading, error, reload, uploads, upload } = usePostImages(postId, enabled, onUploaded);
  return (
    <section aria-label="첨부 이미지" className="mt-6 space-y-4">
      {enabled && (loading ? <p className="text-sm text-fg-muted">이미지를 불러오는 중…</p> : error ? (
        <div><p role="alert" className="mb-2 text-sm text-danger">{error}</p><Button variant="secondary" onClick={reload}>다시 시도</Button></div>
      ) : data?.map((image, index) => (
        <Image key={image.image_id} unoptimized src={image.image_url} alt={`게시글 첨부 사진 ${index + 1}`}
          width={1600} height={1000} className="h-auto w-full rounded-lg border border-border" />
      )))}
      {canUpload && (
        <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); void upload(); }}>
          <ImageAttachments uploads={uploads} />
          <div className="flex justify-end">
            <Button type="submit" size="sm" disabled={uploads.remaining === 0} loading={uploads.pending}>사진 업로드</Button>
          </div>
        </form>
      )}
    </section>
  );
}
