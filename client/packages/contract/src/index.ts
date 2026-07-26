import { Buffer } from "buffer";
import { Address } from "@stellar/stellar-sdk";
import {
  AssembledTransaction,
  Client as ContractClient,
  ClientOptions as ContractClientOptions,
  MethodOptions,
  Result,
  Spec as ContractSpec,
} from "@stellar/stellar-sdk/contract";
import type {
  u32,
  i32,
  u64,
  i64,
  u128,
  i128,
  u256,
  i256,
  Option,
  Timepoint,
  Duration,
} from "@stellar/stellar-sdk/contract";
export * from "@stellar/stellar-sdk";
export * as contract from "@stellar/stellar-sdk/contract";
export * as rpc from "@stellar/stellar-sdk/rpc";

if (typeof window !== "undefined") {
  //@ts-ignore Buffer exists
  window.Buffer = window.Buffer || Buffer;
}


export const networks = {
  testnet: {
    networkPassphrase: "Test SDF Network ; September 2015",
    contractId: "CAKNJCBAIIQUIMCLWSTPQOE2AQZOMDXLI5AQXCSECZYOILHS4GQCBNFH",
  }
} as const


export interface Purse {
  active: boolean;
  allowed_payees: Array<string>;
  balance: i128;
  beneficiary: string;
  expiry: u64;
  id: u32;
  sponsor: string;
}


export interface Config {
  admin: string;
  token: string;
}

export type DataKey = {tag: "Config", values: void} | {tag: "NextId", values: void} | {tag: "Purse", values: readonly [u32]} | {tag: "SponsorPurses", values: readonly [string]} | {tag: "BeneficiaryPurses", values: readonly [string]} | {tag: "PayeePurses", values: readonly [string]};

export interface Client {
  /**
   * Construct and simulate a spend transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  spend: ({caller, purse_id, payee, amount}: {caller: string, purse_id: u32, payee: string, amount: i128}, options?: MethodOptions) => Promise<AssembledTransaction<null>>

  /**
   * Construct and simulate a revoke transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  revoke: ({sponsor, purse_id}: {sponsor: string, purse_id: u32}, options?: MethodOptions) => Promise<AssembledTransaction<null>>

  /**
   * Construct and simulate a reclaim transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  reclaim: ({sponsor, purse_id}: {sponsor: string, purse_id: u32}, options?: MethodOptions) => Promise<AssembledTransaction<null>>

  /**
   * Construct and simulate a add_payee transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  add_payee: ({sponsor, purse_id, payee}: {sponsor: string, purse_id: u32, payee: string}, options?: MethodOptions) => Promise<AssembledTransaction<null>>

  /**
   * Construct and simulate a get_purse transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_purse: ({purse_id}: {purse_id: u32}, options?: MethodOptions) => Promise<AssembledTransaction<Purse>>

  /**
   * Construct and simulate a initialize transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  initialize: ({token, admin}: {token: string, admin: string}, options?: MethodOptions) => Promise<AssembledTransaction<null>>

  /**
   * Construct and simulate a create_purse transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  create_purse: ({sponsor, beneficiary, amount, allowed_payees, expiry}: {sponsor: string, beneficiary: string, amount: i128, allowed_payees: Array<string>, expiry: u64}, options?: MethodOptions) => Promise<AssembledTransaction<u32>>

  /**
   * Construct and simulate a remove_payee transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  remove_payee: ({sponsor, purse_id, payee}: {sponsor: string, purse_id: u32, payee: string}, options?: MethodOptions) => Promise<AssembledTransaction<null>>

  /**
   * Construct and simulate a get_remaining transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_remaining: ({purse_id}: {purse_id: u32}, options?: MethodOptions) => Promise<AssembledTransaction<i128>>

  /**
   * Construct and simulate a is_payee_allowed transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  is_payee_allowed: ({purse_id, payee}: {purse_id: u32, payee: string}, options?: MethodOptions) => Promise<AssembledTransaction<boolean>>

  /**
   * Construct and simulate a get_purses_by_payee transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_purses_by_payee: ({payee}: {payee: string}, options?: MethodOptions) => Promise<AssembledTransaction<Array<Purse>>>

  /**
   * Construct and simulate a get_purses_by_sponsor transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_purses_by_sponsor: ({sponsor}: {sponsor: string}, options?: MethodOptions) => Promise<AssembledTransaction<Array<Purse>>>

  /**
   * Construct and simulate a get_purses_by_beneficiary transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_purses_by_beneficiary: ({beneficiary}: {beneficiary: string}, options?: MethodOptions) => Promise<AssembledTransaction<Array<Purse>>>

}
export class Client extends ContractClient {
  static async deploy<T = Client>(
    /** Options for initializing a Client as well as for calling a method, with extras specific to deploying. */
    options: MethodOptions &
      Omit<ContractClientOptions, "contractId"> & {
        /** The hash of the Wasm blob, which must already be installed on-chain. */
        wasmHash: Buffer | string;
        /** Salt used to generate the contract's ID. Passed through to {@link Operation.createCustomContract}. Default: random. */
        salt?: Buffer | Uint8Array;
        /** The format used to decode `wasmHash`, if it's provided as a string. */
        format?: "hex" | "base64";
      }
  ): Promise<AssembledTransaction<T>> {
    return ContractClient.deploy(null, options)
  }
  constructor(public readonly options: ContractClientOptions) {
    super(
      new ContractSpec([ "AAAAAQAAAAAAAAAAAAAABVB1cnNlAAAAAAAABwAAAAAAAAAGYWN0aXZlAAAAAAABAAAAAAAAAA5hbGxvd2VkX3BheWVlcwAAAAAD6gAAABMAAAAAAAAAB2JhbGFuY2UAAAAACwAAAAAAAAALYmVuZWZpY2lhcnkAAAAAEwAAAAAAAAAGZXhwaXJ5AAAAAAAGAAAAAAAAAAJpZAAAAAAABAAAAAAAAAAHc3BvbnNvcgAAAAAT",
        "AAAAAQAAAAAAAAAAAAAABkNvbmZpZwAAAAAAAgAAAAAAAAAFYWRtaW4AAAAAAAATAAAAAAAAAAV0b2tlbgAAAAAAABM=",
        "AAAAAgAAAAAAAAAAAAAAB0RhdGFLZXkAAAAABgAAAAAAAAAAAAAABkNvbmZpZwAAAAAAAAAAAAAAAAAGTmV4dElkAAAAAAABAAAAAAAAAAVQdXJzZQAAAAAAAAEAAAAEAAAAAQAAAAAAAAANU3BvbnNvclB1cnNlcwAAAAAAAAEAAAATAAAAAQAAAAAAAAARQmVuZWZpY2lhcnlQdXJzZXMAAAAAAAABAAAAEwAAAAEAAAAAAAAAC1BheWVlUHVyc2VzAAAAAAEAAAAT",
        "AAAAAAAAAAAAAAAFc3BlbmQAAAAAAAAEAAAAAAAAAAZjYWxsZXIAAAAAABMAAAAAAAAACHB1cnNlX2lkAAAABAAAAAAAAAAFcGF5ZWUAAAAAAAATAAAAAAAAAAZhbW91bnQAAAAAAAsAAAAA",
        "AAAAAAAAAAAAAAAGcmV2b2tlAAAAAAACAAAAAAAAAAdzcG9uc29yAAAAABMAAAAAAAAACHB1cnNlX2lkAAAABAAAAAA=",
        "AAAAAAAAAAAAAAAHcmVjbGFpbQAAAAACAAAAAAAAAAdzcG9uc29yAAAAABMAAAAAAAAACHB1cnNlX2lkAAAABAAAAAA=",
        "AAAAAAAAAAAAAAAJYWRkX3BheWVlAAAAAAAAAwAAAAAAAAAHc3BvbnNvcgAAAAATAAAAAAAAAAhwdXJzZV9pZAAAAAQAAAAAAAAABXBheWVlAAAAAAAAEwAAAAA=",
        "AAAAAAAAAAAAAAAJZ2V0X3B1cnNlAAAAAAAAAQAAAAAAAAAIcHVyc2VfaWQAAAAEAAAAAQAAB9AAAAAFUHVyc2UAAAA=",
        "AAAAAAAAAAAAAAAKaW5pdGlhbGl6ZQAAAAAAAgAAAAAAAAAFdG9rZW4AAAAAAAATAAAAAAAAAAVhZG1pbgAAAAAAABMAAAAA",
        "AAAAAAAAAAAAAAAMY3JlYXRlX3B1cnNlAAAABQAAAAAAAAAHc3BvbnNvcgAAAAATAAAAAAAAAAtiZW5lZmljaWFyeQAAAAATAAAAAAAAAAZhbW91bnQAAAAAAAsAAAAAAAAADmFsbG93ZWRfcGF5ZWVzAAAAAAPqAAAAEwAAAAAAAAAGZXhwaXJ5AAAAAAAGAAAAAQAAAAQ=",
        "AAAAAAAAAAAAAAAMcmVtb3ZlX3BheWVlAAAAAwAAAAAAAAAHc3BvbnNvcgAAAAATAAAAAAAAAAhwdXJzZV9pZAAAAAQAAAAAAAAABXBheWVlAAAAAAAAEwAAAAA=",
        "AAAAAAAAAAAAAAANZ2V0X3JlbWFpbmluZwAAAAAAAAEAAAAAAAAACHB1cnNlX2lkAAAABAAAAAEAAAAL",
        "AAAAAAAAAAAAAAAQaXNfcGF5ZWVfYWxsb3dlZAAAAAIAAAAAAAAACHB1cnNlX2lkAAAABAAAAAAAAAAFcGF5ZWUAAAAAAAATAAAAAQAAAAE=",
        "AAAAAAAAAAAAAAATZ2V0X3B1cnNlc19ieV9wYXllZQAAAAABAAAAAAAAAAVwYXllZQAAAAAAABMAAAABAAAD6gAAB9AAAAAFUHVyc2UAAAA=",
        "AAAAAAAAAAAAAAAVZ2V0X3B1cnNlc19ieV9zcG9uc29yAAAAAAAAAQAAAAAAAAAHc3BvbnNvcgAAAAATAAAAAQAAA+oAAAfQAAAABVB1cnNlAAAA",
        "AAAAAAAAAAAAAAAZZ2V0X3B1cnNlc19ieV9iZW5lZmljaWFyeQAAAAAAAAEAAAAAAAAAC2JlbmVmaWNpYXJ5AAAAABMAAAABAAAD6gAAB9AAAAAFUHVyc2UAAAA=" ]),
      options
    )
  }
  public readonly fromJSON = {
    spend: this.txFromJSON<null>,
        revoke: this.txFromJSON<null>,
        reclaim: this.txFromJSON<null>,
        add_payee: this.txFromJSON<null>,
        get_purse: this.txFromJSON<Purse>,
        initialize: this.txFromJSON<null>,
        create_purse: this.txFromJSON<u32>,
        remove_payee: this.txFromJSON<null>,
        get_remaining: this.txFromJSON<i128>,
        is_payee_allowed: this.txFromJSON<boolean>,
        get_purses_by_payee: this.txFromJSON<Array<Purse>>,
        get_purses_by_sponsor: this.txFromJSON<Array<Purse>>,
        get_purses_by_beneficiary: this.txFromJSON<Array<Purse>>
  }
}