"use client";

import { useState } from "react";
import { useWalletStore } from "@/lib/wallet-store";
import { usePursesByBeneficiary, formatAddress } from "@/hooks/contract";
import { stroopsToXlm } from "@/lib/stellar";
import SpendDialog from "@/components/SpendDialog";
import {
  Wallet,
  CircleDollarSign,
  Store,
  ShoppingCart,
  Loader2,
} from "lucide-react";

export default function BeneficiaryPage() {
  const { address, isConnected, connect } = useWalletStore();
  const [spendPurseId, setSpendPurseId] = useState<number | null>(null);

  const { data: purses, isLoading } = usePursesByBeneficiary(
    isConnected ? address : null,
  );

  const allPurses = purses ?? [];
  const activePurses = allPurses.filter((p) => p.active);
  const totalAvailable = activePurses.reduce(
    (sum, p) => sum + stroopsToXlm(BigInt(p.balance)),
    0,
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-100 sm:text-3xl">Beneficiary Wallet</h1>
        <p className="mt-2 text-slate-400">
          View your earmarked purses and spend at allowed merchants.
        </p>
      </div>

      {!isConnected ? (
        <div className="mt-12 flex flex-col items-center rounded-xl border border-slate-800 bg-slate-900 px-8 py-16 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-800">
            <Wallet className="h-8 w-8 text-slate-500" />
          </div>
          <h2 className="mt-6 text-xl font-semibold text-slate-100">Wallet Not Connected</h2>
          <p className="mt-2 max-w-sm text-sm text-slate-400">
            Connect your wallet to view your beneficiary purses and make purchases.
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
                <CircleDollarSign className="h-4 w-4 text-blue-400" />
                Total Available
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-100">
                {totalAvailable.toFixed(2)} <span className="text-sm font-normal text-slate-500">XLM</span>
              </p>
              <p className="text-xs text-slate-500">
                Across {activePurses.length} active purse{activePurses.length !== 1 ? "s" : ""}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
              <div className="flex items-center gap-2 text-sm text-slate-400">
                <Store className="h-4 w-4 text-amber-400" />
                Allowed Merchants
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-100">
                {new Set(activePurses.flatMap((p) => p.allowed_payees)).size}
              </p>
              <p className="text-xs text-slate-500">Unique payees across all purses</p>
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
                  No purses have been created for you yet. Ask a sponsor to create one.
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

                      <div className="mt-3">
                        <p className="text-xs text-slate-500">
                          From sponsor:{" "}
                          <span className="font-mono text-slate-400">
                            {formatAddress(purse.sponsor)}
                          </span>
                        </p>
                      </div>

                      {purse.allowed_payees.length > 0 && (
                        <div className="mt-3">
                          <p className="text-xs font-medium text-slate-400">Allowed Payees:</p>
                          <div className="mt-1 flex flex-wrap gap-1">
                            {purse.allowed_payees.map((payee) => (
                              <span
                                key={payee}
                                className="rounded-md bg-slate-800 px-2 py-0.5 text-xs font-mono text-slate-400"
                              >
                                {formatAddress(payee)}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {purse.active && balance > 0 && (
                        <button
                          onClick={() => setSpendPurseId(purse.id)}
                          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500"
                        >
                          <ShoppingCart className="h-4 w-4" />
                          Spend
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      {spendPurseId !== null && (
        <SpendDialog
          purseId={spendPurseId}
          open={spendPurseId !== null}
          onOpenChange={(open) => {
            if (!open) setSpendPurseId(null);
          }}
        />
      )}
    </div>
  );
}
