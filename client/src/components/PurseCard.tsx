"use client";

import { Coins, Clock, Ban, RotateCcw, ShoppingBag } from "lucide-react";
import type { Purse } from "@/types/contract";
import { formatAddress } from "@/lib/stellar";

interface PurseCardProps {
  purse: Purse;
  role: "sponsor" | "beneficiary" | "payee";
  onSpend?: (purse: Purse) => void;
  onRevoke?: (purse: Purse) => void;
  onReclaim?: (purse: Purse) => void;
}

const STROOPS = BigInt(10_000_000);

function stroopsToXlm(stroops: bigint | number | string): string {
  const val = typeof stroops === "string" ? BigInt(stroops) : BigInt(stroops.toString());
  const whole = val / STROOPS;
  const frac = val % STROOPS;
  const fracStr = frac.toString().padStart(7, "0").replace(/0+$/, "");
  return fracStr.length > 0 ? `${whole}.${fracStr}` : whole.toString();
}

function timestampToDate(ts: bigint | number | string): string {
  const seconds = Number(ts);
  if (seconds === 0) return "Never";
  return new Date(seconds * 1000).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function PurseCard({ purse, role, onSpend, onRevoke, onReclaim }: PurseCardProps) {
  const isActive = purse.active;
  const isExpired = Number(purse.expiry) > 0 && Number(purse.expiry) < Math.floor(Date.now() / 1000);
  const balanceXlm = stroopsToXlm(purse.balance);

  return (
    <div className="rounded-xl border border-slate-700/50 bg-slate-800/50 p-5 shadow-lg transition-colors hover:border-slate-600/50">
      <div className="mb-4 flex items-start justify-between">
        <div className="flex items-center gap-2">
          <Coins className="h-5 w-5 text-emerald-400" />
          <span className="font-mono text-xs text-slate-400">
            #{purse.id}
          </span>
        </div>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
            isActive
              ? "bg-emerald-500/10 text-emerald-400"
              : "bg-red-500/10 text-red-400"
          }`}
        >
          {isActive ? "Active" : "Inactive"}
        </span>
      </div>

      <div className="mb-4 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm text-slate-400">Balance</span>
          <span className="text-lg font-semibold text-slate-100">
            {balanceXlm} <span className="text-sm font-normal text-slate-400">XLM</span>
          </span>
        </div>

        {role !== "sponsor" && purse.sponsor && (
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-400">Sponsor</span>
            <span className="font-mono text-xs text-slate-300">
              {formatAddress(purse.sponsor)}
            </span>
          </div>
        )}

        {role !== "beneficiary" && purse.beneficiary && (
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-400">Beneficiary</span>
            <span className="font-mono text-xs text-slate-300">
              {formatAddress(purse.beneficiary)}
            </span>
          </div>
        )}

        <div className="flex items-center justify-between">
          <span className="text-sm text-slate-400">Expiry</span>
          <span className="flex items-center gap-1 text-xs text-slate-300">
            <Clock className="h-3 w-3" />
            {timestampToDate(purse.expiry)}
          </span>
        </div>
      </div>

      <div className="flex gap-2">
        {role === "sponsor" && isActive && (
          <button
            onClick={() => onRevoke?.(purse)}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm font-medium text-red-400 transition-colors hover:bg-red-500/20"
          >
            <Ban className="h-4 w-4" />
            Revoke
          </button>
        )}

        {role === "sponsor" && isActive && isExpired && (
          <button
            onClick={() => onReclaim?.(purse)}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm font-medium text-amber-400 transition-colors hover:bg-amber-500/20"
          >
            <RotateCcw className="h-4 w-4" />
            Reclaim
          </button>
        )}

        {role === "beneficiary" && isActive && !isExpired && (
          <button
            onClick={() => onSpend?.(purse)}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-500"
          >
            <ShoppingBag className="h-4 w-4" />
            Spend
          </button>
        )}
      </div>
    </div>
  );
}
