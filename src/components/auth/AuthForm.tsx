"use client";

import Link from "next/link";
import { Button } from "@/components/common/Button";
import { FieldLabel, Input } from "@/components/common/FormControls";
import { useAuthForm } from "@/hooks/useAuthForm";

export function AuthForm({
  signup = false,
  next = "/community/all",
  withdrawn = false,
}: {
  signup?: boolean;
  next?: string;
  withdrawn?: boolean;
}) {
  const { loading, verification, password, setPassword, passwordConfirmation, setPasswordConfirmation,
    nickname, setNickname, pending, error, registered, destination, submit } = useAuthForm(signup, next);
  const { email, changeEmail: setEmail } = verification;
  return (
    <main className="mx-auto max-w-md px-6 py-16">
      <Link href="/community/all" className="font-semibold text-brand">
        Green Community
      </Link>
      <h1 className="mt-8 text-2xl font-semibold">
        {signup ? "회원가입" : "로그인"}
      </h1>
      <p className="mt-2 text-sm text-fg-muted">
        이웃과 초록빛 일상을 나눠보세요.
      </p>
      <form onSubmit={submit} className="mt-8 space-y-5">
        {withdrawn && (
          <p role="status" className="rounded-lg border border-border bg-surface-subtle p-4 text-sm text-fg-body">
            탈퇴 신청이 접수되었어요. 30일의 유예 기간 후 탈퇴가 확정됩니다.
          </p>
        )}
        {signup && (
          <div>
            <FieldLabel htmlFor="nickname">닉네임</FieldLabel>
            <Input
              id="nickname"
              className="mt-1.5"
              autoComplete="nickname"
              minLength={2}
              maxLength={50}
              required
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              disabled={pending || registered}
            />
          </div>
        )}
        <div>
          <FieldLabel htmlFor="email">이메일</FieldLabel>
          <Input
            id="email"
            className="mt-1.5"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={pending || registered || verification.pending}
          />
          {signup && !registered && (
            <div className="mt-3 space-y-3">
              <Button type="button" variant="secondary" disabled={pending || verification.pending || verification.verified || !email.trim()}
                onClick={() => {
                  const input = document.getElementById("email") as HTMLInputElement | null;
                  if (input?.reportValidity()) void verification.send();
                }}>
                {verification.verified ? "이메일 인증 완료" : verification.sent ? "인증번호 재발급" : "인증번호 발급"}
              </Button>
              {verification.sent && !verification.verified && (
                <div>
                  <FieldLabel htmlFor="email-code">인증번호</FieldLabel>
                  <div className="mt-1.5 flex gap-2">
                    <Input id="email-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6}
                      placeholder="숫자 6자리" value={verification.code} disabled={pending || verification.pending}
                      onChange={(event) => verification.setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} />
                    <Button type="button" className="shrink-0" disabled={pending || verification.pending || verification.code.length !== 6}
                      onClick={() => void verification.verify()}>인증 확인</Button>
                  </div>
                </div>
              )}
              {verification.pending && <p role="status" className="text-xs text-fg-muted">인증 요청을 처리하고 있어요.</p>}
              {verification.message && <p role="status" className="text-xs text-brand">{verification.message}</p>}
              {verification.error && <p role="alert" className="text-xs text-danger">{verification.error}</p>}
            </div>
          )}
        </div>
        <div>
          <FieldLabel htmlFor="password">비밀번호</FieldLabel>
          <Input
            id="password"
            className="mt-1.5"
            type="password"
            autoComplete={signup ? "new-password" : "current-password"}
            minLength={8}
            maxLength={72}
            required
            disabled={pending}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <p className="mt-1 text-xs text-fg-muted">
            8자 이상, UTF-8 기준 72바이트 이내로 입력해주세요.
          </p>
        </div>
        {signup && !registered && (
          <div>
            <FieldLabel htmlFor="password-confirmation">비밀번호 확인</FieldLabel>
            <Input
              id="password-confirmation"
              className="mt-1.5"
              type="password"
              autoComplete="new-password"
              required
              disabled={pending}
              value={passwordConfirmation}
              onChange={(e) => setPasswordConfirmation(e.target.value)}
            />
          </div>
        )}
        {registered && (
          <p role="status" className="text-sm text-brand">
            가입이 완료됐어요. 로그인하여 계속해주세요.
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        <Button
          type="submit"
          variant="brand"
          size="lg"
          className="w-full"
          loading={pending}
          disabled={loading || verification.pending || (signup && !registered && !verification.verified)}
        >
          {signup && !registered ? "가입하고 시작하기" : "로그인"}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-fg-muted">
        {signup ? "이미 계정이 있나요?" : "처음 방문하셨나요?"}{" "}
        <Link
          className="font-medium text-fg underline"
          href={`${signup ? "/login" : "/signup"}?next=${encodeURIComponent(destination)}`}
        >
          {signup ? "로그인" : "회원가입"}
        </Link>
      </p>
    </main>
  );
}
