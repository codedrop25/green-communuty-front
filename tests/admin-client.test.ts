import assert from "node:assert/strict";
import { afterEach, mock, test } from "node:test";
import { adminApi, adminListHref, canChangeUserStatus } from "../src/lib/api/admin";
import { ApiError } from "../src/lib/api/client";
import { loginDestination } from "../src/lib/utils/navigation";

afterEach(() => mock.restoreAll());

test("admin search encodes keywords and preserves search when returning to a page", async () => {
  mock.method(globalThis, "fetch", async (url: unknown, init?: RequestInit) => {
    const request = new URL(String(url), "http://localhost");
    assert.equal(request.pathname, "/api/backend/admin/users");
    assert.equal(request.searchParams.get("keyword"), "초록 &page=99");
    assert.equal(request.searchParams.get("page"), "2");
    assert.equal(request.searchParams.get("size"), "20");
    assert.equal(init?.cache, "no-store");
    return Response.json({ items: [], total: 0, page: 2, size: 20, total_pages: 0 });
  });
  await adminApi.listUsers(2, " 초록 &page=99 ");
  const href = new URL(adminListHref("초록 &page=99", 2), "http://localhost");
  assert.equal(href.pathname, "/admin");
  assert.equal(href.searchParams.get("keyword"), "초록 &page=99");
  assert.equal(href.searchParams.get("page"), "2");
});

test("status update sends an explicit boolean to the implemented backend route", async () => {
  mock.method(globalThis, "fetch", async (url: unknown, init?: RequestInit) => {
    assert.equal(url, "/api/backend/admin/users/42/update");
    assert.equal(init?.method, "PATCH");
    assert.deepEqual(JSON.parse(String(init?.body)), { user_is_active: false });
    return Response.json({ user_id: 42, user_is_active: false });
  });
  assert.equal((await adminApi.updateStatus(42, false)).user_is_active, false);
});

test("admin permission and backend response errors remain visible", async () => {
  mock.method(globalThis, "fetch", async () => Response.json({ detail: "관리자 권한이 필요합니다." }, { status: 403 }));
  await assert.rejects(adminApi.getUser(42), (error: unknown) =>
    error instanceof ApiError && error.status === 403 && error.message === "관리자 권한이 필요합니다.");
  mock.restoreAll();
  mock.method(globalThis, "fetch", async () => new Response("Internal Server Error", { status: 500 }));
  await assert.rejects(adminApi.listUsers(1, ""), (error: unknown) => error instanceof ApiError && error.status === 500);
});

test("self and withdrawn accounts do not offer status changes", () => {
  const member = { user_id: 42, user_email: "member@example.test", user_nickname: "초록", user_is_active: true, user_role: "USER" as const };
  assert.equal(canChangeUserStatus(member, 1), true);
  assert.equal(canChangeUserStatus(member, 42), false);
  assert.equal(canChangeUserStatus({ ...member, user_email: null, user_nickname: null, user_is_active: false }, 1), false);
});

test("login can return to admin routes without permitting external redirects", () => {
  assert.equal(loginDestination("/admin"), "/admin");
  assert.equal(loginDestination("/admin?keyword=green&page=2"), "/admin?keyword=green&page=2");
  assert.equal(loginDestination("/admin/users/42"), "/admin/users/42");
  assert.equal(loginDestination("/community/account"), "/community/account");
  for (const next of ["https://evil.test", "//evil.test", "/\\evil.test", "/administrator", "/admin/../../evil", "/admin\n"]) {
    assert.equal(loginDestination(next), "/community/all", next);
  }
});
