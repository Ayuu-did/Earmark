"use client";

import {
  TransactionBuilder,
  Networks,
  Address,
  nativeToScVal,
  scValToNative,
  Contract,
} from "@stellar/stellar-sdk";
import { Server } from "@stellar/stellar-sdk/rpc";
import * as Freight from "@stellar/freighter-api";
import { RPC_URL, NETWORK_PASSPHRASE, CONTRACT_ID } from "@/lib/config";

export { Address, nativeToScVal, scValToNative, Contract };

export const server = new Server(RPC_URL);

const STROOPS_PER_XLM = 10_000_000;

export function xlmToStroops(xlm: number): bigint {
  return BigInt(Math.round(xlm * STROOPS_PER_XLM));
}

export function stroopsToXlm(stroops: bigint | string | number): number {
  return Number(stroops) / STROOPS_PER_XLM;
}

export function i128Amount(xlm: number) {
  return nativeToScVal(xlmToStroops(xlm), { type: "i128" });
}

export function formatAddress(address: string): string {
  if (address.length <= 8) return address;
  return `${address.slice(0, 4)}...${address.slice(-4)}`;
}

function networkPassphraseVal(): string {
  if (NETWORK_PASSPHRASE === "pubnet") return Networks.PUBLIC;
  if (NETWORK_PASSPHRASE === "testnet") return Networks.TESTNET;
  return NETWORK_PASSPHRASE;
}

async function signTransaction(
  tx: import("@stellar/stellar-sdk").Transaction,
  walletAddress: string,
): Promise<import("@stellar/stellar-sdk").Transaction> {
  const signed = await Freight.signTransaction(tx.toXDR(), {
    networkPassphrase: networkPassphraseVal(),
    address: walletAddress,
  });
  return TransactionBuilder.fromXDR(signed.signedTxXdr, networkPassphraseVal()) as import("@stellar/stellar-sdk").Transaction;
}

async function sendAndPoll(signedTx: import("@stellar/stellar-sdk").Transaction) {
  const sendResult = await server.sendTransaction(signedTx);
  const hash = sendResult.hash;

  const MAX_ATTEMPTS = 30;
  const POLL_INTERVAL_MS = 2000;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const response = await server.getTransaction(hash);

    if (response.status === "SUCCESS") {
      return { hash, response };
    }

    if (response.status === "FAILED") {
      throw new Error(
        `Transaction failed: ${JSON.stringify(response.resultXdr)}`,
      );
    }

    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }

  throw new Error("Transaction polling timed out after 60 seconds");
}

export async function executeContract(
  method: string,
  args: unknown[],
  walletAddress: string,
) {
  const contract = new Contract(CONTRACT_ID);
  const account = await server.getAccount(walletAddress);

  const builtTx = new TransactionBuilder(account, {
    fee: "100000",
    networkPassphrase: networkPassphraseVal(),
  })
    .addOperation(contract.call(method, ...(args as any[])))
    .setTimeout(120)
    .build();

  const simulated = await server.simulateTransaction(builtTx);

  if ("error" in simulated) {
    throw new Error(
      `Simulation failed: ${typeof simulated.error === "string" ? simulated.error : JSON.stringify(simulated.error)}`,
    );
  }

  const signedTx = await signTransaction(builtTx, walletAddress);
  const { hash } = await sendAndPoll(signedTx);
  return { hash };
}

export async function readContract(
  method: string,
  args: unknown[],
): Promise<unknown> {
  const contract = new Contract(CONTRACT_ID);
  const fakeAccount = await server.getAccount(
    "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF",
  );

  const tx = new TransactionBuilder(fakeAccount, {
    fee: "0",
    networkPassphrase: networkPassphraseVal(),
  })
    .addOperation(contract.call(method, ...(args as any[])))
    .setTimeout(0)
    .build();

  const response = await server.simulateTransaction(tx);

  if ("error" in response) {
    throw new Error(
      `Simulation failed: ${typeof response.error === "string" ? response.error : JSON.stringify(response.error)}`,
    );
  }

  const sorobanResponse = response as {
    result?: { retval: unknown };
  };

  if (sorobanResponse.result?.retval !== undefined) {
    return scValToNative(sorobanResponse.result.retval as never);
  }

  return undefined;
}

export async function callContract(
  method: string,
  args: unknown[],
  walletAddress: string,
) {
  return executeContract(method, args, walletAddress);
}
