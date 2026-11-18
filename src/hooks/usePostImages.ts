"use client";

import { useCallback } from "react";
import { communityApi } from "@/lib/api/community";
import { useResource } from "./useResource";
import { useImageUploads } from "./useImageUploads";

export function usePostImages(postId: number, enabled: boolean, onUploaded: () => void) {
  const loader = useCallback((signal: AbortSignal) => communityApi.images(postId, signal), [postId]);
  const resource = useResource(`images:${postId}`, loader, enabled);
  const uploads = useImageUploads();
  async function upload() {
    const complete = await uploads.upload(postId);
    // Refresh the gallery locally on partial failure so failed selections survive.
    resource.reload();
    if (complete) onUploaded();
  }
  return { ...resource, uploads, upload };
}
