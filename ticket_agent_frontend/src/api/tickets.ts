import { request } from "./client";
import {
  MessageCreate,
  SubmitMessageResponse,
  TicketAction,
  TicketDetail,
  TicketListResponse,
  TicketStatus
} from "../types";

export function listTickets(): Promise<TicketListResponse> {
  return request<TicketListResponse>("/tickets?limit=100&offset=0");
}

export function getTicket(ticketId: string): Promise<TicketDetail> {
  return request<TicketDetail>(`/tickets/${ticketId}`);
}

export function submitMessage(payload: MessageCreate): Promise<SubmitMessageResponse> {
  return request<SubmitMessageResponse>("/messages", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

const actionToStatus: Record<TicketAction, TicketStatus> = {
  accept_suggestion: "resolved",
  handoff: "waiting_manual",
  close: "closed"
};

export function updateTicketAction(
  ticketId: string,
  action: TicketAction
): Promise<TicketDetail> {
  return request<TicketDetail>(`/tickets/${ticketId}/status`, {
    method: "PATCH",
    body: JSON.stringify({
      action,
      status: actionToStatus[action]
    })
  });
}
