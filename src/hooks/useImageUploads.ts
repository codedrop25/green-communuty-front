"use client";

import { useEffect, useRef, useState } from "react";
import { uploadImageBatch, validateImage, type ImageUpload } from "@/lib/post-images";

export function useImageUploads() {
  const [items, setItems] = useState<ImageUpload[]>([]);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const current = useRef<ImageUpload[]>([]);
  const busy = useRef(false);
  const urls = useRef(new Set<string>());
  useEffect(() => {
    const previews = urls.current;
    return () => { for (const url of previews) URL.revokeObjectURL(url); previews.clear(); };
  }, []);
  function update(next: ImageUpload[]) {
    current.current = next;
    setItems(next);
  }
  function add(files: FileList | File[]) {
    if (busy.current) return;
    const errors: string[] = [];
    const additions: ImageUpload[] = [];
    for (const file of Array.from(files)) {
      const invalid = validateImage(file);
      if (invalid) { errors.push(`${file.name}: ${invalid}`); continue; }
      if ([...current.current, ...additions].some((item) => item.file.name === file.name && item.file.size === file.size && item.file.lastModified === file.lastModified)) continue;
      const previewUrl = URL.createObjectURL(file);
      urls.current.add(previewUrl);
      additions.push({ id: crypto.randomUUID(), file, previewUrl, status: "ready" });
    }
    update([...current.current, ...additions]);
    setError(errors.join("\n"));
  }
  function remove(id: string) {
    if (busy.current) return;
    const item = current.current.find((item) => item.id === id);
    if (!item || item.status === "uploaded") return;
    URL.revokeObjectURL(item.previewUrl);
    urls.current.delete(item.previewUrl);
    update(current.current.filter((item) => item.id !== id));
  }
  async function upload(postId: number) {
    if (busy.current) return false;
    busy.current = true;
    setPending(true);
    setError("");
    try {
      const result = await uploadImageBatch(postId, current.current, (changed) => {
        update(current.current.map((item) => item.id === changed.id ? changed : item));
      });
      return result.every((item) => item.status === "uploaded");
    } finally {
      busy.current = false;
      setPending(false);
    }
  }
  return { items, error, pending, add, remove, upload,
    remaining: items.filter((item) => item.status !== "uploaded").length };
}
