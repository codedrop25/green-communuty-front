"use client";

import { useId } from "react";
import { Flag } from "lucide-react";
import { Button } from "@/components/common/Button";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { FieldLabel, Select, Textarea } from "@/components/common/FormControls";
import { useReport } from "@/hooks/useReport";
import { REPORT_CATEGORIES, type ReportCategory, type ReportTarget } from "@/lib/api/reports";

export function ReportButton({ target, compact = false, label = "게시글 신고" }: {
  target: ReportTarget;
  compact?: boolean;
  label?: string;
}) {
  const report = useReport(target);
  const id = useId();
  return (
    <div>
      <Button type="button" variant={compact ? "ghost" : "secondary"} size={compact ? "sm" : "md"}
        aria-label={report.submitted ? `${label} 접수 완료` : label}
        className={compact ? "px-0 text-xs font-normal text-fg-muted" : undefined}
        leftIcon={compact ? undefined : <Flag aria-hidden="true" className="size-3.5" />}
        disabled={report.submitted} onClick={report.show}>
        {report.submitted ? "신고 접수됨" : "신고"}
      </Button>
      {report.submitted && <span role="status" className="sr-only">신고가 접수되었어요.</span>}
      <ConfirmDialog open={report.open} title={label} description="신고 분류를 선택하고 필요한 내용을 알려주세요. 운영자가 확인할 예정입니다."
        confirmLabel="신고 접수" confirmDisabled={!report.category} danger={false}
        pending={report.pending} error={report.error} onClose={report.close} onConfirm={() => void report.submit()}>
        <fieldset disabled={report.pending} className="space-y-4">
          <div>
            <FieldLabel htmlFor={`${id}-category`}>신고 분류</FieldLabel>
            <Select id={`${id}-category`} className="mt-2" required value={report.category}
              onChange={(event) => report.setCategory(event.target.value as ReportCategory | "")}>
              <option value="">분류를 선택해주세요</option>
              {Object.entries(REPORT_CATEGORIES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </Select>
          </div>
          <div>
            <FieldLabel htmlFor={`${id}-reason`}>상세 사유 (선택)</FieldLabel>
            <Textarea id={`${id}-reason`} className="mt-2" rows={4} value={report.reason}
              placeholder="신고 내용을 설명해주세요" onChange={(event) => report.setReason(event.target.value)} />
          </div>
        </fieldset>
      </ConfirmDialog>
    </div>
  );
}
