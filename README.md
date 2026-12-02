# FundFlow — Power Ideas. Fund the Future.

A complete Fund Me decentralized crowdfunding dApp: a Solidity contract priced by Chainlink, a Foundry
test and deployment suite, and a React dashboard that reads and writes real Sepolia chain data.

> **Deployment status:** the contract source, tests and deployment scripts are complete, but no live Sepolia
> deployment is included in this repository because it requires a funded deployer key. Until you deploy and set
> `VITE_CONTRACT_ADDRESS`, the app deliberately shows a **deployment-required** state instead of fake data.
> See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

---

## What it does

| Capability | Where it lives |
| --- | --- |
| Connect MetaMask, detect account and network, switch to Sepolia | `frontend/src/context/WalletContext.tsx` |
| Fund the contract with ETH, priced in USD | `contracts/FundMe.sol` → `fund()` |
| Read total raised, balance, minimum, contributors | `frontend/src/hooks/useFundMeData.ts` |
| Owner-only withdrawal with confirmation and histories | `frontend/src/pages/Owner.tsx` |
| Contributor list with tx hashes, block numbers, Etherscan links | `frontend/src/pages/Contributors.tsx` |
| Contract details (address, chain, Solidity, feed, verification) | `frontend/src/pages/ContractInfo.tsx` |
| Light + dark themes with persisted preference | `frontend/src/context/ThemeContext.tsx` |
| Unit, fuzz, access-control and integration tests | `test/` |

Every displayed value is read from the contract or from decoded events. When the app cannot reach the chain or
the contract is not deployed, it says so — there are no placeholder balances, fake transactions or simulated
success messages.

---

## Stack

- **Contracts:** Solidity `0.8.26`, Foundry `1.10.x`, OpenZeppelin `ReentrancyGuard` v5.1, Chainlink
  `AggregatorV3Interface`, EVM target Cancun.
- **Frontend:** React 18, Vite 5, TypeScript 5 (strict), Tailwind CSS 3, Framer Motion 11, Lucide, Ethers v6.
- **Network:** Sepolia (`11155111`), ETH/USD feed `0x694AA1769357215DE4FAC081bf1f309aDC325306`.

---

## Project structure

```
.
├── contracts/
│   ├── FundMe.sol                  # Crowdfunding contract
│   ├── interfaces/
│   │   └── AggregatorV3Interface.sol
│   └── mocks/
│       └── MockV3Aggregator.sol    # Chainlink mock for local tests
├── script/
│   ├── DeployFundMe.s.sol          # Deployment entry point
│   └── HelperConfig.s.sol          # Per-chain price feed config (Sepolia / Anvil)
├── test/
│   ├── FundMe.t.sol                # Unit + access control + revert tests
│   ├── FundMeFuzz.t.sol            # Fuzz tests
│   └── FundMeIntegration.t.sol     # End-to-end lifecycle + config tests
├── frontend/                       # React + Vite + TypeScript app
├── docs/
│   ├── ARCHITECTURE.md
│   ├── DEPLOYMENT.md
│   ├── DESIGN_SYSTEM.md
│   └── TESTING.md
├── foundry.toml
├── remappings.txt
├── .env.example
└── README.md
```

---

## Prerequisites

| Tool | Version | Notes |
| --- | --- | --- |
| Foundry (`forge`, `cast`, `anvil`) | 1.x | Install guide below |
| Node.js | 18+ (20+ recommended) | For the Vite app |
| Bun or npm | Bun 1.x / npm 10 | `frontend/package.json` works with either |
| MetaMask | any current build | Must hold Sepolia ETH for write actions |

### Install Foundry on Windows (Git Bash)

```bash
curl -L https://foundry.paradigm.xyz | bash
foundryup
forge --version
```

This repository also keeps a project-local toolchain in `.foundry/` (git-ignored). If `forge` is not on your
PATH, use it directly:

```bash
export PATH="$PWD/.foundry/bin:$PATH"
forge --version
```

In PowerShell the equivalent is:

```powershell
$env:PATH = "$PWD\.foundry\bin;$env:PATH"
forge --version
```

Dependencies are already vendored under `lib/` (`forge-std` v1.9.4, `openzeppelin-contracts` v5.1.0). If they
are missing, restore them with:

```bash
forge install foundry-rs/forge-std@v1.9.4 --no-git
forge install OpenZeppelin/openzeppelin-contracts@v5.1.0 --no-git
```

---

## Quick start

### 1. Contracts

```bash
export PATH="$PWD/.foundry/bin:$PATH"

forge build        # compile
forge test         # 27 tests: unit, fuzz, access control, integration
forge test -vvv    # with traces
```

### 2. Run the whole app locally (no Sepolia ETH needed)

```bash
bash scripts/start-local.sh
```

That single command starts Anvil (chain id `31337`), deploys `FundMe` with a mock $3,000 ETH/USD feed, writes
`frontend/.env.local` with the new address, and launches Vite at <http://127.0.0.1:5173>. To fund or withdraw
from the UI, import Anvil's key #0 into MetaMask; the app's “switch network” button adds the local chain for
you. The key is printed by the script and is a well-known public development key — it exists only on your machine.

Frontend-only scripts:

```bash
cd frontend
bun install          # or: npm install
bun run dev          # http://127.0.0.1:5173
bun run typecheck    # tsc --noEmit (strict)
bun run build        # typecheck + production build to dist/
bun run preview      # serve the production build
```

To point the frontend somewhere else, edit `frontend/.env.local` (`VITE_CHAIN_ID`, `VITE_SEPOLIA_RPC_URL`,
`VITE_CONTRACT_ADDRESS`). Leaving `VITE_CONTRACT_ADDRESS` empty shows the deployment-required state instead
of fake data.

### 3. Deploy to Sepolia

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for the full walkthrough (keystore, broadcast, verification,
frontend wiring, troubleshooting). Short version:

```bash
cp .env.example .env         # SEPOLIA_RPC_URL, PRIVATE_KEY or keystore, ETHERSCAN_API_KEY
forge script script/DeployFundMe.s.sol \
  --rpc-url $SEPOLIA_RPC_URL \
  --account fundflow --broadcast --verify
```

Then set `VITE_CONTRACT_ADDRESS` (and preferably `VITE_DEPLOY_BLOCK`) in `frontend/.env.local`.

---

## Environment variables

### Root `.env` (Foundry — never commit)

| Variable | Purpose |
| --- | --- |
| `SEPOLIA_RPC_URL` | Sepolia JSON-RPC endpoint used by `forge script` |
| `PRIVATE_KEY` | Deployer key for `--private-key` (prefer `cast wallet import`) |
| `ETHERSCAN_API_KEY` | Etherscan key used by `--verify` |

### `frontend/.env.local` (public, compiled into the bundle)

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_CONTRACT_ADDRESS` | — | Deployed FundMe address; unset ⇒ deployment-required state |
| `VITE_SEPOLIA_RPC_URL` | `https://ethereum-sepolia-rpc.publicnode.com` | Read-only RPC for the configured chain |
| `VITE_CHAIN_ID` | `11155111` | Chain the app reads and asks the wallet to switch to (`31337` for local Anvil) |
| `VITE_CHAIN_NAME` | `Sepolia` | Display name for that chain |
| `VITE_EXPLORER_URL` | Sepolia Etherscan | Explorer base URL; empty means no explorer links are rendered |
| `VITE_DEPLOY_BLOCK` | `0` | First block scanned for events (narrows `eth_getLogs`) |
| `VITE_FUNDING_GOAL_ETH` | `10` | Campaign target used only for the progress indicator |

Never place a private key, seed phrase or API secret in a `VITE_*` variable — Vite inlines them into the
public JavaScript bundle.

---

## Smart contract reference

```solidity
contract FundMe is ReentrancyGuard {
    uint256 public constant VERSION = 1;
    uint256 public constant MINIMUM_USD = 5e18;          // $5.00, 18-decimal USD
    uint256 public constant PRICE_FEED_STALENESS = 2 hours;

    function fund() external payable;
    function withdraw() external onlyOwner nonReentrant;

    function getOwner() external view returns (address);
    function getBalance() external view returns (uint256);
    function getAddressToAmountFunded(address) external view returns (uint256);
    function getFunder(uint256 index) external view returns (address);
    function getVersion() external pure returns (uint256);
    function getEthUsdPrice() public view returns (uint256);
    function getEthUsdValue(uint256 ethAmount) public view returns (uint256);
    function getMinimumEthAmount() external view returns (uint256);
    function getFundersCount() external view returns (uint256);
    function getFunders() external view returns (address[] memory);
    function getFundersWithAmounts() external view returns (Funder[] memory);
}
```

- **Minimum in USD, paid in ETH.** `fund()` converts `msg.value` through the Chainlink ETH/USD aggregator and
  reverts with `FundMe__InsufficientFunds(sentUsd, minimumUsd)` below `5e18`.
- **Feed safety.** Non-positive answers, missing rounds and answers older than two hours revert with
  `FundMe__InvalidPriceFeed` — the contract never guesses a price.
- **Roster integrity.** A wallet is appended to `s_funders` only on its first contribution, and repeated
  contributions accumulate in `s_addressToAmountFunded`.
- **Withdrawal.** `withdraw()` clears all contribution records and the roster **before** transferring the whole
  balance to the owner (checks-effects-interactions). It reverts with `FundMe__NothingToWithdraw` when empty and
  `FundMe__WithdrawFailed` if the transfer fails. `nonReentrant` blocks re-entry.
- **Access control.** `onlyOwner` compares against the immutable deployer address and reverts with
  `FundMe__NotOwner` for anyone else.
- **Events.** `Funded(address indexed funder, uint256 amount, uint256 amountUsd)` and
  `Withdrawn(address indexed owner, uint256 amount)` — these feed the activity tables.

Full design notes: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

---

## Test coverage

`forge test` runs 27 tests, all passing:

| Area | Examples |
| --- | --- |
| Funding | sufficient ETH accepted, exact minimum accepted, zero value rejected |
| Minimum enforcement | $4.80 rejected, $5+ accepted, price change re-evaluates the threshold |
| USD conversion | 8-decimal feed → 18-decimal USD, linearity fuzz test |
| Contributor tracking | unique roster, repeat funder accumulates, `getFundersWithAmounts` |
| Access control | non-owner withdraw reverts (unit + fuzz over callers), owner succeeds |
| Withdrawals | balance cleared, records reset, exact ETH delivered, empty balance reverts |
| Price safety | zero, negative and stale answers revert |
| Integration | multi-round lifecycle, post-withdraw restart, HelperConfig per chain |
| Fuzz | amounts, prices, funder counts, withdrawal conservation of wei |

Details and expected output: [docs/TESTING.md](docs/TESTING.md).

---

## Frontend behaviour

- **Reads without a wallet.** A Sepolia JSON-RPC provider loads balances and events; a missing wallet never
  blocks the dashboard.
- **Network aware.** The app compares `eth_chainId` to Sepolia and offers `wallet_switchEthereumChain`, adding
  the chain when MetaMask does not know it (error `4902`).
- **Honest states.** Loading skeletons, stale-data warning banners, empty states, revert decoding and
  rejected-transaction messages. Write buttons are disabled until the wallet is connected, on Sepolia, and the
  amount is valid.
- **Real transaction flow.** `fund()` / `withdraw()` are sent through the connected signer; the UI shows the hash
  while pending, waits for the receipt, and only then reports success and refreshes chain data.
- **Theme.** Light by default, full dark palette (`#0B1220` background, `#111C30` cards, `#253550` borders,
  `#60A5FA` primary), persisted in `localStorage`.

Pages: `/` landing, `/dashboard`, `/fund`, `/contributors`, `/owner`, `/contract`.

---

## Windows notes

- Use **Git Bash** for the Foundry commands; `forge` and `cast` are native Windows binaries.
- Git Bash rewrites arguments that begin with `/`. If a native tool needs a slash-prefixed switch, prefix the
  command with `MSYS2_ARG_CONV_EXCL='*'`.
- Line endings: `.gitattributes` is not required for this project, but keep `.sh`/`.sol` LF if you add them.
- The dev server binds to `127.0.0.1` on purpose; on Windows binding `0.0.0.0` triggers a firewall prompt.
- MetaMask must be unlocked and switched to Sepolia before funding; the app offers the switch automatically.

---

## Security notes

- No private keys, mnemonics or API secrets are in this repository. `.env`, `.env.local` and `*.key` are ignored.
- The owner can withdraw the entire balance — this is the assignment's specification, not a bug. Treat the
  contract as testnet software and do not send mainnet ETH.
- The frontend only ever requests `eth_requestAccounts`, `eth_sendTransaction` (via Ethers), and chain switching.
  It never asks for a seed phrase.
- `withdraw()` follows CEI and is guarded by OpenZeppelin's `ReentrancyGuard`.

---

## Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| “Deployment required” banner | `VITE_CONTRACT_ADDRESS` is empty, malformed, or has no bytecode on Sepolia. Deploy and set it, then restart Vite. |
| Balance is `0 ETH` but Etherscan shows funds | You are reading a different address or network; check `VITE_CONTRACT_ADDRESS` and the `/contract` page. |
| Contribution reverts with “below the minimum” | The USD value is under $5 at the live price. Send more ETH or use the **Minimum** preset. |
| “The ETH/USD price feed is unavailable or stale” | The Chainlink feed has not updated within two hours, or the RPC is failing. Retry later. |
| Event tables empty with a warning | The RPC rejected the `eth_getLogs` range. Set `VITE_DEPLOY_BLOCK` to the deployment block. |
| `forge: command not found` | Add `.foundry/bin` (or `~/.foundry/bin`) to `PATH`. |
| Verification fails | Confirm the constructor arg is the Sepolia feed address and wait a minute after deployment. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). |

---

## License

MIT.
