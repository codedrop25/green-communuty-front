import assert from "node:assert/strict";
import { afterEach, mock, test } from "node:test";
import { MAX_IMAGE_BYTES, uploadImageBatch, validateImage, type ImageUpload } from "../src/lib/post-images";

afterEach(() => mock.restoreAll());
const photo = (name: string): ImageUpload => ({ id: name, file: new File(["test bytes"], name, { type: "image/png" }), previewUrl: "blob:preview", status: "ready" });

test("photo selection permits only nonempty JPG, PNG and WebP up to 10MB", () => {
  for (const type of ["image/jpeg", "image/png", "image/webp"]) assert.equal(validateImage(new File([new Uint8Array(MAX_IMAGE_BYTES)], "photo", { type })), undefined);
  assert.match(validateImage(new File(["<svg />"], "image.svg", { type: "image/svg+xml" }))!, /JPG/);
  assert.match(validateImage(new File([], "empty.png", { type: "image/png" }))!, /내용이 없는/);
  assert.match(validateImage(new File([new Uint8Array(MAX_IMAGE_BYTES + 1)], "large.png", { type: "image/png" }))!, /10MB/);
});

test("uploads are sequential multipart requests; retries skip successful files", async () => {
  const calls: string[] = [];
  let active = 0;
  mock.method(globalThis, "fetch", async (url: unknown, init?: RequestInit) => {
    assert.equal(url, "/api/backend/posts/12/images");
    assert.equal(init?.method, "POST");
    assert.equal(new Headers(init.headers).has("content-type"), false);
    assert.ok(init.body instanceof FormData);
    assert.deepEqual([...init.body.keys()], ["image"]);
    const file = init.body.get("image") as File;
    calls.push(file.name);
    active++;
    assert.equal(active, 1);
    await Promise.resolve();
    active--;
    if (file.name === "retry.png" && calls.length === 2) return Response.json({ message: "저장 실패" }, { status: 503 });
    return Response.json({ image_id: calls.length, post_id: 12, image_url: "/test.png" });
  });
  const transitions: string[] = [];
  const first = await uploadImageBatch(12, [photo("first.png"), photo("retry.png"), photo("last.png")], (item) => transitions.push(`${item.id}:${item.status}`));
  assert.deepEqual(first.map((item) => item.status), ["uploaded", "failed", "uploaded"]);
  assert.equal(first[1].error, "저장 실패");
  const retried = await uploadImageBatch(12, first, () => {});
  assert.ok(retried.every((item) => item.status === "uploaded"));
  assert.deepEqual(calls, ["first.png", "retry.png", "last.png", "retry.png"]);
  assert.deepEqual(transitions, ["first.png:uploading", "first.png:uploaded", "retry.png:uploading", "retry.png:failed", "last.png:uploading", "last.png:uploaded"]);
});

test("uncertain network results ask users to inspect the saved post before retrying", async () => {
  const fetch = mock.method(globalThis, "fetch", async () => { throw new TypeError("network lost"); });
  const [result] = await uploadImageBatch(12, [photo("photo.png")], () => {});
  assert.equal(result.status, "failed");
  assert.match(result.error!, /게시글에서 사진을 확인/);
  assert.equal(fetch.mock.callCount(), 1);
});
