import type { ReactNode } from "react";

interface AlertProps {
  tone?: "error" | "success";
  children: ReactNode;
  /** Optional action, e.g. a "Try again" button. */
  action?: ReactNode;
}

const TONES = {
  error: "border-red-200 bg-red-50 text-red-800",
  success: "border-emerald-200 bg-emerald-50 text-emerald-800",
};

export function Alert({ tone = "error", children, action }: AlertProps) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`flex items-center justify-between gap-4 rounded-md border px-4 py-3 text-sm ${TONES[tone]}`}
    >
      <div>{children}</div>
      {action}
    </div>
  );
}
