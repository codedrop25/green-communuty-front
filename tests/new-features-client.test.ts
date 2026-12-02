import assert from "node:assert/strict";
import { afterEach, mock, test } from "node:test";
import { authApi } from "../src/lib/api/auth";
import { adminApi } from "../src/lib/api/admin";
import { communityApi } from "../src/lib/api/community";
import { reportsApi } from "../src/lib/api/reports";
import { formatDateTime } from "../src/lib/utils/format";

afterEach(() => mock.restoreAll());

test("email verification uses public auth endpoints and preserves leading zeroes", async () => {
  const calls: unknown[] = [];
  mock.method(globalThis, "fetch", async (url: unknown, init?: RequestInit) => {
    calls.push([url, init?.method, JSON.parse(String(init?.body))]);
    return Response.json({ message: "완료" });
  });
  await authApi.sendEmailCode(" member@example.com ");
  await authApi.verifyEmailCode(" member@example.com ", "001234");
  assert.deepEqual(calls, [
    ["/api/backend/auth/email/send", "POST", { email: "member@example.com" }],
    ["/api/backend/auth/email/verify", "POST", { email: "member@example.com", code: "001234" }],
  ]);
});

test("post searches preserve page and encode keyword as a single query parameter", async () => {
  mock.method(globalThis, "fetch", async (url: unknown) => {
    const parsed = new URL(String(url), "http://localhost");
    assert.equal(parsed.searchParams.get("keyword"), "초록 &page=999");
    assert.equal(parsed.searchParams.get("page"), "2");
    return Response.json({ items: [], notices: [], total: 0, page: 2, size: 20, total_pages: 0 });
  });
  assert.deepEqual((await communityApi.posts(2, undefined, " 초록 &page=999 ")).items, []);
});

test("moderation mutations send the current backend contracts without unsupported fields", async () => {
  const calls: unknown[] = [];
  mock.method(globalThis, "fetch", async (url: unknown, init?: RequestInit) => {
    calls.push([url, init?.method, init?.body ? JSON.parse(String(init.body)) : null]);
    return Response.json({});
  });
  const sanction = { report_id: 7, user_sanction_type: "SUSPENDED" as const, user_sanction_reason: "반복 광고", expires_at: "2026-12-10T03:00:00.000Z" };
  await adminApi.createSanction(42, sanction);
  await adminApi.revokeSanction(3);
  await adminApi.updatePostStatus(9, "HIDDEN");
  await adminApi.markNotice(9, true);
  await adminApi.createNotice({ post_title: "공지", post_content: "내용" });
  await adminApi.updateNotice(9, { post_status: "DELETED" });
  assert.deepEqual(calls, [
    ["/api/backend/admin/sanctions/42", "POST", sanction],
    ["/api/backend/admin/sanctions/3/revoke", "PATCH", null],
    ["/api/backend/admin/posts/9", "PATCH", { post_status: "HIDDEN" }],
    ["/api/backend/admin/posts/9/notice", "PATCH", { post_is_notice: true }],
    ["/api/backend/admin/notices", "POST", { post_title: "공지", post_content: "내용" }],
    ["/api/backend/admin/notices/9", "PATCH", { post_status: "DELETED" }],
  ]);
});

test("admin list endpoints accept bare arrays and pass cancellation signals", async () => {
  const controller = new AbortController();
  const paths: string[] = [];
  mock.method(globalThis, "fetch", async (url: unknown, init?: RequestInit) => {
    assert.equal(init?.signal, controller.signal);
    paths.push(String(url));
    return Response.json([]);
  });
  for (const loader of [adminApi.posts, adminApi.notices, adminApi.logs]) assert.deepEqual(await loader(2, controller.signal), []);
  assert.deepEqual(await adminApi.sanctions(42, controller.signal), []);
  assert.deepEqual(paths, ["/api/backend/admin/posts?page=2&size=20", "/api/backend/admin/notices?page=2&size=20", "/api/backend/admin/logs?page=2&size=20", "/api/backend/admin/sanctions/42"]);
});

test("report details and failed verification preserve backend error messages", async () => {
  mock.method(globalThis, "fetch", async (url: unknown) => {
    if (String(url).includes("/admin/reports/7")) return Response.json({ report_id: 7, post_content: "신고 당시 내용", report_status: "REJECTED" });
    return Response.json({ message: "인증번호가 만료되었습니다." }, { status: 400 });
  });
  assert.equal((await reportsApi.detail(7)).post_content, "신고 당시 내용");
  await assert.rejects(authApi.verifyEmailCode("member@example.com", "001234"), { message: "인증번호가 만료되었습니다.", status: 400 });
  assert.equal(formatDateTime("2026-12-02T03:00:00"), formatDateTime("2026-12-02T12:00:00+09:00"));
});
