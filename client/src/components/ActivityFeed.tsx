"use client";

import { useEffect, useState } from "react";
import { server } from "@/lib/stellar";
import { CONTRACT_ID } from "@/lib/config";
import { formatAddress } from "@/hooks/contract";
import { Activity, Inbox } from "lucide-react";

interface ContractEvent {
  type: string;
  actor: string;
  purse_id: number;
  amount?: string;
  timestamp: number;
}

const EVENT_COLORS: Record<string, string> = {
  purse_created: "bg-emerald-500/10 text-emerald-400",
  funds_spent: "bg-blue-500/10 text-blue-400",
  payee_added: "bg-cyan-500/10 text-cyan-400",
  payee_removed: "bg-slate-500/10 text-slate-400",
  purse_reclaimed: "bg-amber-500/10 text-amber-400",
  purse_revoked: "bg-red-500/10 text-red-400",
};

function formatTimestamp(ts: number): string {
  if (ts === 0) return "";
  return new Date(ts * 1000).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ActivityFeed() {
  const [events, setEvents] = useState<ContractEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  async function fetchEvents() {
    if (!CONTRACT_ID) return;
    try {
      const response = await server.getEvents({
        startLedger: 0,
        filters: [{ contractIds: [CONTRACT_ID] }],
        limit: 20,
      });

      const parsed: ContractEvent[] = response.events.map((event: any) => {
        const attrs = event.attributes || [];
        const eventType = event.topic?.[0]?.replace(/.*:/, "") || "unknown";
        return {
          type: eventType,
          actor: attrs[0]?.value || "",
          purse_id: attrs[1]?.value || 0,
          amount: attrs[2]?.value,
          timestamp: event.ledgerClosedTime
            ? Math.floor(new Date(event.ledgerClosedTime).getTime() / 1000)
            : 0,
        };
      });

      setEvents(parsed);
    } catch {
      // Event fetching may fail if contract isn't deployed yet
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    fetchEvents();
    const interval = setInterval(fetchEvents, 10000);
    return () => clearInterval(interval);
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-slate-600 border-t-emerald-400" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-emerald-400" />
          <h3 className="text-lg font-semibold text-slate-100">Recent Activity</h3>
        </div>
        <button
          onClick={() => fetchEvents()}
          className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-400 transition-colors hover:bg-slate-700/50 hover:text-slate-200"
        >
          Refresh
        </button>
      </div>

      {events.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Inbox className="mb-3 h-10 w-10 text-slate-600" />
          <p className="text-sm text-slate-400">No activity yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Events will appear here once transactions occur
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {events.map((event, index) => {
            const eventType = event.type || "unknown";
            const colorClass = EVENT_COLORS[eventType] || "bg-slate-500/10 text-slate-400";

            return (
              <div
                key={index}
                className="flex items-center gap-3 rounded-lg border border-slate-700/30 bg-slate-900/50 px-4 py-3 transition-colors hover:border-slate-600/50"
              >
                <span
                  className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${colorClass}`}
                >
                  {eventType.replace(/_/g, " ")}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-sm text-slate-200">
                    {event.actor && (
                      <span className="font-mono text-xs">{formatAddress(event.actor)}</span>
                    )}
                    {event.amount && (
                      <span className="text-xs text-slate-400">
                        &middot; {(Number(event.amount) / 10_000_000).toFixed(4)} XLM
                      </span>
                    )}
                  </div>
                  {event.purse_id !== undefined && (
                    <p className="truncate font-mono text-xs text-slate-500">
                      Purse #{event.purse_id}
                    </p>
                  )}
                </div>

                {event.timestamp > 0 && (
                  <span className="shrink-0 text-xs text-slate-500">
                    {formatTimestamp(event.timestamp)}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
