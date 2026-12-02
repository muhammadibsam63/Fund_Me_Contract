# Testing

## Running the suite

```bash
export PATH="$PWD/.foundry/bin:$PATH"
forge build
forge test
```

Expected summary:

```
Ran 3 tests for test/FundMeIntegration.t.sol:FundMeIntegrationTest
Suite result: ok. 3 passed; 0 failed; 0 skipped

Ran 19 tests for test/FundMe.t.sol:FundMeTest
Suite result: ok. 19 passed; 0 failed; 0 skipped

Ran 5 tests for test/FundMeFuzz.t.sol:FundMeFuzzTest
Suite result: ok. 5 passed; 0 failed; 0 skipped

Ran 3 test suites: 27 tests passed, 0 failed, 0 skipped
```

Useful variants:

```bash
forge test -vvv                      # traces
forge test --match-test testFuzz     # fuzz only
forge test --gas-report              # gas per function
forge test --fuzz-runs 2000          # deeper fuzzing
forge fmt --check                    # formatting
```

The default fuzz configuration runs 256 cases per fuzz test, so each run executes ~1,000+ random scenarios across
the four fuzz tests.

---

## Local environment

`setUp` deploys `MockV3Aggregator(8, 3000e8)` — a Chainlink-compatible feed at $3,000 with 8 decimals — and a
`FundMe` owned by a fixed owner address. Test accounts are funded with `vm.deal`. No fork or RPC is required.

Key amounts at the mock price:

| Amount | USD value | Result |
| --- | --- | --- |
| `0.0016 ETH` | $4.80 | reverts |
| `0.001666666666666667 ETH` | ≈ $5.00 | accepted (exact-minimum test) |
| `0.01 ETH` | $30.00 | accepted, emitted |

---

## Unit and access-control tests (`test/FundMe.t.sol`, 19)

| Test | Assertion |
| --- | --- |
| `test_InitialState` | owner, version 1, balance 0, roster empty, $5 minimum, feed wired, price = $3,000 |
| `test_RevertWhen_PriceFeedIsZeroAddress` | constructor rejects `address(0)` |
| `test_Fund_SingleContribution` | event args, balance, roster, mapping and USD value |
| `test_RevertWhen_ContributionBelowMinimum` | exact custom-error payload `(4.8e18, 5e18)` |
| `test_RevertWhen_ZeroValueSent` | zero-value funding reverts |
| `test_Fund_ExactlyMinimumUsdIsAccepted` | boundary value passes and clears the USD minimum |
| `test_MultipleFundersAreTracked` | two wallets, ordering, `getFunders()` |
| `test_RepeatFunderIsRecordedOnce` | roster stays unique, amount accumulates |
| `test_GetFundersWithAmounts` | snapshot struct matches both contributions |
| `test_UsdConversionFollowsPriceFeed` | price update changes price, USD value and minimum ETH |
| `test_RevertWhen_PriceFeedAnswerIsZeroOrNegative` | zero and negative answers revert |
| `test_RevertWhen_PriceFeedIsStale` | > 2 hours old reverts |
| `test_Fund_SucceedsWithFreshPriceAfterStalenessBoundary` | fresh answer at the boundary passes |
| `test_RevertWhen_NonOwnerWithdraws` | `FundMe__NotOwner` |
| `test_RevertWhen_WithdrawingEmptyBalance` | `FundMe__NothingToWithdraw` |
| `test_OwnerWithdrawTransfersBalanceAndResetsState` | event, exact ETH to owner, roster/mapping cleared |
| `test_FundingAfterWithdrawStartsFreshRoster` | campaign can restart |
| `test_RevertWhen_EthIsSentDirectly` | no `receive()`/fallback, raw sends fail |
| `test_WithdrawRestoresFullBalanceWithManyFunders` | 10 funders, full balance delivered |

## Fuzz tests (`test/FundMeFuzz.t.sol`, 5 × 256 runs)

| Test | Property |
| --- | --- |
| `testFuzz_FundAcceptsAnyValueAboveMinimum` | any amount ≥ live minimum records exactly and clears the USD threshold |
| `testFuzz_AnyValueBelowMinimumReverts` | any amount below the minimum reverts with the matching USD values |
| `testFuzz_UsdConversionIsLinear` | conversion equals `amount × price / 1e8` for prices $0.01–$100k |
| `testFuzz_WithdrawReturnsEveryWeiToOwner` | 1–8 funders; owner receives the exact sum, balance and roster go to zero |
| `testFuzz_NonOwnerCanNeverWithdraw` | every caller except the owner reverts |

## Integration tests (`test/FundMeIntegration.t.sol`, 3)

| Test | Scenario |
| --- | --- |
| `test_FullCrowdfundingLifecycle` | 3 funders → price drop rejects $4 → existing funder adds $6 → roster stays unique → withdraw clears → restart |
| `test_HelperConfigProvidesSepoliaFeed` | chain ID 11155111 maps to the official Sepolia ETH/USD feed |
| `test_HelperConfigDeploysMockOnLocalChain` | chain ID 31337 deploys a working 8-decimal mock usable by FundMe |

---

## What is not covered by automated tests

- MetaMask interaction (account prompts, chain switching) — browser-only behaviour.
- Live Sepolia deployment and Etherscan verification — require funded credentials; see
  [DEPLOYMENT.md](DEPLOYMENT.md).
- Frontend rendering — verified via `tsc --noEmit` and `vite build` rather than a component test suite.
