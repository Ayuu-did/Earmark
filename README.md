# Earmark — Purpose-Bound Money on Stellar

A Soroban smart contract and Next.js DApp that replaces closed-loop benefit cards, travel advances, and unverifiable grant disbursement with programmable, self-enforcing restricted-use funds on Stellar.

## Overview

Earmark enables sponsors to fund "purses" that beneficiaries can **only** spend at allowlisted payee addresses — never withdrawn to the beneficiary's own wallet. The contract holds tokens in escrow and enforces all restrictions on-chain, eliminating the need for trusted intermediaries.

## Features

- **Programmable Restrictions** — Purse funds can only be transferred to pre-approved merchant addresses
- **On-Chain Enforcement** — Smart contract prevents unauthorized withdrawals and overspending
- **Real-Time Transparency** — All state changes emit events, polled every 5 seconds
- **Multi-Role Architecture** — Sponsors, beneficiaries, and merchants each get tailored dashboards
- **Expiry & Reclaim** — Sponsors set expiry timestamps and reclaim unspent funds after expiry
- **Early Revoke** — Sponsors can revoke purses at any time, returning remaining funds
- **Dynamic Allowlist** — Add or remove payees while the purse is active
- **Transaction Lifecycle** — Simulate → Sign → Send → Poll with toast notifications per phase

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Smart Contract | Soroban SDK v25 (Rust) |
| Blockchain | Stellar Testnet |
| Frontend | Next.js 16, React 19, TypeScript |
| Styling | Tailwind CSS v4 |
| State | Zustand, TanStack React Query |
| Wallet | Freighter (@stellar/freighter-api) |
| SDK | @stellar/stellar-sdk |
| Notifications | Sonner |

## Setup Instructions

### Prerequisites

- [Rust](https://rustup.rs/) with `wasm32v1-none` target
- [Stellar CLI](https://developers.stellar.org/docs/tools/cli)
- [Bun](https://bun.sh/) or npm
- [Freighter](https://freighter.app/) browser extension (testnet)

```bash
rustup target add wasm32v1-none
```

### 1. Install Dependencies

```bash
# Contract
cd contract && cargo build

# Client
cd client && bun install
```

### 2. Deploy the Contract

```bash
cd contract

# Generate a deployer key
stellar keys generate deployer --network testnet --fund

# Build the WASM
stellar contract build --release

# Deploy (replace TOKEN_ADDRESS with a real testnet token)
stellar contract deploy \
  --wasm target/wasm32v1-none/release/earmark.wasm \
  --source-account deployer \
  --network testnet

# Copy the contract address (C...) returned above
```

### 3. Configure the Frontend

Create `client/.env.local`:

```
NEXT_PUBLIC_SOROBAN_RPC_URL=https://soroban-testnet.stellar.org
NEXT_PUBLIC_NETWORK_PASSPHRASE=Test SDF Network ; September 2015
NEXT_PUBLIC_CONTRACT_ID=C...YOUR_CONTRACT_ADDRESS_HERE
```

### 4. Run Locally

```bash
cd client
bun run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 5. Initialize the Contract

After deploying, call `initialize(token, admin)` once with:
- `token`: address of the Stellar Asset Contract (XLM or custom token)
- `admin`: the deployer/ admin address

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NEXT_PUBLIC_SOROBAN_RPC_URL` | Soroban RPC endpoint | `https://soroban-testnet.stellar.org` |
| `NEXT_PUBLIC_NETWORK_PASSPHRASE` | Stellar network passphrase | `Test SDF Network ; September 2015` |
| `NEXT_PUBLIC_CONTRACT_ID` | Deployed Earmark contract address | — |

## Wallet Setup

1. Install the [Freighter](https://freighter.app/) browser extension
2. Switch to **Testnet** in Freighter settings
3. Fund your testnet account via [Stellar Laboratory](https://laboratory.stellar.org/#account/create)
4. Click **Connect Wallet** in the app navbar

## Contract Interface

```rust
initialize(token: Address, admin: Address)
create_purse(sponsor, beneficiary, amount: i128, allowed_payees: Vec<Address>, expiry: u64) -> u32
spend(beneficiary, purse_id: u32, payee: Address, amount: i128)
add_payee(sponsor, purse_id: u32, payee: Address)
remove_payee(sponsor, purse_id: u32, payee: Address)
reclaim(sponsor, purse_id: u32)
revoke(sponsor, purse_id: u32)
get_purse(purse_id: u32) -> Purse
get_remaining(purse_id: u32) -> i128
is_payee_allowed(purse_id: u32, payee: Address) -> bool
get_purses_by_sponsor(sponsor: Address) -> Vec<Purse>
get_purses_by_beneficiary(beneficiary: Address) -> Vec<Purse>
get_purses_by_payee(payee: Address) -> Vec<Purse>
```

## Pages

| Route | Description |
|-------|-------------|
| `/` | Home — problem statement, how it works, features |
| `/dashboard` | Wallet Dashboard — role detection, summary stats |
| `/sponsor` | Sponsor Console — create purses, manage allowlist, reclaim/revoke |
| `/beneficiary` | Beneficiary Wallet — view purses, spend at merchants |
| `/merchant` | Merchant View — incoming payments from allowed purses |
| `/activity` | Activity Feed — real-time contract event stream |
| `/history` | Transaction History — local tx log with explorer links |

## Deployment

### Vercel

1. Push to GitHub
2. Import in [Vercel](https://vercel.com)
3. Set environment variables in the Vercel dashboard
4. Deploy

## Contract Address

`CAKNJCBAIIQUIMCLWSTPQOE2AQZOMDXLI5AQXCSECZYOILHS4GQCBNFH`

## Example Transaction Hash

`TRANSACTION_HASH_HERE`
