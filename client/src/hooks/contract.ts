"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Client, networks, type Purse } from "contract";
import { Address } from "@stellar/stellar-sdk";
import * as Freight from "@stellar/freighter-api";
import { RPC_URL, NETWORK_PASSPHRASE, CONTRACT_ID, EXPLORER_URL } from "@/lib/config";
import { useWalletStore } from "@/lib/wallet-store";
import type { TxStatus } from "@/types/contract";
import { useState, useCallback } from "react";

/* ── Contract client factory ── */
function getContractClient(publicKey?: string, signTx?: typeof Freight.signTransaction) {
  return new Client({
    contractId: CONTRACT_ID,
    networkPassphrase: NETWORK_PASSPHRASE,
    rpcUrl: RPC_URL,
    publicKey,
    signTransaction: signTx,
  });
}

/* ── Freighter signing wrapper (matches SignTransaction type) ── */
async function freighterSign(xdr: string, opts?: { networkPassphrase?: string; address?: string }) {
  return Freight.signTransaction(xdr, {
    networkPassphrase: opts?.networkPassphrase,
    address: opts?.address,
  });
}

/* ── Format address helper ── */
export function formatAddress(address: string): string {
  if (address.length <= 8) return address;
  return `${address.slice(0, 4)}...${address.slice(-4)}`;
}

/* ── Single purse ── */
export function usePurse(purseId: number | null) {
  return useQuery({
    queryKey: ["contract", "get_purse", purseId],
    queryFn: async () => {
      const client = getContractClient();
      const tx = await client.get_purse({ purse_id: purseId! });
      return tx.result;
    },
    enabled: !!CONTRACT_ID && purseId !== null && purseId > 0,
    staleTime: 5000,
  }) as { data: Purse | undefined; isLoading: boolean; refetch: () => void };
}

/* ── Purses by role ── */
function usePursesByKey(
  key: string,
  methodFn: (client: Client) => Promise<{ result: Purse[] }>,
  address: string | null,
) {
  return useQuery({
    queryKey: ["contract", key, address],
    queryFn: async () => {
      const client = getContractClient();
      const tx = await methodFn(client);
      return tx.result;
    },
    enabled: !!CONTRACT_ID && !!address,
    refetchInterval: 10000,
    staleTime: 5000,
  }) as { data: Purse[] | undefined; isLoading: boolean; refetch: () => void };
}

export function usePursesBySponsor(address: string | null) {
  return usePursesByKey(
    "get_purses_by_sponsor",
    (c) => c.get_purses_by_sponsor({ sponsor: address! }),
    address,
  );
}

export function usePursesByBeneficiary(address: string | null) {
  return usePursesByKey(
    "get_purses_by_beneficiary",
    (c) => c.get_purses_by_beneficiary({ beneficiary: address! }),
    address,
  );
}

export function usePursesByPayee(address: string | null) {
  return usePursesByKey(
    "get_purses_by_payee",
    (c) => c.get_purses_by_payee({ payee: address! }),
    address,
  );
}

/* ── Check payee allowed ── */
export function useIsPayeeAllowed(purseId: number, payee: string) {
  return useQuery({
    queryKey: ["contract", "is_payee_allowed", purseId, payee],
    queryFn: async () => {
      const client = getContractClient();
      const tx = await client.is_payee_allowed({ purse_id: purseId, payee });
      return tx.result;
    },
    enabled: !!CONTRACT_ID && purseId > 0 && !!payee,
    staleTime: 5000,
  }) as { data: boolean | undefined; isLoading: boolean };
}

/* ── Transaction lifecycle hook ── */
export function useTransaction() {
  const [txStatus, setTxStatus] = useState<TxStatus | null>(null);

  const execute = useCallback(
    async (
      method: string,
      args: unknown[],
      signerAddress: string,
      label: string,
    ) => {
      setTxStatus({ hash: "", status: "simulating", phase: `Simulating ${label}...` });

      try {
        setTxStatus({ hash: "", status: "signing", phase: `Awaiting wallet signature...` });

        const client = getContractClient(signerAddress, freighterSign);
        const methodFn = (client as any)[method];
        if (!methodFn) throw new Error(`Unknown method: ${method}`);

        const assembled = await methodFn.call(client, ...args);
        const sent = await assembled.signAndSend();
        const hash = sent.sendTransactionResponse?.hash ?? "";

        setTxStatus({ hash, status: "submitting", phase: "Transaction submitted, confirming..." });

        toast.success(`${label} confirmed!`, {
          description: hash,
          action: {
            label: "View on Explorer",
            onClick: () => window.open(`${EXPLORER_URL}/${hash}`, "_blank"),
          },
        });

        setTxStatus({ hash, status: "success", phase: "Confirmed on network" });
        return { success: true, hash };
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        setTxStatus({ hash: "", status: "failed", phase: "Error", error: message });

        if (message.includes("reject") || message.includes("Reject")) {
          toast.error("Transaction rejected by wallet");
        } else if (message.includes("insufficient")) {
          toast.error("Insufficient balance for this transaction");
        } else {
          toast.error(`${label} failed: ${message.slice(0, 120)}`);
        }
        return { success: false, hash: "" };
      }
    },
    [],
  );

  return { txStatus, setTxStatus, execute };
}

/* ── Create purse mutation ── */
export function useCreatePurse() {
  const queryClient = useQueryClient();
  const address = useWalletStore((s) => s.address);

  return useMutation({
    mutationFn: async (params: {
      beneficiary: string;
      amount: number;
      payees: string[];
      expiry: number;
    }) => {
      if (!address) throw new Error("Wallet not connected");

      const STROOPS_PER_XLM = 10_000_000;
      const amountStroops = BigInt(Math.round(params.amount * STROOPS_PER_XLM));
      const expiryBig = BigInt(params.expiry);

      const client = getContractClient(address, freighterSign);
      const assembled = await client.create_purse({
        sponsor: address,
        beneficiary: params.beneficiary,
        amount: amountStroops,
        allowed_payees: params.payees,
        expiry: expiryBig,
      });

      const sent = await assembled.signAndSend();
      const hash = sent.sendTransactionResponse?.hash ?? "";

      toast.success("Purse created!", {
        description: hash,
        action: {
          label: "View on Explorer",
          onClick: () => window.open(`${EXPLORER_URL}/${hash}`, "_blank"),
        },
      });

      queryClient.invalidateQueries({ queryKey: ["contract"] });
      return { success: true, hash };
    },
  });
}

/* ── Spend mutation ── */
export function useSpend() {
  const queryClient = useQueryClient();
  const address = useWalletStore((s) => s.address);

  return useMutation({
    mutationFn: async (params: {
      purse_id: number;
      payee: string;
      amount: number;
    }) => {
      if (!address) throw new Error("Wallet not connected");

      const STROOPS_PER_XLM = 10_000_000;
      const amountStroops = BigInt(Math.round(params.amount * STROOPS_PER_XLM));

      const client = getContractClient(address, freighterSign);
      const assembled = await client.spend({
        caller: address,
        purse_id: params.purse_id,
        payee: params.payee,
        amount: amountStroops,
      });

      const sent = await assembled.signAndSend();
      const hash = sent.sendTransactionResponse?.hash ?? "";

      toast.success("Payment sent!", {
        description: hash,
        action: {
          label: "View on Explorer",
          onClick: () => window.open(`${EXPLORER_URL}/${hash}`, "_blank"),
        },
      });

      queryClient.invalidateQueries({ queryKey: ["contract"] });
      return { success: true, hash };
    },
  });
}

/* ── Add payee mutation ── */
export function useAddPayee() {
  const queryClient = useQueryClient();
  const address = useWalletStore((s) => s.address);

  return useMutation({
    mutationFn: async (params: { purse_id: number; payee: string }) => {
      if (!address) throw new Error("Wallet not connected");

      const client = getContractClient(address, freighterSign);
      const assembled = await client.add_payee({
        sponsor: address,
        purse_id: params.purse_id,
        payee: params.payee,
      });

      const sent = await assembled.signAndSend();
      const hash = sent.sendTransactionResponse?.hash ?? "";

      toast.success("Payee added!", {
        description: hash,
        action: {
          label: "View on Explorer",
          onClick: () => window.open(`${EXPLORER_URL}/${hash}`, "_blank"),
        },
      });

      queryClient.invalidateQueries({ queryKey: ["contract"] });
      return { success: true, hash };
    },
  });
}

/* ── Remove payee mutation ── */
export function useRemovePayee() {
  const queryClient = useQueryClient();
  const address = useWalletStore((s) => s.address);

  return useMutation({
    mutationFn: async (params: { purse_id: number; payee: string }) => {
      if (!address) throw new Error("Wallet not connected");

      const client = getContractClient(address, freighterSign);
      const assembled = await client.remove_payee({
        sponsor: address,
        purse_id: params.purse_id,
        payee: params.payee,
      });

      const sent = await assembled.signAndSend();
      const hash = sent.sendTransactionResponse?.hash ?? "";

      toast.success("Payee removed!", {
        description: hash,
        action: {
          label: "View on Explorer",
          onClick: () => window.open(`${EXPLORER_URL}/${hash}`, "_blank"),
        },
      });

      queryClient.invalidateQueries({ queryKey: ["contract"] });
      return { success: true, hash };
    },
  });
}

/* ── Reclaim mutation ── */
export function useReclaim() {
  const queryClient = useQueryClient();
  const address = useWalletStore((s) => s.address);

  return useMutation({
    mutationFn: async (params: { purse_id: number }) => {
      if (!address) throw new Error("Wallet not connected");

      const client = getContractClient(address, freighterSign);
      const assembled = await client.reclaim({
        sponsor: address,
        purse_id: params.purse_id,
      });

      const sent = await assembled.signAndSend();
      const hash = sent.sendTransactionResponse?.hash ?? "";

      toast.success("Purse reclaimed!", {
        description: hash,
        action: {
          label: "View on Explorer",
          onClick: () => window.open(`${EXPLORER_URL}/${hash}`, "_blank"),
        },
      });

      queryClient.invalidateQueries({ queryKey: ["contract"] });
      return { success: true, hash };
    },
  });
}

/* ── Revoke mutation ── */
export function useRevoke() {
  const queryClient = useQueryClient();
  const address = useWalletStore((s) => s.address);

  return useMutation({
    mutationFn: async (params: { purse_id: number }) => {
      if (!address) throw new Error("Wallet not connected");

      const client = getContractClient(address, freighterSign);
      const assembled = await client.revoke({
        sponsor: address,
        purse_id: params.purse_id,
      });

      const sent = await assembled.signAndSend();
      const hash = sent.sendTransactionResponse?.hash ?? "";

      toast.success("Purse revoked!", {
        description: hash,
        action: {
          label: "View on Explorer",
          onClick: () => window.open(`${EXPLORER_URL}/${hash}`, "_blank"),
        },
      });

      queryClient.invalidateQueries({ queryKey: ["contract"] });
      return { success: true, hash };
    },
  });
}

/* ── Re-export for backward compat ── */
export { formatAddress as formatAddressFn };

/* ── Read-only contract call (generic) ── */
export function useReadContract(method: string, args: unknown[] = []) {
  return useQuery({
    queryKey: ["contract", method, ...args],
    queryFn: () => {
      const client = getContractClient();
      const methodFn = (client as any)[method];
      if (!methodFn) throw new Error(`Unknown method: ${method}`);
      return methodFn.call(client, ...args).then((tx: any) => tx.result);
    },
    enabled: !!CONTRACT_ID,
    refetchInterval: 10000,
    staleTime: 5000,
  });
}
