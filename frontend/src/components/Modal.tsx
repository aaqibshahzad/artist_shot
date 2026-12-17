"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

interface ModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  /** Set to false while saving, so Esc or a backdrop click can't close the modal mid-request. */
  dismissible?: boolean;
  children: ReactNode;
}

/**
 * Built on the native <dialog> element, which gives focus trapping,
 * Esc to close and correct screen-reader semantics for free.
 */
export function Modal({ open, title, onClose, dismissible = true, children }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        // Esc key
        event.preventDefault();
        if (dismissible) onClose();
      }}
      onClick={(event) => {
        // A click on the backdrop targets the <dialog> itself, not its content.
        if (event.target === event.currentTarget && dismissible) onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-lg bg-white p-0 shadow-xl backdrop:bg-zinc-900/50"
    >
      {/* Content only exists while open, so forms start fresh every time. */}
      {open && (
        <div className="p-6">
          <h2 id={titleId} className="mb-5 text-lg font-semibold text-zinc-900">
            {title}
          </h2>
          {children}
        </div>
      )}
    </dialog>
  );
}
