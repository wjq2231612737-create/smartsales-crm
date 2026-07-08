import { AlertTriangle, RefreshCcw } from "lucide-react";
import { TicketListItem } from "../types";
import StatusBadge from "./StatusBadge";

interface TicketListProps {
  tickets: TicketListItem[];
  selectedId: string | null;
  loading: boolean;
  error: string | null;
  onSelect: (ticketId: string) => void;
  onRefresh: () => void;
}

function formatTime(value: string): string {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
}

function confidenceText(value: number | null): string {
  if (value === null || Number.isNaN(value)) {
    return "未知";
  }
  return `${Math.round(value * 100)}%`;
}

export default function TicketList({
  tickets,
  selectedId,
  loading,
  error,
  onSelect,
  onRefresh
}: TicketListProps) {
  return (
    <section className="ticket-list-panel">
      <div className="panel-title-row">
        <div>
          <h2>工单列表</h2>
          <p>{tickets.length} 条记录</p>
        </div>
        <button className="icon-button" type="button" onClick={onRefresh} title="刷新">
          <RefreshCcw size={16} />
        </button>
      </div>

      {error && (
        <div className="inline-alert">
          <AlertTriangle size={16} />
          <span>{error}</span>
        </div>
      )}

      <div className="ticket-list">
        {loading && <div className="empty-state">正在加载工单</div>}
        {!loading && tickets.length === 0 && <div className="empty-state">暂无匹配工单</div>}
        {tickets.map((ticket) => (
          <button
            key={ticket.id}
            className={`ticket-row ${selectedId === ticket.id ? "active" : ""}`}
            type="button"
            onClick={() => onSelect(ticket.id)}
          >
            <div className="ticket-row-main">
              <div className="ticket-row-title">{ticket.title}</div>
              <StatusBadge status={ticket.status} manualRequired={ticket.manual_required} />
            </div>
            <div className="ticket-row-meta">
              <span>{ticket.category || "未分类"}</span>
              <span>置信度 {confidenceText(ticket.confidence)}</span>
              <span>{formatTime(ticket.updated_at)}</span>
            </div>
            <div className="confidence-track" aria-hidden="true">
              <span style={{ width: `${Math.round((ticket.confidence || 0) * 100)}%` }} />
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
