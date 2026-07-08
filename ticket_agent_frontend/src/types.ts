export type TicketStatus =
  | "submitted"
  | "ai_processing"
  | "waiting_manual"
  | "resolved"
  | "closed"
  | "failed";

export type StatusFilter = "all" | "pending" | "ai_suggested" | "human" | "closed";

export interface TicketListItem {
  id: string;
  title: string;
  category: string | null;
  status: TicketStatus | string;
  priority: string;
  confidence: number | null;
  manual_required: boolean;
  ai_summary: string | null;
  created_at: string;
  updated_at: string;
}

export interface ToolCallRecord {
  id: string;
  tool_name: string;
  tool_arguments: Record<string, unknown>;
  tool_result: Record<string, unknown> | null;
  success: boolean;
  error_message: string | null;
  latency_ms: number | null;
  created_at: string;
}

export interface AgentRunRecord {
  id: string;
  model: string;
  llm_decision: Record<string, unknown> | null;
  final_decision: Record<string, unknown> | null;
  confidence: number | null;
  status: string;
  error_message: string | null;
  created_at: string;
  finished_at: string | null;
}

export interface TicketDetail extends TicketListItem {
  content: string;
  extracted_fields: Record<string, unknown> | null;
  ai_suggestion: string | null;
  final_answer: string | null;
  message_id: string;
  tool_calls: ToolCallRecord[];
  agent_runs: AgentRunRecord[];
}

export interface TicketListResponse {
  items: TicketListItem[];
  total: number;
  limit: number;
  offset: number;
}

export interface MessageCreate {
  user_id?: string;
  user_name?: string;
  phone?: string;
  channel?: string;
  content: string;
}

export interface SubmitMessageResponse {
  message_id: string;
  ticket_id: string;
  status: string;
  category: string | null;
  confidence: number | null;
}

export type TicketAction = "accept_suggestion" | "handoff" | "close";
