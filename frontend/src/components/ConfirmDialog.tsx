"use client";

import { useState, type ReactNode } from "react";
import { Modal } from "./Modal";
import { Alert } from "./ui/Alert";
import { Button } from "./ui/Button";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  /** May throw; the error message is shown inside the dialog. */
  onConfirm: () => Promise<void>;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const [isWorking, setIsWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleConfirm() {
    setIsWorking(true);
    setError(null);
    try {
      await onConfirm();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setIsWorking(false);
    }
  }

  function handleCancel() {
    setError(null);
    onCancel();
  }

  return (
    <Modal open={open} title={title} onClose={handleCancel} dismissible={!isWorking}>
      <div className="space-y-5">
        <div className="text-sm text-zinc-600">{message}</div>
        {error && <Alert>{error}</Alert>}
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={handleCancel} disabled={isWorking}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleConfirm} isLoading={isWorking}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
