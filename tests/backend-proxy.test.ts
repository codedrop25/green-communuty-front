import assert from "node:assert/strict";
import { afterEach, mock, test } from "node:test";
import { NextRequest } from "next/server";
import { forwardBackend } from "../src/lib/server/backend-proxy";

afterEach(() => mock.restoreAll());

const newAdminRoutes = [
  ["admin/reports/7", "GET"], ["admin/reports/7/resolve", "PATCH"],
  ["admin/sanctions/42", "GET"], ["admin/sanctions/42", "POST"],
  ["admin/sanctions/3/revoke", "PATCH"], ["admin/posts", "GET"],
  ["admin/posts/9", "PATCH"], ["admin/posts/9/notice", "PATCH"],
  ["admin/notices", "GET"], ["admin/notices", "POST"],
  ["admin/notices/9", "PATCH"], ["admin/logs", "GET"],
] as const;

test("all new admin routes keep server role checks and exact backend paths", async () => {
  let role = "USER";
  const calls: string[] = [];
  mock.method(globalThis, "fetch", async (url: unknown) => {
    const path = new URL(String(url)).pathname;
    calls.push(path);
    return Response.json(path.endsWith("/users/me") ? { user_id: 1, user_role: role, user_status: 1 } : []);
  });
  for (const [path, method] of newAdminRoutes) {
    const before = calls.length;
    assert.equal((await forwardBackend(request(path, method), path.split("/"))).status, 401);
    assert.equal(calls.length, before);
    role = "USER";
    assert.equal((await forwardBackend(request(path, method, "green_access=member"), path.split("/"))).status, 403);
    assert.equal(calls.length, before + 1);
    role = "ADMIN";
    assert.equal((await forwardBackend(request(path, method, "green_access=admin"), path.split("/"))).status, 200);
    assert.equal(calls.at(-1), `/api/v1/${path}`);
    if (method !== "GET") {
      const crossSite = request(path, method, "green_access=admin", {});
      crossSite.headers.set("origin", "https://other.example.com");
      const count = calls.length;
      assert.equal((await forwardBackend(crossSite, path.split("/"))).status, 403);
      assert.equal(calls.length, count);
    }
  }
});

test("email code endpoints work before login and still reject cross-site mutations", async () => {
  const upstream = mock.method(globalThis, "fetch", async () => Response.json({ message: "완료" }));
  for (const path of ["auth/email/send", "auth/email/verify"]) {
    assert.equal((await forwardBackend(request(path, "POST", "", { email: "member@example.com" }), path.split("/"))).status, 200);
    const crossSite = request(path, "POST", "", {});
    crossSite.headers.set("origin", "https://other.example.com");
    assert.equal((await forwardBackend(crossSite, path.split("/"))).status, 403);
  }
  assert.equal(upstream.mock.callCount(), 2);
});

function request(path: string, method = "GET", cookie = "", body?: object) {
  return new NextRequest(`http://localhost:3000/api/backend/${path}`, {
    method,
    headers: { host: "localhost:3000", origin: "http://localhost:3000",
      cookie, "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
}

test("anonymous service requests stop at Next without calling the backend", async () => {
  const upstream = mock.method(globalThis, "fetch", async () => { throw new Error("must not call"); });
  for (const path of ["menus", "posts", "posts/1/comments", "comments/1/replies", "users/me"]) {
    const response = await forwardBackend(request(path), path.split("/"));
    assert.equal(response.status, 401);
    assert.equal(response.headers.get("cache-control"), "no-store");
  }
  assert.equal(upstream.mock.callCount(), 0);
});

test("signup forwards the full JSON payload and backend validation errors", async () => {
  const payload = { user_email: "test@example.com", user_password: "test-password", user_nickname: "초록" };
  mock.method(globalThis, "fetch", async (url: string | URL | Request, init?: RequestInit) => {
    assert.ok(String(url).endsWith("/api/v1/auth/signup"));
    assert.deepEqual(JSON.parse(new TextDecoder().decode(init?.body as ArrayBuffer)), payload);
    return Response.json({ message: "이미 사용 중인 이메일입니다." }, { status: 409 });
  });
  const response = await forwardBackend(request("auth/signup", "POST", "", payload), ["auth", "signup"]);
  assert.equal(response.status, 409);
});

test("login stores tokens only in HttpOnly cookies and rewrites refresh path", async () => {
  mock.method(globalThis, "fetch", async () => Response.json(
    { access_token: "test-access", expires_in: 1800 },
    { headers: { "set-cookie": "refresh_token=test-refresh; Path=/api/v1/auth; HttpOnly; SameSite=lax; Max-Age=1209600" } },
  ));
  const response = await forwardBackend(request("auth/login", "POST", "", {}), ["auth", "login"]);
  assert.deepEqual(await response.json(), { expires_in: 1800 });
  const cookies = response.headers.getSetCookie().join(";");
  assert.match(cookies, /green_access=test-access/);
  assert.match(cookies, /httponly/i);
  assert.match(cookies, /Path=\/api\/backend\/auth/i);
  assert.doesNotMatch(cookies, /Path=\/api\/v1/);
});

test("refresh forwards only the refresh cookie and clears both cookies on expiry", async () => {
  mock.method(globalThis, "fetch", async (_url: unknown, init?: RequestInit) => {
    assert.equal(new Headers(init?.headers).get("cookie"), "refresh_token=expired");
    return Response.json({ message: "세션이 만료되었습니다." }, { status: 401 });
  });
  const response = await forwardBackend(request("auth/refresh", "POST", "refresh_token=expired; unrelated=private"), ["auth", "refresh"]);
  assert.equal(response.status, 401);
  assert.equal(response.cookies.get("green_access")?.maxAge, 0);
  assert.equal(response.cookies.get("refresh_token")?.maxAge, 0);
});

test("logout clears both cookies and service calls use server-side Authorization", async () => {
  mock.method(globalThis, "fetch", async (_url: unknown, init?: RequestInit) => {
    assert.equal(new Headers(init?.headers).get("authorization"), "Bearer test-access");
    return Response.json({ message: "로그아웃되었습니다." });
  });
  const response = await forwardBackend(request("auth/logout", "POST", "green_access=test-access; refresh_token=test-refresh"), ["auth", "logout"]);
  assert.equal(response.cookies.get("green_access")?.maxAge, 0);
  assert.equal(response.cookies.get("refresh_token")?.maxAge, 0);
});

test("cross-site mutations and upstream redirects never reach the browser's backend URL", async () => {
  const upstream = mock.method(globalThis, "fetch", async () => new Response(null, {
    status: 307, headers: { location: "http://backend.internal/api/v1/posts/" },
  }));
  const crossSite = request("auth/signup", "POST", "", {});
  crossSite.headers.set("origin", "http://other.example.com");
  assert.equal((await forwardBackend(crossSite, ["auth", "signup"])).status, 403);
  assert.equal(upstream.mock.callCount(), 0);
  const response = await forwardBackend(request("posts", "GET", "green_access=test-access"), ["posts"]);
  assert.equal(response.status, 502);
  assert.equal(response.headers.get("location"), null);
});

test("admin APIs reject anonymous, regular and inactive users before requesting member data", async () => {
  const upstream = mock.method(globalThis, "fetch", async (url: unknown) => {
    assert.ok(String(url).endsWith("/users/me"));
    return Response.json({ user_id: 1, user_role: "USER", user_status: 1 });
  });
  assert.equal((await forwardBackend(request("admin/users"), ["admin", "users"])).status, 401);
  assert.equal(upstream.mock.callCount(), 0);
  assert.equal((await forwardBackend(request("admin/users", "GET", "green_access=member"), ["admin", "users"])).status, 403);
  assert.equal(upstream.mock.callCount(), 1);
  mock.restoreAll();
  mock.method(globalThis, "fetch", async () => Response.json({ user_role: "ADMIN", user_status: 8 }));
  assert.equal((await forwardBackend(request("admin/users", "GET", "green_access=inactive"), ["admin", "users"])).status, 403);
});

test("admin requests verify the current role and preserve query, method and payload", async () => {
  const calls: string[] = [];
  mock.method(globalThis, "fetch", async (url: unknown, init?: RequestInit) => {
    calls.push(String(url));
    assert.equal(new Headers(init?.headers).get("authorization"), "Bearer admin");
    if (String(url).endsWith("/users/me")) return Response.json({ user_id: 1, user_role: "ADMIN", user_status: 1 });
    if (init?.method === "PATCH") {
      assert.deepEqual(JSON.parse(new TextDecoder().decode(init.body as ArrayBuffer)), { user_status: 8 });
      return Response.json({ user_id: 42, user_status: 8 });
    }
    assert.ok(String(url).endsWith("/admin/users?page=2&keyword=green"));
    return Response.json({ items: [], total: 0 });
  });
  const list = await forwardBackend(request("admin/users?page=2&keyword=green", "GET", "green_access=admin"), ["admin", "users"]);
  assert.equal(list.status, 200);
  assert.equal(list.headers.get("cache-control"), "no-store");
  const update = await forwardBackend(request("admin/users/42/update", "PATCH", "green_access=admin", { user_status: 8 }), ["admin", "users", "42", "update"]);
  assert.equal(update.status, 200);
  assert.equal(calls.filter((url) => url.endsWith("/users/me")).length, 2);
});

test("admin role lookup failures fail closed, and backend errors are not hidden", async () => {
  const upstream = mock.method(globalThis, "fetch", async () => new Response(null, { status: 503 }));
  assert.equal((await forwardBackend(request("admin/users", "GET", "green_access=admin"), ["admin", "users"])).status, 502);
  assert.equal(upstream.mock.callCount(), 1);
  mock.restoreAll();
  mock.method(globalThis, "fetch", async (url: unknown) => String(url).endsWith("/users/me")
    ? Response.json({ user_id: 1, user_role: "ADMIN", user_status: 1 })
    : new Response("Internal Server Error", { status: 500 }));
  const response = await forwardBackend(request("admin/users", "GET", "green_access=admin"), ["admin", "users"]);
  assert.equal(response.status, 500);
  assert.equal(await response.text(), "Internal Server Error");
});

test("self status changes and unimplemented admin routes are rejected", async () => {
  const upstream = mock.method(globalThis, "fetch", async () => Response.json({ user_id: 1, user_role: "ADMIN", user_status: 1 }));
  assert.equal((await forwardBackend(request("admin/users/1/update", "PATCH", "green_access=admin", { user_status: 8 }), ["admin", "users", "1", "update"])).status, 403);
  for (const path of ["admin/sanctions", "admin/logs/1", "admin/users/1/delete"]) {
    assert.equal((await forwardBackend(request(path, "GET", "green_access=admin"), path.split("/"))).status, 404);
  }
  assert.equal(upstream.mock.callCount(), 1);
});

test("withdrawal forwards the reason and clears both cookies only after success", async () => {
  mock.method(globalThis, "fetch", async (url: unknown, init?: RequestInit) => {
    assert.ok(String(url).endsWith("/users/me/withdraw"));
    assert.equal(init?.method, "PATCH");
    assert.deepEqual(JSON.parse(new TextDecoder().decode(init.body as ArrayBuffer)), { user_withdrawal_reason: "이용하지 않아요" });
    return Response.json({ message: "로그아웃되었습니다." });
  });
  const response = await forwardBackend(request("users/me/withdraw", "PATCH", "green_access=member", { user_withdrawal_reason: "이용하지 않아요" }), ["users", "me", "withdraw"]);
  assert.equal(response.status, 200);
  assert.equal(response.cookies.get("green_access")?.maxAge, 0);
  assert.equal(response.cookies.get("refresh_token")?.maxAge, 0);
  assert.equal(response.cookies.get("green_access")?.path, "/api/backend");
  assert.equal(response.cookies.get("refresh_token")?.path, "/api/backend/auth");
  mock.restoreAll();
  mock.method(globalThis, "fetch", async () => Response.json({ message: "탈퇴 실패" }, { status: 500 }));
  const failed = await forwardBackend(request("users/me/withdraw", "PATCH", "green_access=member", {}), ["users", "me", "withdraw"]);
  assert.equal(failed.status, 500);
  assert.equal(failed.cookies.get("green_access"), undefined);
  assert.equal(failed.cookies.get("refresh_token"), undefined);
});

test("new mutations require same-origin and the removed DELETE endpoint stays closed", async () => {
  const upstream = mock.method(globalThis, "fetch", async () => { throw new Error("must not call"); });
  for (const path of ["users/me/withdraw", "admin/users/42/update"]) {
    const crossSite = request(path, "PATCH", "green_access=member", {});
    crossSite.headers.set("origin", "https://other.example.test");
    assert.equal((await forwardBackend(crossSite, path.split("/"))).status, 403);
  }
  assert.equal((await forwardBackend(request("users/me", "DELETE", "green_access=member"), ["users", "me"])).status, 404);
  assert.equal(upstream.mock.callCount(), 0);
});

test("report read and processing require an active admin, with no unguarded aliases", async () => {
  const upstream = mock.method(globalThis, "fetch", async () => Response.json({ user_id: 1, user_role: "USER", user_status: 1 }));
  for (const [path, method] of [["admin/reports", "GET"], ["admin/reports/1/resolve", "PATCH"]]) {
    assert.equal((await forwardBackend(request(path, method), path.split("/"))).status, 401);
    assert.equal((await forwardBackend(request(path, method, "green_access=member"), path.split("/"))).status, 403);
  }
  assert.equal(upstream.mock.callCount(), 2);
  for (const [path, method] of [["reports", "GET"], ["reports/1", "PATCH"], ["admin/reports", "POST"]]) {
    assert.equal((await forwardBackend(request(path, method, "green_access=admin"), path.split("/"))).status, 404);
  }
  assert.equal(upstream.mock.callCount(), 2);
});

test("guarded reports use the admin backend routes, including report ID equal to admin ID", async () => {
  const calls: string[] = [];
  mock.method(globalThis, "fetch", async (url: unknown, init?: RequestInit) => {
    calls.push(String(url));
    if (String(url).endsWith("/users/me")) return Response.json({ user_id: 1, user_role: "ADMIN", user_status: 1 });
    assert.ok(String(url).includes("/admin/reports"));
    if (init?.method === "PATCH") {
      assert.ok(String(url).endsWith("/admin/reports/1/resolve"));
      assert.deepEqual(JSON.parse(new TextDecoder().decode(init.body as ArrayBuffer)), { report_status: "REJECTED" });
      return new Response(null, { status: 204 });
    }
    assert.ok(String(url).endsWith("/admin/reports?page=2&size=20"));
    return Response.json({ items: [], page: 2 });
  });
  assert.equal((await forwardBackend(request("admin/reports?page=2&size=20", "GET", "green_access=admin"), ["admin", "reports"])).status, 200);
  assert.equal((await forwardBackend(request("admin/reports/1/resolve", "PATCH", "green_access=admin", { report_status: "REJECTED" }), ["admin", "reports", "1", "resolve"])).status, 204);
  assert.equal(calls.length, 4);
});

test("report submission allows members and blocks cross-site requests", async () => {
  const payload = { report_content_type: "POST", post_id: 7, comment_id: null, report_category: "SPAM", report_reason: null };
  const upstream = mock.method(globalThis, "fetch", async (url: unknown, init?: RequestInit) => {
    assert.ok(String(url).endsWith("/reports"));
    assert.deepEqual(JSON.parse(new TextDecoder().decode(init?.body as ArrayBuffer)), payload);
    return Response.json({ report_id: 1 }, { status: 201 });
  });
  const blocked = request("reports", "POST", "green_access=member", payload);
  blocked.headers.set("origin", "https://other.example.test");
  assert.equal((await forwardBackend(blocked, ["reports"])).status, 403);
  assert.equal((await forwardBackend(request("reports", "POST", "green_access=member", payload), ["reports"])).status, 201);
  assert.equal(upstream.mock.callCount(), 1);
});
