"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { Button } from "./Button";

export function ConfirmDialog({ open, title, description, confirmLabel, pending = false, error, danger = true, confirmDisabled = false, children, onClose, onConfirm }: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  pending?: boolean;
  error?: string;
  danger?: boolean;
  confirmDisabled?: boolean;
  children?: ReactNode;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const element = dialog.current;
    if (open && !element?.open) element?.showModal();
    if (!open && element?.open) element.close();
  }, [open]);
  useEffect(() => {
    const element = dialog.current;
    // Disabling the submit button can move focus to the document on failure.
    if (open && !pending && element && !element.contains(document.activeElement)) {
      element.querySelector<HTMLButtonElement>("button")?.focus();
    }
  }, [open, pending]);
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [open]);
  return (
    <dialog ref={dialog} aria-labelledby={`${id}-title`} aria-describedby={`${id}-description`}
      className="m-auto max-h-[calc(100%_-_2rem)] w-[calc(100%_-_2rem)] max-w-md overflow-y-auto rounded-lg border border-border bg-surface p-6 text-fg shadow-lg backdrop:bg-black/30"
      onCancel={(event) => { event.preventDefault(); if (!pending) onClose(); }}>
      <h2 id={`${id}-title`} className="text-base font-semibold">{title}</h2>
      <p id={`${id}-description`} className="mt-3 break-words text-sm leading-6 text-fg-secondary">{description}</p>
      {children && <div className="mt-4">{children}</div>}
      {error && <p role="alert" className="mt-4 text-sm text-danger">{error}</p>}
      <div className="mt-6 flex justify-end gap-2">
        <Button type="button" variant="secondary" disabled={pending} onClick={onClose}>취소</Button>
        <Button type="button" variant={danger ? "danger" : "primary"} disabled={confirmDisabled} loading={pending} onClick={onConfirm}>{confirmLabel}</Button>
      </div>
    </dialog>
  );
}
