"use client";

import { useState, useEffect } from "react";
import { useWalletStore } from "@/lib/wallet-store";
import { EXPLORER_URL } from "@/lib/config";
import { formatAddress } from "@/hooks/contract";
import {
  Wallet,
  ExternalLink,
  Clock,
  CheckCircle2,
  XCircle,
  Trash2,
  History,
} from "lucide-react";

interface TxHistoryEntry {
  hash: string;
  method: string;
  status: "success" | "failed";
  timestamp: number;
}

function getStorageKey(address: string): string {
  return `earmark_tx_history_${address}`;
}

function loadHistory(address: string): TxHistoryEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(getStorageKey(address));
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function clearHistory(address: string): void {
  localStorage.removeItem(getStorageKey(address));
}

function formatTimestamp(ts: number): string {
  const date = new Date(ts);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffHr = Math.floor(diffMs / 3600000);
  const diffDay = Math.floor(diffMs / 86400000);

  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHr < 24) return `${diffHr}h ago`;
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString();
}

export default function HistoryPage() {
  const { address, isConnected, connect } = useWalletStore();
  const [history, setHistory] = useState<TxHistoryEntry[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isConnected && address) {
      setHistory(loadHistory(address));
    }
  }, [isConnected, address]);

  useEffect(() => {
    if (!isConnected || !address) return;

    const interval = setInterval(() => {
      setHistory(loadHistory(address));
    }, 2000);

    return () => clearInterval(interval);
  }, [isConnected, address]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100 sm:text-3xl">Transaction History</h1>
          <p className="mt-2 text-slate-400">
            Your recent Earmark transactions, linked to the Stellar explorer.
          </p>
        </div>
        {isConnected && history.length > 0 && (
          <button
            onClick={() => {
              if (address) {
                clearHistory(address);
                setHistory([]);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-400 transition-colors hover:border-red-500/50 hover:text-red-400"
          >
            <Trash2 className="h-3 w-3" />
            Clear
          </button>
        )}
      </div>

      {!isConnected ? (
        <div className="mt-12 flex flex-col items-center rounded-xl border border-slate-800 bg-slate-900 px-8 py-16 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-800">
            <Wallet className="h-8 w-8 text-slate-500" />
          </div>
          <h2 className="mt-6 text-xl font-semibold text-slate-100">Wallet Not Connected</h2>
          <p className="mt-2 max-w-sm text-sm text-slate-400">
            Connect your wallet to view your transaction history.
          </p>
          <button
            onClick={connect}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-500"
          >
            <Wallet className="h-4 w-4" />
            Connect Wallet
          </button>
        </div>
      ) : !mounted ? (
        <div className="mt-8 rounded-xl border border-slate-800 bg-slate-900 px-8 py-12 text-center">
          <Clock className="mx-auto h-8 w-8 text-slate-600" />
          <p className="mt-4 text-sm text-slate-400">Loading history...</p>
        </div>
      ) : history.length === 0 ? (
        <div className="mt-8 rounded-xl border border-slate-800 bg-slate-900/50 px-8 py-16 text-center">
          <History className="mx-auto h-12 w-12 text-slate-700" />
          <h2 className="mt-6 text-lg font-semibold text-slate-100">No Transactions Yet</h2>
          <p className="mt-2 max-w-sm text-sm text-slate-400">
            Your transaction history will appear here once you create purses, spend funds, or manage payees.
          </p>
        </div>
      ) : (
        <div className="mt-8 space-y-2">
          {history.map((entry, i) => (
            <div
              key={`${entry.hash}-${i}`}
              className="flex items-center gap-4 rounded-xl border border-slate-800 bg-slate-900 p-4 transition-colors hover:border-slate-700"
            >
              <div className="shrink-0">
                {entry.status === "success" ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                ) : (
                  <XCircle className="h-5 w-5 text-red-400" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-slate-200">{entry.method}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      entry.status === "success"
                        ? "bg-emerald-400/10 text-emerald-400"
                        : "bg-red-400/10 text-red-400"
                    }`}
                  >
                    {entry.status}
                  </span>
                </div>
                <div className="mt-1 flex items-center gap-3 text-xs text-slate-500">
                  <span className="font-mono">{formatTimestamp(entry.timestamp)}</span>
                  {entry.hash && (
                    <a
                      href={`${EXPLORER_URL}/${entry.hash}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-slate-400 hover:text-emerald-400"
                    >
                      {formatAddress(entry.hash)}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
