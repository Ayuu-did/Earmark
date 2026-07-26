#!/bin/bash
set -euo pipefail

# Earmark Contract Deployment Script
# Builds and deploys the Soroban smart contract to testnet

NETWORK="testnet"
CONTRACT_NAME="earmark"
WASM_PATH="../contract/target/wasm32v1-none/release/${CONTRACT_NAME}.wasm"

echo "🔧 Building contract..."
cd ../contract
stellar contract build --release 2>&1 | tail -5
cd ../client

echo ""
echo "🚀 Deploying to ${NETWORK}..."
stellar contract deploy \
  --wasm "$WASM_PATH" \
  --source-account deployer \
  --network "$NETWORK" \
  -- --token CBSDFJGIERZGFM4WAK5VH3M2E6FEGK67GQG2VJ7JHBGZG2K7KZ3H2GFH \
  --admin "$(stellar keys address deployer)"

echo ""
echo "✅ Deployment complete!"
echo "   Copy the contract address above and set it in .env.local as NEXT_PUBLIC_CONTRACT_ID"
