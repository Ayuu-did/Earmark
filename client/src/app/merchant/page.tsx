"use client";

import { useWalletStore } from "@/lib/wallet-store";
import { usePursesByPayee, formatAddress } from "@/hooks/contract";
import { stroopsToXlm } from "@/lib/stellar";
import {
  Wallet,
  Store,
  CircleDollarSign,
  ArrowDownLeft,
  Loader2,
} from "lucide-react";

export default function MerchantPage() {
  const { address, isConnected, connect } = useWalletStore();

  const { data: purses, isLoading } = usePursesByPayee(
    isConnected ? address : null,
  );

  const allPurses = purses ?? [];
  const activePurses = allPurses.filter((p) => p.active);
  const totalPotential = activePurses.reduce(
    (sum, p) => sum + stroopsToXlm(BigInt(p.balance)),
    0,
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-100 sm:text-3xl">Merchant View</h1>
        <p className="mt-2 text-slate-400">
          View purses where you are an allowed payee and can receive payments.
        </p>
      </div>

      {!isConnected ? (
        <div className="mt-12 flex flex-col items-center rounded-xl border border-slate-800 bg-slate-900 px-8 py-16 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-800">
            <Wallet className="h-8 w-8 text-slate-500" />
          </div>
          <h2 className="mt-6 text-xl font-semibold text-slate-100">Wallet Not Connected</h2>
          <p className="mt-2 max-w-sm text-sm text-slate-400">
            Connect your wallet to view incoming payment opportunities.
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
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
              <div className="flex items-center gap-2 text-sm text-slate-400">
                <Store className="h-4 w-4 text-amber-400" />
                Whitelisted In
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-100">{allPurses.length}</p>
              <p className="text-xs text-slate-500">
                {activePurses.length} active purse{activePurses.length !== 1 ? "s" : ""}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
              <div className="flex items-center gap-2 text-sm text-slate-400">
                <CircleDollarSign className="h-4 w-4 text-emerald-400" />
                Potential Revenue
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-100">
                {totalPotential.toFixed(2)} <span className="text-sm font-normal text-slate-500">XLM</span>
              </p>
              <p className="text-xs text-slate-500">Available across all active purses</p>
            </div>
          </div>

          <div className="mt-8">
            <h2 className="text-lg font-semibold text-slate-100">Incoming Purses</h2>
            {isLoading ? (
              <div className="mt-6 flex items-center justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-slate-500" />
              </div>
            ) : allPurses.length === 0 ? (
              <div className="mt-6 rounded-xl border border-slate-800 bg-slate-900/50 px-8 py-12 text-center">
                <p className="text-sm text-slate-400">
                  You haven&apos;t been added as a payee to any purses yet.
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
                        <div className="flex items-center gap-1.5 text-lg font-bold text-slate-100">
                          <ArrowDownLeft className="h-4 w-4 text-emerald-400" />
                          {balance.toFixed(2)} <span className="text-xs font-normal text-slate-500">XLM</span>
                        </div>
                      </div>

                      <div className="mt-3 space-y-1 text-xs text-slate-400">
                        <p>
                          Sponsor:{" "}
                          <span className="font-mono text-slate-300">
                            {formatAddress(purse.sponsor)}
                          </span>
                        </p>
                        <p>
                          Beneficiary:{" "}
                          <span className="font-mono text-slate-300">
                            {formatAddress(purse.beneficiary)}
                          </span>
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
