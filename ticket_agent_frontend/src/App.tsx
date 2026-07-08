import { useEffect, useMemo, useState } from "react";
import { Headphones } from "lucide-react";
import { getTicket, listTickets } from "./api/tickets";
import StatusTabs from "./components/StatusTabs";
import SubmitTestPanel from "./components/SubmitTestPanel";
import TicketDetail from "./components/TicketDetail";
import TicketList from "./components/TicketList";
import { StatusFilter, SubmitMessageResponse, TicketAction, TicketDetail as TicketDetailType, TicketListItem } from "./types";

function filterTickets(tickets: TicketListItem[], filter: StatusFilter): TicketListItem[] {
  if (filter === "all") {
    return tickets;
  }
  if (filter === "pending") {
    return tickets.filter((ticket) => ["submitted", "ai_processing"].includes(ticket.status));
  }
  if (filter === "ai_suggested") {
    return tickets.filter((ticket) => ticket.status === "resolved" && ticket.ai_summary);
  }
  if (filter === "human") {
    return tickets.filter((ticket) => ticket.manual_required || ticket.status === "waiting_manual");
  }
  return tickets.filter((ticket) => ticket.status === "closed");
}

export default function App() {
  const [tickets, setTickets] = useState<TicketListItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedTicket, setSelectedTicket] = useState<TicketDetailType | null>(null);
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [listLoading, setListLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<TicketAction | null>(null);

  const visibleTickets = useMemo(() => filterTickets(tickets, filter), [tickets, filter]);

  async function loadTickets(selectFirst = false) {
    setListLoading(true);
    setListError(null);
    try {
      const response = await listTickets();
      setTickets(response.items);
      if (selectFirst && response.items.length > 0) {
        setSelectedId(response.items[0].id);
      }
    } catch (err) {
      setListError(err instanceof Error ? err.message : "工单加载失败");
    } finally {
      setListLoading(false);
    }
  }

  async function loadTicketDetail(ticketId: string) {
    setDetailLoading(true);
    setActionError(null);
    try {
      const ticket = await getTicket(ticketId);
      setSelectedTicket(ticket);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "详情加载失败");
    } finally {
      setDetailLoading(false);
    }
  }

  function handleTicketUpdated(ticket: TicketDetailType) {
    setSelectedTicket(ticket);
    setTickets((current) =>
      current.map((item) =>
        item.id === ticket.id
          ? {
              id: ticket.id,
              title: ticket.title,
              category: ticket.category,
              status: ticket.status,
              priority: ticket.priority,
              confidence: ticket.confidence,
              manual_required: ticket.manual_required,
              ai_summary: ticket.ai_summary,
              created_at: ticket.created_at,
              updated_at: ticket.updated_at
            }
          : item
      )
    );
    setActionLoading(null);
    setActionError(null);
  }

  function handleActionError(message: string) {
    setActionLoading(null);
    setActionError(message);
  }

  async function handleCreated(response: SubmitMessageResponse) {
    await loadTickets(false);
    setSelectedId(response.ticket_id);
  }

  useEffect(() => {
    void loadTickets(true);
  }, []);

  useEffect(() => {
    if (selectedId) {
      void loadTicketDetail(selectedId);
    }
  }, [selectedId]);

  useEffect(() => {
    if (!selectedId && visibleTickets.length > 0) {
      setSelectedId(visibleTickets[0].id);
    }
  }, [selectedId, visibleTickets]);

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">
            <Headphones size={20} />
          </div>
          <div>
            <h1>AI 工单处理后台</h1>
            <p>客服运营工作台</p>
          </div>
        </div>
        <StatusTabs value={filter} tickets={tickets} onChange={setFilter} />
      </header>

      <div className="workspace">
        <aside className="left-rail">
          <TicketList
            tickets={visibleTickets}
            selectedId={selectedId}
            loading={listLoading}
            error={listError}
            onSelect={setSelectedId}
            onRefresh={() => void loadTickets(false)}
          />
          <SubmitTestPanel onCreated={(response) => void handleCreated(response)} />
        </aside>

        <TicketDetail
          ticket={selectedTicket}
          loading={detailLoading}
          actionLoading={actionLoading}
          actionError={actionError}
          onActionStart={setActionLoading}
          onActionDone={handleTicketUpdated}
          onActionError={handleActionError}
        />
      </div>
    </main>
  );
}
