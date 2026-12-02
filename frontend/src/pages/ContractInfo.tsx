import type { ReactNode } from 'react';
import { ExternalLink, FileCode2, Lock, Network, RefreshCw, ShieldCheck } from 'lucide-react';
import { AddressChip } from '../components/AddressChip';
import { Alert } from '../components/Alert';
import { CopyButton } from '../components/CopyButton';
import { DeploymentNotice } from '../components/DeploymentNotice';
import { NetworkBadge } from '../components/NetworkBadge';
import { useFundMeData } from '../hooks/useFundMeData';
import { CONTRACT_ADDRESS, CONTRACT_META, CHAIN, addressUrl, contractCodeUrl } from '../lib/config';
import { formatEth, formatUsd } from '../lib/format';

const INTERFACE = [
  { signature: 'fund() payable', mutability: 'payable', description: 'Contribute ETH. Reverts below the USD minimum.' },
  { signature: 'withdraw()', mutability: 'owner', description: 'Sends the full balance to the owner and resets contributions.' },
  { signature: 'getOwner() → address', mutability: 'view', description: 'Deployer address allowed to withdraw.' },
  { signature: 'getBalance() → uint256', mutability: 'view', description: 'ETH held by the contract, in wei.' },
  { signature: 'getAddressToAmountFunded(address) → uint256', mutability: 'view', description: 'Recorded contribution for one wallet.' },
  { signature: 'getFunder(uint256) → address', mutability: 'view', description: 'Funder address at an index in the roster.' },
  { signature: 'getMinimumEthAmount() → uint256', mutability: 'view', description: 'Live minimum contribution converted to wei.' },
  { signature: 'getEthUsdPrice() → uint256', mutability: 'view', description: 'Chainlink price with 18-decimal USD precision.' },
  { signature: 'getVersion() → uint256', mutability: 'pure', description: 'Contract interface version (1).' },
];

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 border-b border-border py-4 last:border-0 sm:flex-row sm:items-center sm:justify-between">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-sm font-medium text-text">{children}</dd>
    </div>
  );
}

export function ContractInfo() {
  const { data, status, error, refreshing, refresh } = useFundMeData();

  const loading = status === 'loading';
  const notDeployed = status === 'not-deployed';

  return (
    <div className="container-page py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">Transparency</p>
          <h1 className="mt-1.5 text-3xl font-bold tracking-tight">Contract information</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Deployment details for the FundMe contract that powers this interface.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <NetworkBadge />
          <button type="button" onClick={() => void refresh()} disabled={refreshing} className="btn-secondary h-9 px-3 text-xs">
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
            {refreshing ? 'Syncing' : 'Refresh'}
          </button>
        </div>
      </div>

      {notDeployed ? (
        <div className="mt-8">
          <DeploymentNotice detail={error} />
        </div>
      ) : (
        <>
          {status === 'error' && (
            <Alert tone="warning" className="mt-6" title="Some values may be stale">
              {error}
            </Alert>
          )}

          <section className="mt-7 grid gap-4 lg:grid-cols-[1.35fr_1fr]">
            <div className="card p-6">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-base font-semibold">Deployment</h2>
                <span className="badge">
                  <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {CONTRACT_META.name}.sol
                </span>
              </div>

              <dl className="mt-2">
                <Row label="Contract address">
                  <span className="inline-flex flex-wrap items-center gap-1.5">
                    <span className="mono break-all">{CONTRACT_ADDRESS}</span>
                    <CopyButton value={CONTRACT_ADDRESS} />
                  </span>
                </Row>
                <Row label="Network">
                  <span className="inline-flex items-center gap-1.5">
                    <Network className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                    {CHAIN.name}
                  </span>
                </Row>
                <Row label="Chain ID">
                  <span className="mono">{CHAIN.chainId}</span>
                </Row>
                <Row label="Solidity version">
                  <span className="mono">{CONTRACT_META.solidityVersion}</span>
                </Row>
                <Row label="Minimum funding">
                  <span>
                    {loading || !data ? '…' : `${formatUsd(data.minimumUsd)} USD`}
                    {data?.minimumEth ? (
                      <span className="ml-2 text-xs font-normal text-muted">≈ {formatEth(data.minimumEth, 6)} ETH</span>
                    ) : null}
                  </span>
                </Row>
                <Row label="Contract balance">
                  <span className="tabular-nums">{loading || !data ? '…' : `${formatEth(data.balance, 5)} ETH`}</span>
                </Row>
                <Row label="Owner">
                  {loading || !data ? (
                    '…'
                  ) : (
                    <AddressChip address={data.owner} lead={8} tail={6} link />
                  )}
                </Row>
                <Row label="ETH/USD price feed">
                  {loading || !data ? (
                    '…'
                  ) : (
                    <span className="inline-flex flex-wrap items-center gap-1.5">
                      <span className="mono break-all">{data.priceFeed}</span>
                      <a
                        href={addressUrl(data.priceFeed) ?? undefined}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="inline-flex items-center rounded-lg px-1.5 py-1 text-muted transition-colors hover:bg-subtle hover:text-text"
                        aria-label="View price feed on Etherscan"
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </span>
                  )}
                </Row>
              </dl>
            </div>

            <div className="space-y-4">
              <div className="card p-6">
                <h2 className="text-base font-semibold">Source verification</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  The deployment command uses Foundry&apos;s <span className="mono">--verify</span> flag, which submits
                  the Solidity source to Etherscan. This app cannot read verification status, so confirm it on the
                  contract page.
                </p>
                <a
                  href={contractCodeUrl(CONTRACT_ADDRESS) ?? undefined}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="btn-primary mt-4 w-full"
                >
                  <FileCode2 className="h-4 w-4" aria-hidden="true" />
                  View contract in explorer
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <a
                    href={addressUrl(CONTRACT_ADDRESS) ?? undefined}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="rounded-lg border border-border px-2.5 py-2 text-center font-medium text-muted transition-colors hover:bg-subtle hover:text-text"
                  >
                    Address page
                  </a>
                  <a
                    href={addressUrl(CONTRACT_ADDRESS) ? `${addressUrl(CONTRACT_ADDRESS)}#events` : undefined}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="rounded-lg border border-border px-2.5 py-2 text-center font-medium text-muted transition-colors hover:bg-subtle hover:text-text"
                  >
                    Event log
                  </a>
                </div>
              </div>

              <div className="card p-6">
                <h2 className="flex items-center gap-2 text-base font-semibold">
                  <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                  Security model
                </h2>
                <ul className="mt-3 space-y-2.5 text-sm text-muted">
                  <li className="flex gap-2">
                    <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                    Withdrawals are owner-only and protected by OpenZeppelin&apos;s reentrancy guard.
                  </li>
                  <li className="flex gap-2">
                    <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                    USD minimums use a Chainlink aggregator; stale or non-positive answers revert.
                  </li>
                  <li className="flex gap-2">
                    <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                    No upgrade proxy and no admin keys beyond the owner address.
                  </li>
                </ul>
                <p className="mt-3 border-t border-border pt-3 text-xs leading-relaxed text-muted">
                  This is testnet software. {CHAIN.name} ETH carries no real value.
                </p>
              </div>
            </div>
          </section>

          <section className="mt-10">
            <h2 className="text-lg font-semibold tracking-tight">Contract interface</h2>
            <p className="mt-1 text-sm text-muted">Public functions exposed by FundMe and used by this dashboard.</p>
            <div className="card mt-4 overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-sm">
                <thead>
                  <tr className="bg-subtle/60">
                    <th scope="col" className="table-head px-5 py-3">
                      Function
                    </th>
                    <th scope="col" className="table-head px-5 py-3">
                      Type
                    </th>
                    <th scope="col" className="table-head px-5 py-3">
                      Description
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {INTERFACE.map((entry) => (
                    <tr key={entry.signature} className="table-row">
                      <td className="mono px-5 py-3.5 text-text">{entry.signature}</td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            entry.mutability === 'owner'
                              ? 'bg-warning-soft text-warning'
                              : entry.mutability === 'payable'
                                ? 'bg-primary-soft text-primary'
                                : 'bg-subtle text-muted'
                          }`}
                        >
                          {entry.mutability}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-muted">{entry.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs text-muted">
              Events: <span className="mono">Funded(funder, amount, amountUsd)</span> and{' '}
              <span className="mono">Withdrawn(owner, amount)</span>. Every emitted event is visible on the contract&apos;s
              Etherscan event log.
            </p>
          </section>
        </>
      )}
    </div>
  );
}
