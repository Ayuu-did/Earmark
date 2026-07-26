"use client";

import { Loader2, CheckCircle2, XCircle, ExternalLink } from "lucide-react";
import type { TxStatus } from "@/types/contract";

interface TxStatusProps {
  status: TxStatus | null;
}

const PHASE_CONFIG: Record<string, {
  label: string;
  icon: typeof Loader2;
  color: string;
  bg: string;
  iconClass: string;
}> = {
  pending: {
    label: "Pending",
    icon: Loader2,
    color: "text-slate-400",
    bg: "bg-slate-500/10 border-slate-500/30",
    iconClass: "animate-spin",
  },
  simulating: {
    label: "Simulating",
    icon: Loader2,
    color: "text-blue-400",
    bg: "bg-blue-500/10 border-blue-500/30",
    iconClass: "animate-spin",
  },
  signing: {
    label: "Signing",
    icon: Loader2,
    color: "text-yellow-400",
    bg: "bg-yellow-500/10 border-yellow-500/30",
    iconClass: "animate-spin",
  },
  submitting: {
    label: "Submitting",
    icon: Loader2,
    color: "text-orange-400",
    bg: "bg-orange-500/10 border-orange-500/30",
    iconClass: "animate-spin",
  },
  success: {
    label: "Success",
    icon: CheckCircle2,
    color: "text-emerald-400",
    bg: "bg-emerald-500/10 border-emerald-500/30",
    iconClass: "",
  },
  failed: {
    label: "Failed",
    icon: XCircle,
    color: "text-red-400",
    bg: "bg-red-500/10 border-red-500/30",
    iconClass: "",
  },
};

export default function TxStatusDisplay({ status }: TxStatusProps) {
  if (!status) return null;

  const config = PHASE_CONFIG[status.status];
  if (!config) return null;

  const Icon = config.icon;

  return (
    <div className={`rounded-lg border px-4 py-3 ${config.bg}`}>
      <div className="flex items-center gap-3">
        <Icon className={`h-5 w-5 shrink-0 ${config.color} ${config.iconClass}`} />
        <span className={`text-sm font-medium ${config.color}`}>{config.label}</span>
      </div>

      {status.hash && (
        <div className="mt-2 flex items-center gap-1.5">
          <span className="font-mono text-xs text-slate-400">
            {status.hash.slice(0, 8)}...{status.hash.slice(-8)}
          </span>
          <a
            href={`https://stellar.expert/explorer/public/tx/${status.hash}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-slate-500 transition-colors hover:text-emerald-400"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      )}

      {status.error && (
        <p className="mt-2 text-xs text-red-400/80">{status.error}</p>
      )}
    </div>
  );
}
