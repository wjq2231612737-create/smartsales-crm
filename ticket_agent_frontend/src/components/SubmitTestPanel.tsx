import { FormEvent, useState } from "react";
import { SendHorizonal } from "lucide-react";
import { submitMessage } from "../api/tickets";
import { SubmitMessageResponse } from "../types";

interface SubmitTestPanelProps {
  onCreated: (response: SubmitMessageResponse) => void;
}

export default function SubmitTestPanel({ onCreated }: SubmitTestPanelProps) {
  const [userId, setUserId] = useState("demo_user_001");
  const [phone, setPhone] = useState("13800138000");
  const [content, setContent] = useState("订单 A123456 的蓝牙耳机有质量问题，我想退款");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const response = await submitMessage({
        user_id: userId || undefined,
        phone: phone || undefined,
        channel: "ops_test",
        content
      });
      onCreated(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : "提交失败");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="submit-panel">
      <div className="panel-title-row compact">
        <div>
          <h2>测试提交</h2>
          <p>模拟用户问题</p>
        </div>
      </div>
      <form onSubmit={handleSubmit}>
        <label>
          用户 ID
          <input value={userId} onChange={(event) => setUserId(event.target.value)} />
        </label>
        <label>
          手机号
          <input value={phone} onChange={(event) => setPhone(event.target.value)} />
        </label>
        <label>
          原始问题
          <textarea
            value={content}
            rows={4}
            onChange={(event) => setContent(event.target.value)}
          />
        </label>
        {error && <div className="form-error">{error}</div>}
        <button className="primary-button" type="submit" disabled={submitting || !content.trim()}>
          <SendHorizonal size={16} />
          {submitting ? "提交中" : "提交并处理"}
        </button>
      </form>
    </section>
  );
}
