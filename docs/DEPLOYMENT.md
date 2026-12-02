# Deployment guide — Sepolia

This guide takes the repository from a clean checkout to a verified FundMe contract on Sepolia with the
frontend reading it. Commands are written for Git Bash on Windows; PowerShell equivalents are noted where they
differ.

> You need a Sepolia-funded deployer account. The repository does not (and must not) contain a private key.
> Faucets: <https://sepoliafaucet.com>, <https://faucet.quicknode.com/ethereum/sepolia>.

---

## 0. Prerequisites check

```bash
export PATH="$PWD/.foundry/bin:$PATH"
forge --version          # 1.x
node --version           # 18+
```

```bash
forge build
forge test               # 27 passing tests before you deploy
```

---

## 1. Get a Sepolia RPC URL

Create a free endpoint with Alchemy, Infura or QuickNode, or use a public endpoint:

```
https://ethereum-sepolia-rpc.publicnode.com
```

Public endpoints work but are rate-limited; event queries on the dashboard are the first thing to suffer.

---

## 2. Configure the environment

```bash
cp .env.example .env
```

Edit `.env`:

```dotenv
SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/<your-key>
PRIVATE_KEY=0x<your-deployer-private-key>
ETHERSCAN_API_KEY=<your-etherscan-key>
```

`.env` is git-ignored. Never paste these values into chat, a commit, or a `VITE_*` variable.

### Preferred: encrypted keystore instead of a raw key

```bash
cast wallet import fundflow --interactive
# enter the private key, then a password
cast wallet list
```

Then omit `PRIVATE_KEY` and use `--account fundflow` in every command. This avoids leaving the key in shell
history.

---

## 3. Confirm the price feed

`script/HelperConfig.s.sol` maps chain IDs to feeds:

| Chain | Chain ID | ETH/USD feed |
| --- | --- | --- |
| Sepolia | `11155111` | `0x694AA1769357215DE4FAC081bf1f309aDC325306` |
| Anvil / local | `31337` | freshly deployed `MockV3Aggregator` at $3,000 |

Verify the Sepolia address against the official Chainlink feed list before deploying:
<https://docs.chain.link/data-feeds/price-feeds/addresses?network=ethereum&page=1#sepolia>

Any other chain ID reverts with `HelperConfig__UnsupportedChain`, by design.

---

## 4. Deploy

Key file:

```bash
source .env

forge script script/DeployFundMe.s.sol \
  --rpc-url "$SEPOLIA_RPC_URL" \
  --private-key "$PRIVATE_KEY" \
  --broadcast \
  --verify \
  --etherscan-api-key "$ETHERSCAN_API_KEY"
```

Keystore:

```bash
forge script script/DeployFundMe.s.sol \
  --rpc-url "$SEPOLIA_RPC_URL" \
  --account fundflow \
  --broadcast \
  --verify \
  --etherscan-api-key "$ETHERSCAN_API_KEY"
```

The script prints:

```
FundMe deployed at: 0x....
Network: sepolia
Chain ID: 11155111
ETH/USD feed: 0x694AA1769357215DE4FAC081bf1f309aDC325306
Owner: 0x....
```

The transaction receipt in `broadcast/DeployFundMe.s.sol/11155111/run-latest.json` contains the deployment
block number — you need it for the frontend.

### Deploy locally first (optional)

Terminal 1:

```bash
anvil
```

Terminal 2:

```bash
forge script script/DeployFundMe.s.sol \
  --rpc-url http://127.0.0.1:8545 \
  --private-key 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80 \
  --broadcast
```

On chain ID `31337` the script deploys a mock aggregator, so no Sepolia funds are needed. The frontend in this
repository is Sepolia-only; use `cast` to exercise the local contract:

```bash
cast send <fundme> "fund()" --value 0.01ether --rpc-url http://127.0.0.1:8545 --private-key <anvil-key>
cast call <fundme> "getBalance()(uint256)" --rpc-url http://127.0.0.1:8545
```

---

## 5. Verify on Etherscan

`--verify` normally submits automatically. To verify manually (or retry a failed attempt):

```bash
forge verify-contract <FUNDME_ADDRESS> contracts/FundMe.sol:FundMe \
  --chain sepolia \
  --constructor-args $(cast abi-encode "constructor(address)" 0x694AA1769357215DE4FAC081bf1f309aDC325306) \
  --etherscan-api-key "$ETHERSCAN_API_KEY" \
  --watch
```

Notes:

- The constructor argument must be the **exact** feed address used at deployment.
- If Etherscan reports “already verified”, nothing else is needed.
- Flattening is not required; Foundry submits standard JSON input.
- Verification status is not readable by the frontend. The `/contract` page links to the Etherscan Contract tab
  so you can confirm it there.

---

## 6. Wire up the frontend

```bash
cd frontend
cp .env.example .env.local
```

`.env.local`:

```dotenv
VITE_CONTRACT_ADDRESS=0x<deployed-address>
VITE_SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/<your-key>
VITE_CHAIN_ID=11155111
VITE_CHAIN_NAME=Sepolia
VITE_EXPLORER_URL=https://sepolia.etherscan.io
VITE_DEPLOY_BLOCK=<block number from the receipt>
VITE_FUNDING_GOAL_ETH=10
```

`VITE_CHAIN_ID`, `VITE_CHAIN_NAME` and `VITE_EXPLORER_URL` default to Sepolia, so they only need to change for
a different network. For a fully local run without Sepolia ETH, `bash scripts/start-local.sh` writes this file
for you with chain id `31337` and an empty explorer.

```bash
bun install
bun run dev      # http://127.0.0.1:5173
```

Restart Vite after changing any `VITE_*` value — they are inlined at build time.

### Production build

```bash
bun run typecheck
bun run build
bun run preview
```

Deploy `frontend/dist` to any static host. Because routing uses `BrowserRouter`, configure the host to rewrite
unknown paths to `index.html` (SPA fallback).

---

## 7. Post-deployment checklist

- [ ] `cast code <address> --rpc-url $SEPOLIA_RPC_URL` is not `0x`.
- [ ] `/contract` shows the owner you deployed with, the feed address and a non-zero chain ID.
- [ ] Fund with the **Minimum** preset and confirm the receipt on Etherscan.
- [ ] `/contributors` lists the transaction hash and block number.
- [ ] `/dashboard` balances match Etherscan.
- [ ] `/owner` is reachable only from the deployer account; another account sees “Owner access only”.
- [ ] Withdraw, confirm the owner balance increased and the roster reset.
- [ ] `forge test` still passes.

---

## Troubleshooting

| Error | Meaning | Fix |
| --- | --- | --- |
| `HelperConfig__UnsupportedChain` | RPC is not Sepolia or Anvil | Use a Sepolia RPC URL |
| `insufficient funds for intrinsic transaction cost` | Deployer has no Sepolia ETH | Use a faucet |
| `nonce has already been used` | Stale pending transaction | Wait, then re-run with `--resume` |
| `Failed to verify: constructor arguments mismatch` | Wrong feed address in `--constructor-args` | Re-encode with the deployed feed |
| `HTTP 403` / rate limit | Public RPC throttled | Use a dedicated RPC provider |
| Frontend says “deployment required” | Address unset or no bytecode | Check `.env.local`, restart Vite |
| Event tables empty | `eth_getLogs` range too wide | Set `VITE_DEPLOY_BLOCK` to the deployment block |
