import { Bot, CheckCircle2, ClipboardList, Inbox, UserRoundCheck } from "lucide-react";
import { StatusFilter, TicketListItem } from "../types";

interface StatusTabsProps {
  value: StatusFilter;
  tickets: TicketListItem[];
  onChange: (value: StatusFilter) => void;
}

const tabs: Array<{
  value: StatusFilter;
  label: string;
  icon: typeof Inbox;
}> = [
  { value: "all", label: "全部", icon: Inbox },
  { value: "pending", label: "待处理", icon: ClipboardList },
  { value: "ai_suggested", label: "AI 已建议", icon: Bot },
  { value: "human", label: "需人工", icon: UserRoundCheck },
  { value: "closed", label: "已关闭", icon: CheckCircle2 }
];

function countByFilter(tickets: TicketListItem[], filter: StatusFilter): number {
  if (filter === "all") {
    return tickets.length;
  }
  if (filter === "pending") {
    return tickets.filter((ticket) =>
      ["submitted", "ai_processing"].includes(ticket.status)
    ).length;
  }
  if (filter === "ai_suggested") {
    return tickets.filter((ticket) => ticket.status === "resolved" && ticket.ai_summary).length;
  }
  if (filter === "human") {
    return tickets.filter((ticket) => ticket.manual_required || ticket.status === "waiting_manual")
      .length;
  }
  return tickets.filter((ticket) => ticket.status === "closed").length;
}

export default function StatusTabs({ value, tickets, onChange }: StatusTabsProps) {
  return (
    <div className="status-tabs" role="tablist" aria-label="工单状态筛选">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const active = value === tab.value;
        return (
          <button
            key={tab.value}
            className={`status-tab ${active ? "active" : ""}`}
            type="button"
            onClick={() => onChange(tab.value)}
          >
            <Icon size={16} />
            <span>{tab.label}</span>
            <strong>{countByFilter(tickets, tab.value)}</strong>
          </button>
        );
      })}
    </div>
  );
}
