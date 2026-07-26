"use client";

import { useState } from "react";
import { useWalletStore } from "@/lib/wallet-store";
import {
  usePursesBySponsor,
  useReclaim,
  useRevoke,
  formatAddress,
} from "@/hooks/contract";
import { stroopsToXlm } from "@/lib/stellar";
import CreatePurseDialog from "@/components/CreatePurseDialog";
import {
  Plus,
  Users,
  Wallet,
  CircleDollarSign,
  RotateCcw,
  Ban,
  TrendingUp,
  Loader2,
} from "lucide-react";

export default function SponsorPage() {
  const { address, isConnected, connect } = useWalletStore();
  const [createOpen, setCreateOpen] = useState(false);

  const { data: purses, isLoading } = usePursesBySponsor(
    isConnected ? address : null,
  );
  const reclaim = useReclaim();
  const revoke = useRevoke();

  const allPurses = purses ?? [];
  const totalDeposited = allPurses.reduce(
    (sum, p) => sum + stroopsToXlm(BigInt(p.balance)),
    0,
  );
  const activePurses = allPurses.filter((p) => p.active);
  const activeBalance = activePurses.reduce(
    (sum, p) => sum + stroopsToXlm(BigInt(p.balance)),
    0,
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100 sm:text-3xl">Sponsor Console</h1>
          <p className="mt-2 text-slate-400">
            Create and manage earmarked purses for beneficiaries.
          </p>
        </div>
        <button
          onClick={() => setCreateOpen(true)}
          disabled={!isConnected}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Create New Purse
        </button>
      </div>

      {!isConnected ? (
        <div className="mt-12 flex flex-col items-center rounded-xl border border-slate-800 bg-slate-900 px-8 py-16 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-800">
            <Wallet className="h-8 w-8 text-slate-500" />
          </div>
          <h2 className="mt-6 text-xl font-semibold text-slate-100">Wallet Not Connected</h2>
          <p className="mt-2 max-w-sm text-sm text-slate-400">
            Connect your wallet to create and manage sponsored purses.
          </p>
          <button
            onClick={connect}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-500"
          >
            <Wallet className="h-4 w-4" />
            Connect Wallet
          </button>
        </div>
      ) : (
        <>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
              <div className="flex items-center gap-2 text-sm text-slate-400">
                <Users className="h-4 w-4 text-emerald-400" />
                Total Purses
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-100">{allPurses.length}</p>
              <p className="text-xs text-slate-500">{activePurses.length} active</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
              <div className="flex items-center gap-2 text-sm text-slate-400">
                <CircleDollarSign className="h-4 w-4 text-blue-400" />
                Total Remaining
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-100">
                {activeBalance.toFixed(2)} <span className="text-sm font-normal text-slate-500">XLM</span>
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
              <div className="flex items-center gap-2 text-sm text-slate-400">
                <TrendingUp className="h-4 w-4 text-amber-400" />
                Utilization
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-100">
                {totalDeposited > 0
                  ? ((1 - activeBalance / totalDeposited) * 100).toFixed(0)
                  : "0"}
                <span className="text-sm font-normal text-slate-500">%</span>
              </p>
              <p className="text-xs text-slate-500">
                {totalDeposited.toFixed(2)} XLM deposited total
              </p>
            </div>
          </div>

          <div className="mt-8">
            <h2 className="text-lg font-semibold text-slate-100">Your Purses</h2>
            {isLoading ? (
              <div className="mt-6 flex items-center justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-slate-500" />
              </div>
            ) : allPurses.length === 0 ? (
              <div className="mt-6 rounded-xl border border-slate-800 bg-slate-900/50 px-8 py-12 text-center">
                <p className="text-sm text-slate-400">
                  You haven&apos;t created any purses yet. Click &ldquo;Create New Purse&rdquo; to get started.
                </p>
              </div>
            ) : (
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {allPurses.map((purse) => {
                  const balance = stroopsToXlm(BigInt(purse.balance));
                  return (
                    <div
                      key={purse.id}
                      className="rounded-xl border border-slate-800 bg-slate-900 p-5"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="rounded-md bg-slate-800 px-2 py-0.5 text-xs font-mono text-slate-400">
                            #{purse.id}
                          </span>
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                              purse.active
                                ? "bg-emerald-400/10 text-emerald-400"
                                : "bg-slate-800 text-slate-500"
                            }`}
                          >
                            {purse.active ? "Active" : "Closed"}
                          </span>
                        </div>
                        <p className="text-lg font-bold text-slate-100">
                          {balance.toFixed(2)} <span className="text-xs font-normal text-slate-500">XLM</span>
                        </p>
                      </div>

                      <div className="mt-3 space-y-1 text-xs text-slate-400">
                        <p>
                          Beneficiary:{" "}
                          <span className="font-mono text-slate-300">
                            {formatAddress(purse.beneficiary)}
                          </span>
                        </p>
                        <p>
                          Payees:{" "}
                          <span className="text-slate-300">{purse.allowed_payees.length}</span>
                        </p>
                      </div>

                      {purse.active && (
                        <div className="mt-4 flex gap-2">
                          <button
                            onClick={() => reclaim.mutate({ purse_id: purse.id })}
                            disabled={reclaim.isPending}
                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-emerald-500/50 hover:text-emerald-400 disabled:opacity-50"
                          >
                            <RotateCcw className="h-3 w-3" />
                            Reclaim
                          </button>
                          <button
                            onClick={() => revoke.mutate({ purse_id: purse.id })}
                            disabled={revoke.isPending}
                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-red-500/50 hover:text-red-400 disabled:opacity-50"
                          >
                            <Ban className="h-3 w-3" />
                            Revoke
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      <CreatePurseDialog open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  );
}
