"use client";

import { useState, useEffect, useMemo } from "react";
import { X, Loader2, AlertTriangle } from "lucide-react";
import { useSpend, usePurse } from "@/hooks/contract";
import { stroopsToXlm } from "@/lib/stellar";

interface SpendDialogProps {
  purseId: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function SpendDialog({ purseId, open, onOpenChange }: SpendDialogProps) {
  const [selectedPayee, setSelectedPayee] = useState("");
  const [amount, setAmount] = useState("");

  const { data: purse } = usePurse(purseId);
  const { mutate: spend, isPending, isSuccess } = useSpend();

  const maxBalance = useMemo(() => {
    if (!purse) return 0;
    return stroopsToXlm(BigInt(purse.balance));
  }, [purse]);

  useEffect(() => {
    if (isSuccess) {
      resetForm();
      onOpenChange(false);
    }
  }, [isSuccess, onOpenChange]);

  useEffect(() => {
    if (!open) {
      resetForm();
    }
  }, [open]);

  function resetForm() {
    setSelectedPayee("");
    setAmount("");
  }

  function handleSubmit() {
    if (!purse || !selectedPayee || !amount) return;

    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) return;

    spend({
      purse_id: purse.id,
      payee: selectedPayee,
      amount: amountNum,
    });
  }

  if (!open) return null;

  const payees = purse?.allowed_payees ?? [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => onOpenChange(false)} />

      <div className="relative mx-4 w-full max-w-md rounded-xl border border-slate-700/50 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-700/50 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-100">Spend from Purse</h2>
          <button
            onClick={() => onOpenChange(false)}
            className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 px-6 py-5">
          <div className="rounded-lg bg-slate-800/50 px-4 py-3">
            <span className="text-sm text-slate-400">Current Balance</span>
            <p className="text-2xl font-bold text-slate-100">
              {maxBalance.toFixed(7)}{" "}
              <span className="text-sm font-normal text-slate-400">XLM</span>
            </p>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-300">Payee</label>
            <select
              value={selectedPayee}
              onChange={(e) => setSelectedPayee(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            >
              <option value="" className="text-slate-500">
                Select a payee...
              </option>
              {payees.map((payee) => (
                <option key={payee} value={payee} className="font-mono text-sm">
                  {payee.slice(0, 8)}...{payee.slice(-6)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-300">Amount (XLM)</label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              min="0"
              max={maxBalance}
              step="0.0000001"
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-700/50 px-6 py-4">
          <button
            onClick={() => onOpenChange(false)}
            disabled={isPending}
            className="rounded-lg border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={isPending || !selectedPayee || !amount}
            className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Spend
          </button>
        </div>
      </div>
    </div>
  );
}
