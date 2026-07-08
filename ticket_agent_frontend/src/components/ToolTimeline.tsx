import { CheckCircle2, Wrench, XCircle } from "lucide-react";
import { ToolCallRecord } from "../types";

interface ToolTimelineProps {
  records: ToolCallRecord[];
}

function formatJson(value: unknown): string {
  if (value === null || value === undefined) {
    return "{}";
  }
  return JSON.stringify(value, null, 2);
}

export default function ToolTimeline({ records }: ToolTimelineProps) {
  if (records.length === 0) {
    return <div className="empty-block">暂无工具调用记录</div>;
  }

  return (
    <div className="tool-timeline">
      {records.map((record, index) => (
        <article className="tool-item" key={record.id}>
          <div className="tool-marker">
            {record.success ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
          </div>
          <div className="tool-content">
            <div className="tool-heading">
              <span>
                <Wrench size={15} />
                {index + 1}. {record.tool_name}
              </span>
              <em>{record.latency_ms ?? 0} ms</em>
            </div>
            {record.error_message && <div className="error-text">{record.error_message}</div>}
            <div className="json-grid">
              <div>
                <label>入参</label>
                <pre>{formatJson(record.tool_arguments)}</pre>
              </div>
              <div>
                <label>结果</label>
                <pre>{formatJson(record.tool_result)}</pre>
              </div>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
