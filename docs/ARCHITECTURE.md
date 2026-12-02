# Architecture

FundFlow is split into three layers with a strict direction of dependency:

```
Solidity contract (source of truth)
        ▲                        │
        │ reads/writes           │ events
        │                        ▼
Frontend data layer (ethers v6) ──► React pages (presentation)
```

The UI has no database and no mock layer. Every number either comes from a contract call, a decoded event, or the
connected wallet's own balance.

---

## 1. Contract

`contracts/FundMe.sol`

### State

| Item | Type | Purpose |
| --- | --- | --- |
| `i_priceFeed` | `AggregatorV3Interface` (immutable) | Chainlink ETH/USD aggregator |
| `i_owner` | `address` (immutable) | Deployer; only address allowed to withdraw |
| `s_funders` | `address[]` | Unique contributor roster for the current round |
| `s_addressToAmountFunded` | `mapping(address => uint256)` | Recorded wei per funder |

### Invariants

1. `addressToAmountFunded(f) > 0` **iff** `f` is present in `s_funders`.
2. The roster contains no duplicates: a funder is pushed only when their recorded amount was previously zero.
3. `address(this).balance` equals the sum of all recorded contributions minus withdrawals (withdrawals zero the
   records and transfer the entire balance).
4. `withdraw()` is unreachable for any caller other than `i_owner`.

### `fund()` flow

```
require msg.value > 0
  → getEthUsdPrice(): latestRoundData()
        answer > 0, updatedAt > 0, answeredInRound > 0,
        block.timestamp - updatedAt <= 2 hours
        price18 = answer * 10^(18 - decimals)
  → usd = msg.value * price18 / 1e18
  → revert FundMe__InsufficientFunds(usd, 5e18) if usd < MINIMUM_USD
  → push funder if first time
  → accumulate contribution
  → emit Funded(funder, msg.value, usd)
```

The price feed is read on every funding call. No price is cached and no ETH amount is hardcoded.

### `withdraw()` flow (checks → effects → interactions)

```
onlyOwner
nonReentrant
  → balance = address(this).balance; revert if 0
  → for each funder: s_addressToAmountFunded[funder] = 0
  → delete s_funders
  → (success,) = owner.call{value: balance}("")
  → revert FundMe__WithdrawFailed if !success
  → emit Withdrawn(owner, balance)
```

Effects happen before the external call, so a malicious owner contract cannot re-enter with stale accounting;
the `nonReentrant` modifier is a second layer.

### Errors and events

Custom errors keep reverts cheap and machine-readable, which lets the frontend map failures to human copy:

| Error | Trigger |
| --- | --- |
| `FundMe__NotOwner` | `withdraw()` from a non-owner |
| `FundMe__InsufficientFunds(sentUsd, minimumUsd)` | Contribution below $5 at the current price |
| `FundMe__InvalidPriceFeed` | Zero/negative/stale/incomplete Chainlink answer |
| `FundMe__NothingToWithdraw` | `withdraw()` with an empty balance |
| `FundMe__WithdrawFailed` | ETH transfer to the owner failed |
| `FundMe__ZeroAddress` | Constructor called with `address(0)` |
| `ReentrancyGuardReentrantCall` | Re-entered `withdraw()` |

Events: `Funded(address indexed funder, uint256 amount, uint256 amountUsd)` and
`Withdrawn(address indexed owner, uint256 amount)`.

### Deployment configuration

`HelperConfig` resolves the feed by chain ID:

- `11155111` (Sepolia) → live Chainlink ETH/USD.
- `31337` (Anvil) → deploys `MockV3Aggregator(8, 3000e8)` and broadcasts it.
- anything else → `HelperConfig__UnsupportedChain(chainId)`.

`DeployFundMe` is a thin script: resolve config, `new FundMe(feed)`, log address/owner/feed.

---

## 2. Frontend data layer

```
frontend/src/
├── lib/
│   ├── abi.ts            # ABI generated with `forge inspect FundMe abi`
│   ├── config.ts         # chain constants, env, explorer helpers
│   ├── contracts.ts      # read provider/contract, signer-bound contract
│   ├── errors.ts         # revert decoding + wallet error copy
│   ├── format.ts         # ETH/USD/address formatting
│   └── activity.ts       # merges Funded + Withdrawn events into one feed
├── context/
│   ├── WalletContext.tsx # MetaMask accounts, chain, balance, connect/switch
│   └── ThemeContext.tsx  # light/dark with localStorage persistence
└── hooks/
    └── useFundMeData.ts  # contract snapshot + event history
```

### Read path

`getReadProvider()` is a single `JsonRpcProvider` for Sepolia, configured with `staticNetwork` so it never
probes the chain ID on each call. `useFundMeData` then:

1. Calls `getCode(address)`; if `0x`, the status becomes `not-deployed` (no reads, no placeholder values).
2. Reads `getOwner`, `getPriceFeed`, `getBalance`, `getMinimumUsd`, `getFundersCount`,
   `getFundersWithAmounts` in parallel.
3. Reads `getEthUsdPrice` / `getMinimumEthAmount` in guarded `try` blocks — a stale feed makes the USD minimum
   unreliable but must not blank the whole dashboard.
4. Queries `Funded` and `Withdrawn` logs from `VITE_DEPLOY_BLOCK` and maps them to typed records with hash and
   block number. If the RPC refuses the range, `eventsAvailable` is false and the UI states that events could not
   be loaded while on-chain totals remain accurate.
5. Discards stale responses with a request counter so unmounted pages never overwrite newer state.

`totalRaised` is the sum of `Funded` events (lifetime); `activeRaised` is the sum of current contract records.
After a withdrawal, records and roster are cleared on-chain but historical events remain — the UI explains both
numbers instead of conflating them.

### Write path

`getWriteContract()` builds a `BrowserProvider` from `window.ethereum`, obtains the signer and attaches it to
the ABI. `fund()` sends `{ value }`; `withdraw()` takes no arguments. Both flows:

1. Validate preconditions (account, Sepolia, amount, balance, minimum).
2. Send the transaction and immediately surface the hash with an Etherscan link.
3. Await the receipt and check `receipt.status === 1`.
4. Only on success show a success panel and refresh contract data + wallet balance.
5. On failure decode the custom error (via `interface.parseError`) or map ethers/wallet codes to readable copy.

### Wallet path

`WalletContext` listens to `accountsChanged` and `chainChanged`, silently rehydrates an already-authorized
account with `eth_accounts` (no popup), and refreshes the native balance through the read provider. Network
switching uses `wallet_switchEthereumChain`, falling back to `wallet_addEthereumChain` when MetaMask returns
`4902`.

---

## 3. UI layer

| Route | Page | Data needs |
| --- | --- | --- |
| `/` | Landing | snapshot + recent events |
| `/dashboard` | Dashboard | snapshot + events |
| `/fund` | Fund | snapshot + wallet + gas estimate |
| `/contributors` | Contributors | snapshot + `Funded` events |
| `/owner` | Owner console | snapshot + ownership check + `Withdrawn` events |
| `/contract` | Contract info | snapshot + env config |

Owner protection is enforced at two levels: the page compares the connected address to `getOwner()`, and the
contract independently reverts `withdraw()` for anyone else. Hiding buttons is a UX measure, not the security
boundary.

---

## 4. Failure modes and how they are communicated

| Failure | UI behaviour |
| --- | --- |
| No contract configured / no bytecode | Deployment-required panel with the exact deploy command |
| RPC unreachable | Error alert with retry; last successful snapshot is kept and labelled stale |
| Chainlink feed stale | USD values show “Unavailable”; funding is blocked with an explanatory message |
| Wallet rejects request | “You rejected the request in your wallet.” |
| Wrong network | Amber switch prompt in nav, dashboard, fund and owner pages |
| `eth_getLogs` range rejected | `eventsAvailable: false` + explicit note; totals still read from contract |
| Reverted transaction | Decoded custom error message, no fake success state |
| Empty contract balance | Withdraw button disabled and labelled “Nothing to withdraw” |

---

## 5. Deliberate limitations

- Sepolia only. The frontend hardcodes the network; local Anvil testing is done through Foundry/`cast`.
- No backend, indexer or database. Event history is fetched on demand from the RPC.
- The funding goal (`VITE_FUNDING_GOAL_ETH`) is a presentation target, not a contract constraint; it is labelled
  as a campaign target and never implied to be on-chain.
- Verification status is not inferred by the app; it links to Etherscan instead.
