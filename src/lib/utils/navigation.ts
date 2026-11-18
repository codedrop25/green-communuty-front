export function loginDestination(next: string): string {
  if (!next.startsWith("/") || next.startsWith("//") || /[\\\u0000-\u0020]/.test(next))
    return "/community/all";
  try {
    const url = new URL(next, "https://green.invalid");
    if (url.origin === "https://green.invalid" &&
      (url.pathname.startsWith("/community/") || url.pathname === "/admin" || url.pathname.startsWith("/admin/")))
      return `${url.pathname}${url.search}${url.hash}`;
  } catch { /* Invalid destinations use the community home. */ }
  return "/community/all";
}
