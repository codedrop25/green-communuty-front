// Disposable browser-test environment. No real backend or database is used.
// Run: npm run build, then node_modules/.bin/tsx tests/serve-admin.ts
// Open http://127.0.0.3:3002/admin. Accounts: admin@example.test or
// member@example.test, password: test-password. Stop with Ctrl+C.
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const users = Array.from({ length: 23 }, (_, index) => ({
  user_id: index + 1,
  user_email: (index === 0 ? "admin@example.test" : index === 1 ? "member@example.test" : `member${index + 1}@example.test`) as string | null,
  user_nickname: (index === 0 ? "초록관리자" : `초록회원${index + 1}`) as string | null,
  user_role: index === 0 ? "ADMIN" : "USER",
  user_is_active: true,
  user_created_at: "2026-11-01T00:00:00Z",
}));
users.push({ ...users[1], user_id: 24, user_email: null, user_nickname: null, user_is_active: false });
const sessions = new Map<string, number>();
const requests: { method: string; path: string }[] = [];
let withdrawals = 0;
const posts = [
  { post_id: 1, post_title: "함께 지키는 커뮤니티 이용 안내", post_content: "서로 존중하는 대화를 나눠주세요.\n문제가 있는 게시글이나 댓글은 신고로 알려주실 수 있어요.", author: { user_id: 3, user_nickname: "초록회원3" }, created_at: "2026-11-18T00:00:00", post_view_count: 12, post_like_count: 2, is_liked: false, has_images: false },
  { post_id: 2, post_title: "오늘의 산책 기록", post_content: "동네 공원에서 담은 풍경을 함께 나눠요.", author: { user_id: 2, user_nickname: "초록회원2" }, created_at: "2026-11-18T01:00:00", post_view_count: 3, post_like_count: 0, is_liked: false, has_images: false },
];
const comments = [
  { comment_id: 101, author_id: 3, comment_content: "모두가 편하게 이야기할 수 있는 공간이면 좋겠어요.", created_at: "2026-11-18T01:00:00", parent_comment_id: null, reply_count: 1 },
  { comment_id: 102, author_id: 4, comment_content: "의견에 공감해요. 함께 지켜가요.", created_at: "2026-11-18T02:00:00", parent_comment_id: 101, reply_count: 0 },
  { comment_id: 103, author_id: 2, comment_content: "좋은 안내 감사합니다.", created_at: "2026-11-18T03:00:00", parent_comment_id: null, reply_count: 0 },
];
const reports = Array.from({ length: 21 }, (_, index) => ({
  report_id: index + 1, reporter_user_id: 3, report_content_type: "POST", post_id: 1,
  comment_id: null as number | null, reported_user_id: 3, report_category: "SPAM",
  report_reason: index === 0 ? "관련 없는 광고 링크가 반복해서 게시되고 있습니다. 확인을 부탁드립니다." : `같은 광고가 반복되어 신고합니다. (${index + 1})`,
  report_status: "PENDING", user_sanction_type: null, created_at: "2026-11-18T02:00:00",
}));
const images: { image_id: number; post_id: number; image_url: string; filename: string; bytes: Buffer; type: string }[] = [];
const uploadAttempts: { postId: number; filename: string }[] = [];
let processFailure = true;
let reportListFailure = false;

const backend = createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", "http://127.0.0.1:8002");
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(Buffer.from(chunk));
  const bytes = Buffer.concat(chunks);
  const multipart = request.headers["content-type"]?.startsWith("multipart/form-data");
  const body = bytes.length && !multipart ? JSON.parse(bytes.toString()) : {};
  const send = (value: unknown, status = 200) => {
    response.writeHead(status, { "content-type": "application/json" });
    response.end(JSON.stringify(value));
  };
  if (url.pathname === "/__fixture/state") return send({ users, requests, withdrawals, posts, reports, images: images.map(({ image_id, post_id, filename }) => ({ image_id, post_id, filename })), uploadAttempts });
  if (url.pathname.startsWith("/__fixture/images/")) {
    const image = images.find((image) => image.image_id === Number(url.pathname.split("/").pop()));
    if (!image) return send({}, 404);
    response.writeHead(200, { "content-type": image.type });
    return response.end(image.bytes);
  }
  if (url.pathname === "/__fixture/failure" && request.method === "POST") {
    reportListFailure = !!body.reportList;
    return send({ ok: true });
  }
  if (url.pathname === "/__fixture/role" && request.method === "POST") {
    users[0].user_role = body.role;
    return send({ ok: true });
  }
  requests.push({ method: request.method ?? "GET", path: url.pathname + url.search });
  const path = url.pathname.replace(/^\/api\/v1/, "");
  const issue = (id: number) => {
    const token = `fixture-${id}-${sessions.size}`;
    sessions.set(token, id);
    response.setHeader("Set-Cookie", `refresh_token=${token}; Path=/api/v1/auth; HttpOnly; SameSite=Lax`);
    send({ access_token: token, expires_in: 1800 });
  };
  if (path === "/auth/login") {
    const user = users.find((item) => item.user_email === body.email && item.user_is_active);
    if (!user || body.password !== "test-password") return send({ message: "이메일 또는 비밀번호가 올바르지 않습니다." }, 401);
    return issue(user.user_id);
  }
  if (path === "/auth/refresh") {
    const token = request.headers.cookie?.match(/refresh_token=([^;]+)/)?.[1];
    const user = users.find((item) => item.user_id === sessions.get(token ?? "") && item.user_is_active);
    if (!user) return send({ message: "세션이 만료되었습니다." }, 401);
    return issue(user.user_id);
  }
  if (path === "/auth/logout") return send({ message: "로그아웃되었습니다." });
  const token = request.headers.authorization?.replace(/^Bearer /, "");
  const current = users.find((item) => item.user_id === sessions.get(token ?? "") && item.user_is_active);
  if (!current) return send({ message: "로그인이 필요합니다." }, 401);
  if (path === "/users/me") {
    if (request.method === "PATCH") current.user_nickname = body.user_nickname;
    return send(current);
  }
  if (path === "/users/me/withdraw" && request.method === "PATCH") {
    if (body.user_withdrawal_reason === "오류 테스트") return send({ message: "회원 탈퇴 처리 중 오류가 발생했습니다." }, 500);
    if (!body.user_withdrawal_reason?.trim()) return send({ message: "탈퇴 사유를 입력해주세요." }, 422);
    withdrawals++;
    current.user_is_active = false;
    current.user_email = null;
    current.user_nickname = null;
    response.setHeader("Set-Cookie", "refresh_token=; Path=/api/v1/auth; HttpOnly; Max-Age=0");
    return send({ message: "로그아웃되었습니다." });
  }
  if (path.startsWith("/admin/")) {
    if (current.user_role !== "ADMIN") return send({ detail: "관리자 권한이 필요합니다." }, 403);
    if (path === "/admin/users") {
      const keyword = url.searchParams.get("keyword") ?? "";
      if (keyword === "서버오류") return send({ message: "회원 목록을 불러오지 못했습니다." }, 500);
      const matches = users.filter((item) => !keyword || item.user_nickname?.includes(keyword));
      const page = Number(url.searchParams.get("page") ?? 1);
      const size = Number(url.searchParams.get("size") ?? 20);
      return send({ items: matches.slice((page - 1) * size, page * size).map(({ user_id, user_email }) => ({ user_id, user_email })), total: matches.length, page, size, total_pages: Math.ceil(matches.length / size) });
    }
    const user = users.find((item) => item.user_id === Number(path.split("/")[3]));
    if (!user) return send({ message: "회원을 찾을 수 없습니다." }, 404);
    if (request.method === "PATCH") user.user_is_active = body.user_is_active;
    return send(user);
  }
  if (path === "/reports") {
    if (request.method === "POST") {
      if (body.report_reason === "오류 테스트") return send({ message: "신고 접수 중 오류가 발생했습니다." }, 500);
      if (!body.report_category || !posts.some((post) => post.post_id === body.post_id)) return send({ message: "신고 대상을 확인해주세요." }, 422);
      const report = { ...reports[0], ...body, report_id: reports.length + 1, reporter_user_id: current.user_id, reported_user_id: body.comment_id === 102 ? 4 : 3, report_status: "PENDING", created_at: new Date().toISOString() };
      reports.push(report);
      return send(report, 201);
    }
    if (reportListFailure) return send({ message: "신고 목록을 불러오지 못했습니다." }, 500);
    const pending = reports.filter((report) => report.report_status === "PENDING");
    const page = Number(url.searchParams.get("page") ?? 1);
    const size = Number(url.searchParams.get("size") ?? 20);
    return send({ items: pending.slice((page - 1) * size, page * size), total: pending.length, page, size, total_pages: Math.ceil(pending.length / size) });
  }
  if (/^\/reports\/\d+$/.test(path) && request.method === "PATCH") {
    if (processFailure) { processFailure = false; return send({ message: "신고 처리 중 오류가 발생했습니다. 다시 시도해주세요." }, 500); }
    const report = reports.find((report) => report.report_id === Number(path.split("/")[2]));
    if (!report || report.report_status !== "PENDING") return send({ message: "이미 처리된 신고입니다." }, 409);
    for (const item of reports) if (item.report_status === "PENDING" && item.report_content_type === report.report_content_type && item.post_id === report.post_id && item.comment_id === report.comment_id) item.report_status = body.report_status;
    response.writeHead(204);
    return response.end();
  }
  if (path === "/posts") {
    if (request.method === "POST") {
      const post = { ...posts[1], ...body, post_id: posts.length + 1, author: { user_id: current.user_id, user_nickname: current.user_nickname! }, has_images: false };
      posts.push(post);
      return send(post, 201);
    }
    return send({ items: posts, notices: [], page: 1, size: 20, total: posts.length, total_pages: 1 });
  }
  if (/^\/posts\/\d+$/.test(path)) {
    const post = posts.find((post) => post.post_id === Number(path.split("/")[2]));
    if (!post) return send({ message: "게시글을 찾을 수 없습니다." }, 404);
    if (request.method === "PATCH") Object.assign(post, body);
    return send(post);
  }
  if (/^\/posts\/\d+\/comments$/.test(path)) return send({ items: comments.filter((comment) => comment.parent_comment_id === null), page: 1, size: 20, total: 2, total_pages: 1 });
  if (path === "/comments/101/replies") return send(comments.filter((comment) => comment.parent_comment_id === 101));
  if (/^\/posts\/\d+\/images$/.test(path)) {
    const postId = Number(path.split("/")[2]);
    const post = posts.find((post) => post.post_id === postId)!;
    if (request.method === "POST") {
      if (post.author.user_id !== current.user_id) return send({ message: "본인의 게시글에만 첨부할 수 있습니다." }, 403);
      const form = await new Response(bytes, { headers: { "content-type": request.headers["content-type"]! } }).formData();
      const file = form.get("image") as File;
      uploadAttempts.push({ postId, filename: file.name });
      if (file.name === "retry.png" && uploadAttempts.filter((attempt) => attempt.filename === file.name).length === 1) return send({ message: "사진 저장에 실패했습니다. 다시 시도해주세요." }, 503);
      const image = { image_id: images.length + 1, post_id: postId, image_url: `http://127.0.0.1:8002/__fixture/images/${images.length + 1}`, filename: file.name, bytes: Buffer.from(await file.arrayBuffer()), type: file.type };
      images.push(image);
      post.has_images = true;
      return send({ image_id: image.image_id, post_id: postId, image_url: image.image_url }, 201);
    }
    return send(images.filter((image) => image.post_id === postId).map(({ image_id, post_id, image_url }) => ({ image_id, post_id, image_url })));
  }
  if (path === "/menus") return send([]);
  send({ message: "지원하지 않는 테스트 요청입니다." }, 404);
});

backend.listen(8002, "127.0.0.1", () => {
  const server = spawn(process.execPath, [require.resolve("next/dist/bin/next"), "start", "--hostname", "127.0.0.3", "--port", "3002"], {
    stdio: "inherit",
    windowsHide: true,
    env: { ...process.env, BACKEND_API_URL: "http://127.0.0.1:8002/api/v1" },
  });
  server.on("exit", (code) => { backend.close(); process.exitCode = code ?? 0; });
  const stop = () => { server.kill(); backend.close(); };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
});
