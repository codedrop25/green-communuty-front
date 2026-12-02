"use client";

import { Button } from "@/components/common/Button";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { FieldLabel, FieldMessage, Textarea } from "@/components/common/FormControls";
import { useWithdrawal } from "@/hooks/useWithdrawal";

export function WithdrawalForm({ disabled = false }: { disabled?: boolean }) {
  const withdrawal = useWithdrawal();
  return (
    <section aria-labelledby="withdrawal-title" className="mt-10 border-t border-border pt-8">
      <h2 id="withdrawal-title" className="text-base font-semibold">회원탈퇴</h2>
      <p className="mt-2 text-sm leading-6 text-fg-secondary">
        탈퇴하면 이 계정으로 로그인할 수 없으며, 모든 기기에서 로그아웃됩니다.
        30일의 유예 기간 후 탈퇴가 확정됩니다.
        작성한 게시글과 댓글은 자동으로 삭제되지 않으니 탈퇴 전에 확인해주세요.
      </p>
      <form className="mt-5 space-y-4" onSubmit={(event) => { event.preventDefault(); withdrawal.open(); }}>
        <div>
          <FieldLabel htmlFor="withdrawal-reason">탈퇴 사유</FieldLabel>
          <Textarea id="withdrawal-reason" className="mt-2" rows={3} required maxLength={255}
            placeholder="탈퇴 사유를 입력해주세요" aria-describedby="withdrawal-reason-hint"
            value={withdrawal.reason} disabled={withdrawal.pending}
            onChange={(event) => withdrawal.setReason(event.target.value)} />
          <FieldMessage id="withdrawal-reason-hint">{withdrawal.reason.length} / 255자</FieldMessage>
        </div>
        <label className="flex items-start gap-2 text-[13px] leading-5 text-fg-body">
          <input type="checkbox" className="mt-1 accent-primary" required
            checked={withdrawal.acknowledged} disabled={withdrawal.pending}
            onChange={(event) => withdrawal.setAcknowledged(event.target.checked)} />
          안내 사항을 확인했으며 회원탈퇴에 동의합니다.
        </label>
        <Button type="submit" variant="danger" disabled={disabled || !withdrawal.valid || withdrawal.pending}>회원탈퇴</Button>
      </form>
      <ConfirmDialog open={withdrawal.confirming} title="정말 탈퇴하시겠어요?"
        description="탈퇴 신청 시 모든 기기에서 로그아웃되며, 30일의 유예 기간 후 탈퇴가 확정됩니다."
        confirmLabel="탈퇴하기" pending={withdrawal.pending} error={withdrawal.error}
        onClose={withdrawal.close} onConfirm={() => void withdrawal.submit()} />
    </section>
  );
}
