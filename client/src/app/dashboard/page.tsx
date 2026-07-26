"use client";

import { useWalletStore } from "@/lib/wallet-store";
import { usePursesBySponsor, usePursesByBeneficiary, usePursesByPayee, formatAddress } from "@/hooks/contract";
import { stroopsToXlm } from "@/lib/stellar";
import Link from "next/link";
import {
  Wallet,
  Users,
  Store,
  CircleDollarSign,
  ArrowRight,
  WalletIcon,
} from "lucide-react";

export default function DashboardPage() {
  const { address, isConnected, connect } = useWalletStore();

  const sponsor = usePursesBySponsor(isConnected ? address : null);
  const beneficiary = usePursesByBeneficiary(isConnected ? address : null);
  const payee = usePursesByPayee(isConnected ? address : null);

  const sponsorPurses = sponsor.data ?? [];
  const beneficiaryPurses = beneficiary.data ?? [];
  const payeePurses = payee.data ?? [];

  const totalSponsored = sponsorPurses.reduce(
    (sum, p) => sum + stroopsToXlm(BigInt(p.balance)),
    0,
  );
  const totalBeneficiary = beneficiaryPurses.reduce(
    (sum, p) => sum + stroopsToXlm(BigInt(p.balance)),
    0,
  );

  const isSponsor = sponsorPurses.length > 0;
  const isBeneficiary = beneficiaryPurses.length > 0;
  const isPayee = payeePurses.length > 0;

  const roles: { label: string; icon: typeof Users; color: string }[] = [];
  if (isSponsor) roles.push({ label: "Sponsor", icon: Users, color: "text-emerald-400 bg-emerald-400/10" });
  if (isBeneficiary) roles.push({ label: "Beneficiary", icon: CircleDollarSign, color: "text-blue-400 bg-blue-400/10" });
  if (isPayee) roles.push({ label: "Payee", icon: Store, color: "text-amber-400 bg-amber-400/10" });

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold text-slate-100 sm:text-3xl">Dashboard</h1>
      <p className="mt-2 text-slate-400">
        Overview of your wallets, roles, and activity.
      </p>

      <div className="mt-8">
        {!isConnected ? (
          <div className="flex flex-col items-center rounded-xl border border-slate-800 bg-slate-900 px-8 py-16 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-800">
              <WalletIcon className="h-8 w-8 text-slate-500" />
            </div>
            <h2 className="mt-6 text-xl font-semibold text-slate-100">No Wallet Connected</h2>
            <p className="mt-2 max-w-sm text-sm text-slate-400">
              Connect your Stellar wallet to view your roles, purses, and balances.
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
          <div className="space-y-8">
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-400">Connected Wallet</p>
                  <p className="mt-1 font-mono text-sm text-slate-200">{address}</p>
                </div>
                <div className="flex h-3 w-3">
                  <span className="absolute inline-flex h-3 w-3 animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-500" />
                </div>
              </div>

              {roles.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {roles.map((role) => (
                    <span
                      key={role.label}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${role.color}`}
                    >
                      <role.icon className="h-3 w-3" />
                      {role.label}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                <div className="flex items-center gap-2 text-sm text-slate-400">
                  <Users className="h-4 w-4 text-emerald-400" />
                  Sponsor
                </div>
                <p className="mt-2 text-2xl font-bold text-slate-100">{sponsorPurses.length}</p>
                <p className="text-xs text-slate-500">
                  {totalSponsored.toFixed(2)} XLM deposited
                </p>
                {isSponsor && (
                  <Link
                    href="/sponsor"
                    className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:text-emerald-300"
                  >
                    View Purses <ArrowRight className="h-3 w-3" />
                  </Link>
                )}
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                <div className="flex items-center gap-2 text-sm text-slate-400">
                  <CircleDollarSign className="h-4 w-4 text-blue-400" />
                  Beneficiary
                </div>
                <p className="mt-2 text-2xl font-bold text-slate-100">{beneficiaryPurses.length}</p>
                <p className="text-xs text-slate-500">
                  {totalBeneficiary.toFixed(2)} XLM available
                </p>
                {isBeneficiary && (
                  <Link
                    href="/beneficiary"
                    className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-blue-400 hover:text-blue-300"
                  >
                    View Wallet <ArrowRight className="h-3 w-3" />
                  </Link>
                )}
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                <div className="flex items-center gap-2 text-sm text-slate-400">
                  <Store className="h-4 w-4 text-amber-400" />
                  Payee
                </div>
                <p className="mt-2 text-2xl font-bold text-slate-100">{payeePurses.length}</p>
                <p className="text-xs text-slate-500">
                  {payeePurses.length} purse{payeePurses.length !== 1 ? "s" : ""} whitelisted
                </p>
                {isPayee && (
                  <Link
                    href="/merchant"
                    className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-amber-400 hover:text-amber-300"
                  >
                    View Payments <ArrowRight className="h-3 w-3" />
                  </Link>
                )}
              </div>
            </div>

            {!isSponsor && !isBeneficiary && !isPayee && (
              <div className="rounded-xl border border-slate-800 bg-slate-900/50 px-8 py-12 text-center">
                <p className="text-sm text-slate-400">
                  You don&apos;t have any roles yet. Create a purse as a sponsor or ask to be added as a beneficiary or payee.
                </p>
                <Link
                  href="/sponsor"
                  className="mt-4 inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-500"
                >
                  Create a Purse
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
