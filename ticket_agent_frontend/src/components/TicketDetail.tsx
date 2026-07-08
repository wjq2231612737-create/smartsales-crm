import { Bot, Check, FileText, ShieldAlert, UserPlus, XCircle } from "lucide-react";
import { updateTicketAction } from "../api/tickets";
import { TicketAction, TicketDetail as TicketDetailType } from "../types";
import FieldTable from "./FieldTable";
import StatusBadge from "./StatusBadge";
import ToolTimeline from "./ToolTimeline";

interface TicketDetailProps {
  ticket: TicketDetailType | null;
  loading: boolean;
  actionLoading: TicketAction | null;
  actionError: string | null;
  onActionStart: (action: TicketAction) => void;
  onActionDone: (ticket: TicketDetailType) => void;
  onActionError: (message: string) => void;
}

function confidenceText(value: number | null): string {
  if (value === null || Number.isNaN(value)) {
    return "未知";
  }
  return `${Math.round(value * 100)}%`;
}

function categoryText(value: string | null): string {
  if (!value) {
    return "未分类";
  }
  const map: Record<string, string> = {
    order_query: "订单查询",
    logistics_query: "物流查询",
    refund_request: "退款申请",
    product_issue: "商品问题",
    complaint: "投诉",
    other: "其他"
  };
  return map[value] || value;
}

export default function TicketDetail({
  ticket,
  loading,
  actionLoading,
  actionError,
  onActionStart,
  onActionDone,
  onActionError
}: TicketDetailProps) {
  async function handleAction(action: TicketAction) {
    if (!ticket) {
      return;
    }
    onActionStart(action);
    try {
      const updated = await updateTicketAction(ticket.id, action);
      onActionDone(updated);
    } catch (err) {
      onActionError(err instanceof Error ? err.message : "操作失败");
    }
  }

  if (loading) {
    return <section className="detail-panel empty-detail">正在加载工单详情</section>;
  }

  if (!ticket) {
    return (
      <section className="detail-panel empty-detail">
        <FileText size={36} />
        <p>选择左侧工单查看详情</p>
      </section>
    );
  }

  return (
    <section className="detail-panel">
      <header className="detail-header">
        <div>
          <div className="detail-kicker">工单详情</div>
          <h1>{ticket.title}</h1>
          <div className="detail-meta">
            <span>ID {ticket.id}</span>
            <StatusBadge status={ticket.status} manualRequired={ticket.manual_required} />
          </div>
        </div>
        <div className="action-bar">
          <button
            className="action-button accept"
            type="button"
            onClick={() => handleAction("accept_suggestion")}
            disabled={Boolean(actionLoading)}
          >
            <Check size={16} />
            {actionLoading === "accept_suggestion" ? "处理中" : "接受建议"}
          </button>
          <button
            className="action-button handoff"
            type="button"
            onClick={() => handleAction("handoff")}
            disabled={Boolean(actionLoading)}
          >
            <UserPlus size={16} />
            {actionLoading === "handoff" ? "处理中" : "转人工"}
          </button>
          <button
            className="action-button close"
            type="button"
            onClick={() => handleAction("close")}
            disabled={Boolean(actionLoading)}
          >
            <XCircle size={16} />
            {actionLoading === "close" ? "处理中" : "关闭工单"}
          </button>
        </div>
      </header>

      {actionError && (
        <div className="inline-alert action-alert">
          <ShieldAlert size={16} />
          <span>{actionError}</span>
        </div>
      )}

      <div className="detail-grid">
        <section className="section-block span-2">
          <div className="section-title">
            <FileText size={17} />
            <h2>用户原始问题</h2>
          </div>
          <p className="question-text">{ticket.content}</p>
        </section>

        <section className="section-block">
          <div className="section-title">
            <Bot size={17} />
            <h2>AI 分类</h2>
          </div>
          <div className="metric-grid">
            <div>
              <span>分类</span>
              <strong>{categoryText(ticket.category)}</strong>
            </div>
            <div>
              <span>置信度</span>
              <strong>{confidenceText(ticket.confidence)}</strong>
            </div>
            <div>
              <span>优先级</span>
              <strong>{ticket.priority}</strong>
            </div>
          </div>
        </section>

        <section className="section-block">
          <div className="section-title">
            <FileText size={17} />
            <h2>提取字段</h2>
          </div>
          <FieldTable fields={ticket.extracted_fields} />
        </section>

        <section className="section-block span-2">
          <div className="section-title">
            <Bot size={17} />
            <h2>AI 处理建议</h2>
          </div>
          <div className="suggestion-box">
            {ticket.ai_suggestion || ticket.final_answer || "暂无建议"}
          </div>
        </section>

        <section className="section-block span-2">
          <div className="section-title">
            <ShieldAlert size={17} />
            <h2>工具调用记录</h2>
          </div>
          <ToolTimeline records={ticket.tool_calls} />
        </section>
      </div>
    </section>
  );
}
