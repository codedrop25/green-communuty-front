import assert from "node:assert/strict";
import { afterEach, mock, test } from "node:test";
import { reportsApi, reportCategoryLabel } from "../src/lib/api/reports";

afterEach(() => mock.restoreAll());

test("post and reply reports send target IDs without trusting a reported user ID", async () => {
  const bodies: object[] = [];
  mock.method(globalThis, "fetch", async (url: unknown, init?: RequestInit) => {
    assert.equal(url, "/api/backend/reports");
    assert.equal(init?.method, "POST");
    bodies.push(JSON.parse(init?.body as string));
    return Response.json({ report_id: bodies.length }, { status: 201 });
  });
  await reportsApi.create({ type: "POST", postId: 7 }, "SPAM", "  광고 링크  ");
  await reportsApi.create({ type: "COMMENT", postId: 7, commentId: 19 }, "ABUSE", "  ");
  assert.deepEqual(bodies, [
    { report_content_type: "POST", post_id: 7, comment_id: null, report_category: "SPAM", report_reason: "광고 링크" },
    { report_content_type: "COMMENT", post_id: 7, comment_id: 19, report_category: "ABUSE", report_reason: null },
  ]);
});

test("report management uses only the guarded facade and normalizes UTC timestamps", async () => {
  mock.method(globalThis, "fetch", async (url: unknown, init?: RequestInit) => {
    if (init?.method === "PATCH") {
      assert.equal(url, "/api/backend/admin/reports/17");
      assert.deepEqual(JSON.parse(init.body as string), { report_status: "ACCEPTED", user_sanction_type: null, expires_at: null });
      return new Response(null, { status: 204 });
    }
    assert.equal(url, "/api/backend/admin/reports?page=2&size=20");
    return Response.json({ items: [{ created_at: "2026-11-18T02:00:00" }], page: 2, size: 20, total: 21, total_pages: 2 });
  });
  assert.equal((await reportsApi.pending(2)).items[0].created_at, "2026-11-18T02:00:00Z");
  assert.equal(await reportsApi.process(17, "ACCEPTED"), undefined);
  assert.equal(reportCategoryLabel("OTHER"), "기타");
  assert.equal(reportCategoryLabel("NEW_CATEGORY"), "NEW_CATEGORY");
});

test("report failures remain failures, including non-JSON backend errors", async () => {
  mock.method(globalThis, "fetch", async () => new Response("Internal Server Error", { status: 500 }));
  await assert.rejects(reportsApi.create({ type: "POST", postId: 1 }, "OTHER", ""), { status: 500 });
  await assert.rejects(reportsApi.process(1, "REJECTED"), { status: 500 });
});
