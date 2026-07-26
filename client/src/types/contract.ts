export interface Purse {
  id: number;
  sponsor: string;
  beneficiary: string;
  balance: string;
  allowed_payees: string[];
  expiry: string;
  active: boolean;
}

export interface ContractEvent {
  id: string;
  type:
    | "purse_created"
    | "funds_spent"
    | "payee_added"
    | "payee_removed"
    | "purse_reclaimed"
    | "purse_revoked";
  actor: string;
  purse_id: number;
  payee?: string;
  amount?: string;
  timestamp: number;
  tx_hash?: string;
}

export interface TxStatus {
  hash: string;
  status: "pending" | "simulating" | "signing" | "submitting" | "success" | "failed";
  phase: string;
  error?: string;
}

export type UserRole = "sponsor" | "beneficiary" | "payee";
