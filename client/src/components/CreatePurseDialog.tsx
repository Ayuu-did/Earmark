"use client";

import { useState, useEffect } from "react";
import { X, Plus, Trash2, Loader2 } from "lucide-react";
import { useCreatePurse } from "@/hooks/contract";

interface CreatePurseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function CreatePurseDialog({ open, onOpenChange }: CreatePurseDialogProps) {
  const [beneficiary, setBeneficiary] = useState("");
  const [amount, setAmount] = useState("");
  const [payees, setPayees] = useState<string[]>([""]);
  const [expiry, setExpiry] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const { mutate: createPurse, isPending, isSuccess } = useCreatePurse();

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
    setBeneficiary("");
    setAmount("");
    setPayees([""]);
    setExpiry("");
    setErrors({});
  }

  function validate(): boolean {
    const newErrors: Record<string, string> = {};

    if (!beneficiary.trim()) {
      newErrors.beneficiary = "Beneficiary address is required";
    }

    const amountNum = parseFloat(amount);
    if (!amount || isNaN(amountNum) || amountNum <= 0) {
      newErrors.amount = "Amount must be greater than 0";
    }

    const validPayees = payees.filter((p) => p.trim() !== "");
    if (validPayees.length === 0) {
      newErrors.payees = "At least 1 payee is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  function handleSubmit() {
    if (!validate()) return;

    const amountXlm = parseFloat(amount);
    const expiryUnix = expiry ? Math.floor(new Date(expiry).getTime() / 1000) : 0;

    createPurse({
      beneficiary: beneficiary.trim(),
      amount: amountXlm,
      payees: payees.filter((p) => p.trim() !== ""),
      expiry: expiryUnix,
    });
  }

  function addPayee() {
    setPayees((prev) => [...prev, ""]);
  }

  function removePayee(index: number) {
    setPayees((prev) => prev.filter((_, i) => i !== index));
  }

  function updatePayee(index: number, value: string) {
    setPayees((prev) => prev.map((p, i) => (i === index ? value : p)));
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => onOpenChange(false)} />

      <div className="relative mx-4 w-full max-w-lg rounded-xl border border-slate-700/50 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-700/50 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-100">Create New Purse</h2>
          <button
            onClick={() => onOpenChange(false)}
            className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 px-6 py-5">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-300">
              Beneficiary Address
            </label>
            <input
              type="text"
              value={beneficiary}
              onChange={(e) => setBeneficiary(e.target.value)}
              placeholder="G..."
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 font-mono text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
            {errors.beneficiary && (
              <p className="mt-1 text-xs text-red-400">{errors.beneficiary}</p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-300">Amount (XLM)</label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              min="0"
              step="0.01"
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
            {errors.amount && <p className="mt-1 text-xs text-red-400">{errors.amount}</p>}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-300">
              Allowed Payees
            </label>
            <div className="space-y-2">
              {payees.map((payee, index) => (
                <div key={index} className="flex gap-2">
                  <input
                    type="text"
                    value={payee}
                    onChange={(e) => updatePayee(index, e.target.value)}
                    placeholder="G..."
                    className="flex-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 font-mono text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                  {payees.length > 1 && (
                    <button
                      onClick={() => removePayee(index)}
                      className="rounded-lg border border-slate-700 p-2.5 text-slate-400 transition-colors hover:border-red-500/50 hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            {errors.payees && <p className="mt-1 text-xs text-red-400">{errors.payees}</p>}
            <button
              onClick={addPayee}
              className="mt-2 flex items-center gap-1.5 text-sm text-emerald-400 transition-colors hover:text-emerald-300"
            >
              <Plus className="h-4 w-4" />
              Add Payee
            </button>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-300">Expiry Date</label>
            <input
              type="datetime-local"
              value={expiry}
              onChange={(e) => setExpiry(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 [color-scheme:dark]"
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
            disabled={isPending}
            className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-emerald-500 disabled:opacity-50"
          >
            {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Create Purse
          </button>
        </div>
      </div>
    </div>
  );
}
