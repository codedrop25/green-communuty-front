import Link from "next/link";
import { Button } from "@/components/common/Button";
import { ADMIN_PAGE_SIZE } from "@/lib/api/admin";

export function AdminPage({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
    <p className="mb-2 text-xs font-medium text-fg-muted">관리자</p>
    <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
    <p className="mt-2 text-sm text-fg-muted">{description}</p>
    <div className="mt-6 space-y-5">{children}</div>
  </main>;
}

export function AdminFeedback({ loading, error, message, reload }: {
  loading?: boolean; error?: string; message?: string; reload?: () => void;
}) {
  return <>
    {loading && <p role="status" className="text-sm text-fg-muted">불러오고 있어요.</p>}
    {error && <div><p role="alert" className="text-sm text-danger">{error}</p>
      {reload && <Button variant="secondary" className="mt-3" onClick={reload}>다시 시도</Button>}</div>}
    {message && <p role="status" className="text-sm text-brand">{message}</p>}
  </>;
}

// These endpoints return arrays without a total count. Do not invent a total.
export function AdminPager({ page, count, href }: { page: number; count: number; href: string }) {
  return <nav aria-label="관리 목록 페이지" className="flex items-center justify-between gap-3 text-sm">
    <span className="text-fg-muted">{page}페이지 · {count}건</span>
    <div className="flex gap-4">
      {page > 1 && <Link className="underline" href={`${href}?page=${page - 1}`}>이전</Link>}
      {count === ADMIN_PAGE_SIZE && <Link className="underline" href={`${href}?page=${page + 1}`}>다음</Link>}
    </div>
  </nav>;
}
