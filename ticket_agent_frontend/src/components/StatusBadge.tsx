import { CircleCheck, CircleX, Clock3, Loader2, UserRoundCheck } from "lucide-react";

interface StatusBadgeProps {
  status: string;
  manualRequired?: boolean;
}

const statusLabel: Record<string, string> = {
  submitted: "已提交",
  ai_processing: "AI 处理中",
  waiting_manual: "需人工",
  resolved: "AI 已建议",
  closed: "已关闭",
  failed: "处理失败"
};

export function statusText(status: string): string {
  return statusLabel[status] || status;
}

export default function StatusBadge({ status, manualRequired }: StatusBadgeProps) {
  const normalized = manualRequired ? "waiting_manual" : status;
  const Icon =
    normalized === "resolved"
      ? CircleCheck
      : normalized === "closed"
        ? CircleX
        : normalized === "waiting_manual"
          ? UserRoundCheck
          : normalized === "ai_processing"
            ? Loader2
            : Clock3;

  return (
    <span className={`status-badge status-${normalized}`}>
      <Icon size={14} />
      {statusText(normalized)}
    </span>
  );
}
