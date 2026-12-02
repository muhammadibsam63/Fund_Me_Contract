import { useMemo, useState } from 'react';
import { Coins, ExternalLink, Search, TrendingUp, Users } from 'lucide-react';
import { Alert } from '../components/Alert';
import { DeploymentNotice } from '../components/DeploymentNotice';
import { EmptyState } from '../components/EmptyState';
import { NetworkBadge } from '../components/NetworkBadge';
import { StatCard } from '../components/StatCard';
import { TableSkeleton } from '../components/TableSkeleton';
import { useFundMeData } from '../hooks/useFundMeData';
import { CHAIN, txUrl } from '../lib/config';
import { average, formatEth, formatNumber, formatUsd, truncateAddress } from '../lib/format';

export function Contributors() {
  const { data, status, error, refreshing, refresh } = useFundMeData();
  const [query, setQuery] = useState('');

  const loading = status === 'loading';
  const notDeployed = status === 'not-deployed';

  const contributions = data?.contributions ?? [];
  const activeAmounts = useMemo(() => {
    // Contract state is the source of truth for the current roster.
    return contributions.map((entry) => entry.amount);
  }, [contributions]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return contributions;
    return contributions.filter(
      (entry) => entry.funder.toLowerCase().includes(needle) || entry.txHash.toLowerCase().includes(needle),
    );
  }, [contributions, query]);

  return (
    <div className="container-page py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">Public ledger</p>
          <h1 className="mt-1.5 text-3xl font-bold tracking-tight">Contributors</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Every wallet that has funded the contract, with its transaction hash, block number and an Etherscan link.
          </p>
        </div>
        <NetworkBadge />
      </div>

      {notDeployed && (
        <div className="mt-8">
          <DeploymentNotice detail={error} />
        </div>
      )}

      {!notDeployed && (
        <>
          <section className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Contributors"
              value={data ? formatNumber(data.contributorCount, 0) : '—'}
              hint="Unique wallets in the current round"
              icon={Users}
              loading={loading}
            />
            <StatCard
              label="Active contributions"
              value={data ? `${formatEth(data.activeRaised, 4)} ETH` : '—'}
              hint="Sum of recorded contributions"
              icon={Coins}
              loading={loading}
            />
            <StatCard
              label="Average contribution"
              value={data ? `${formatEth(average(activeAmounts), 4)} ETH` : '—'}
              hint="Across confirmed funding events"
              icon={TrendingUp}
              loading={loading}
            />
            <StatCard
              label="Lifetime raised"
              value={data ? `${formatEth(data.totalRaised, 4)} ETH` : '—'}
              hint={data?.eventsAvailable === false ? 'Event logs unavailable' : 'All confirmed contributions'}
              icon={Coins}
              loading={loading}
              accent
            />
          </section>

          {data && !data.eventsAvailable && (
            <Alert tone="warning" className="mt-5" title="Contribution events unavailable">
              The configured RPC endpoint did not return event logs. Set <span className="mono">VITE_DEPLOY_BLOCK</span> to
              the contract deployment block to narrow the query range, then refresh.
              <button type="button" onClick={() => void refresh()} className="ml-2 font-semibold text-primary">
                Retry
              </button>
            </Alert>
          )}

          <section className="mt-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold tracking-tight">Funding history</h2>
                <p className="mt-1 text-sm text-muted">
                  {data
                    ? `${formatNumber(contributions.length, 0)} funding event${contributions.length === 1 ? '' : 's'} recorded`
                    : 'Loading events…'}
                  {refreshing && <span className="ml-2 text-xs text-primary">syncing…</span>}
                </p>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Filter by wallet or transaction"
                  className="input pl-9"
                  aria-label="Filter contributions by wallet address or transaction hash"
                />
              </div>
            </div>

            <div className="card mt-4 overflow-hidden">
              {loading ? (
                <TableSkeleton rows={5} />
              ) : filtered.length === 0 ? (
                <EmptyState
                  icon={Users}
                  title={query ? 'No matching contributions' : 'No contributions yet'}
                  description={
                    query
                      ? 'No wallet or transaction hash matches that filter. Try a different search.'
                      : 'Be the first to fund this campaign. Confirmed contributions appear here automatically.'
                  }
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] border-collapse text-sm">
                    <thead>
                      <tr className="bg-subtle/60">
                        <th scope="col" className="table-head px-5 py-3">
                          #
                        </th>
                        <th scope="col" className="table-head px-5 py-3">
                          Contributor
                        </th>
                        <th scope="col" className="table-head px-5 py-3 text-right">
                          Contribution
                        </th>
                        <th scope="col" className="table-head px-5 py-3 text-right">
                          USD value
                        </th>
                        <th scope="col" className="table-head px-5 py-3">
                          Transaction
                        </th>
                        <th scope="col" className="table-head px-5 py-3 text-right">
                          Block
                        </th>
                        <th scope="col" className="table-head px-5 py-3 text-right">
                          Explorer
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map((entry, index) => (
                        <tr key={`${entry.txHash}-${index}`} className="table-row">
                          <td className="px-5 py-3.5 text-xs text-muted tabular-nums">{index + 1}</td>
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-2.5">
                              <span
                                className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-soft font-mono text-[10px] font-semibold uppercase text-primary"
                                aria-hidden="true"
                              >
                                {entry.funder.slice(2, 4)}
                              </span>
                              <div className="min-w-0">
                                <p className="mono text-text" title={entry.funder}>
                                  {truncateAddress(entry.funder, 8, 6)}
                                </p>
                                <p className="text-[11px] text-muted">{CHAIN.name}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-3.5 text-right font-semibold tabular-nums">
                            {formatEth(entry.amount, 5)} ETH
                          </td>
                          <td className="px-5 py-3.5 text-right text-muted tabular-nums">{formatUsd(entry.amountUsd)}</td>
                          <td className="px-5 py-3.5">
                            <a
                              href={txUrl(entry.txHash) ?? undefined}
                              target="_blank"
                              rel="noreferrer noopener"
                              className="inline-flex items-center gap-1.5 font-mono text-[12px] text-primary transition-colors hover:text-primary-hover"
                              title={entry.txHash}
                            >
                              {truncateAddress(entry.txHash, 8, 6)}
                              <ExternalLink className="h-3 w-3" aria-hidden="true" />
                            </a>
                          </td>
                          <td className="px-5 py-3.5 text-right text-xs text-muted tabular-nums">
                            #{formatNumber(entry.blockNumber, 0)}
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <a
                              href={txUrl(entry.txHash) ?? undefined}
                              target="_blank"
                              rel="noreferrer noopener"
                              className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1 text-[11px] font-medium text-muted transition-colors hover:bg-subtle hover:text-text"
                            >
                              View tx
                              <ExternalLink className="h-3 w-3" aria-hidden="true" />
                            </a>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <p className="mt-3 text-xs leading-relaxed text-muted">
              Funding events are immutable history. If the owner withdraws, the contract clears its contribution
              records, but these past events remain on-chain and are still listed here.
            </p>
          </section>
        </>
      )}
    </div>
  );
}
