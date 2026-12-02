import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Coins,
  RefreshCw,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { ActivityTable } from '../components/ActivityTable';
import { AddressChip } from '../components/AddressChip';
import { Alert } from '../components/Alert';
import { DeploymentNotice } from '../components/DeploymentNotice';
import { NetworkBadge } from '../components/NetworkBadge';
import { ProgressBar } from '../components/ProgressBar';
import { StatCard } from '../components/StatCard';
import { useFundMeData } from '../hooks/useFundMeData';
import { useWallet } from '../context/WalletContext';
import { buildActivity } from '../lib/activity';
import { CONTRACT_ADDRESS, FUNDING_GOAL_ETH, IS_CONTRACT_CONFIGURED, CHAIN } from '../lib/config';
import { formatEth, formatNumber, formatUsd, percent } from '../lib/format';

export function Dashboard() {
  const { data, status, error, refreshing, refresh } = useFundMeData();
  const { account, balance: walletBalance, isCorrectNetwork, connect, status: walletStatus } = useWallet();

  const loading = status === 'loading';
  const notDeployed = status === 'not-deployed';
  const balanceNumber = data ? Number(data.balance) / 1e18 : 0;
  const progress = percent(balanceNumber, FUNDING_GOAL_ETH);
  const goalWei = BigInt(Math.round(FUNDING_GOAL_ETH * 1e6)) * 10n ** 12n;
  const remaining = data && goalWei > data.balance ? goalWei - data.balance : 0n;
  const activities = data ? buildActivity(data.contributions, data.withdrawals) : [];
  const lifetimeRaised = data ? (data.eventsAvailable ? data.totalRaised : data.activeRaised) : 0n;

  return (
    <div className="container-page py-10">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">Live contract data</p>
          <h1 className="mt-1.5 text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Balances, contributors and funding amounts are read directly from the FundMe contract on {CHAIN.name}.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <NetworkBadge />
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={refreshing}
            className="btn-secondary h-9 px-3 text-xs"
            aria-label="Refresh on-chain data"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
            {refreshing ? 'Syncing' : 'Refresh'}
          </button>
        </div>
      </div>

      {notDeployed && (
        <div className="mt-8">
          <DeploymentNotice detail={error} />
        </div>
      )}

      {status === 'error' && !data && (
        <div className="mt-8">
          <Alert tone="error" title="Could not load contract data">
            {error}
            <button type="button" onClick={() => void refresh()} className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Retry
            </button>
          </Alert>
        </div>
      )}

      {status === 'error' && data && (
        <div className="mt-6">
          <Alert tone="warning" title="Showing the last successful read">
            {error}
          </Alert>
        </div>
      )}

      {!notDeployed && (
        <>
          <section className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Total ETH raised"
              value={data ? `${formatEth(lifetimeRaised, 4)} ETH` : '—'}
              hint={data?.eventsAvailable ? 'Lifetime contributions' : 'Current round (event logs unavailable)'}
              icon={Coins}
              loading={loading}
              accent
            />
            <StatCard
              label="Total contributors"
              value={data ? formatNumber(data.contributorCount, 0) : '—'}
              hint="Unique wallets in the current round"
              icon={Users}
              loading={loading}
            />
            <StatCard
              label="Minimum funding"
              value={data ? formatUsd(data.minimumUsd) : '—'}
              hint={data?.minimumEth ? `≈ ${formatEth(data.minimumEth, 6)} ETH at current price` : 'Priced by Chainlink'}
              icon={TrendingUp}
              loading={loading}
            />
            <StatCard
              label="Contract balance"
              value={data ? `${formatEth(data.balance, 4)} ETH` : '—'}
              hint={data?.ethUsdPrice ? `≈ ${formatUsd((data.balance * data.ethUsdPrice) / 10n ** 18n)}` : 'USD value unavailable'}
              icon={Wallet}
              loading={loading}
            />
          </section>

          <section className="mt-4 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
            <div className="card p-5 sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold">Funding progress</h2>
                  <p className="mt-1 text-sm text-muted">
                    Current contract balance against the {formatNumber(FUNDING_GOAL_ETH, 0)} ETH campaign target.
                  </p>
                </div>
                <span className="rounded-lg bg-subtle px-2.5 py-1 text-xs font-semibold tabular-nums text-muted">
                  {Math.round(progress)}%
                </span>
              </div>

              <div className="mt-5">
                <ProgressBar value={progress} label="Funding progress toward campaign target" />
                <div className="mt-3 flex items-center justify-between text-xs text-muted">
                  <span className="font-medium text-text">{formatEth(data?.balance ?? 0n, 4)} ETH raised</span>
                  <span>{formatNumber(FUNDING_GOAL_ETH, 0)} ETH target</span>
                </div>
              </div>

              <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-border pt-5 text-sm sm:grid-cols-4">
                <div>
                  <dt className="text-xs text-muted">ETH / USD</dt>
                  <dd className="mt-1 font-semibold tabular-nums">
                    {data?.ethUsdPrice ? formatUsd(data.ethUsdPrice) : 'Unavailable'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Active contributions</dt>
                  <dd className="mt-1 font-semibold tabular-nums">{formatEth(data?.activeRaised ?? 0n, 3)} ETH</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Remaining to target</dt>
                  <dd className="mt-1 font-semibold tabular-nums">{formatEth(remaining, 3)} ETH</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Withdrawals</dt>
                  <dd className="mt-1 font-semibold tabular-nums">{formatNumber(data?.withdrawals.length ?? 0, 0)}</dd>
                </div>
              </dl>
            </div>

            <div className="card p-5 sm:p-6">
              <h2 className="text-base font-semibold">Connected wallet</h2>
              {account ? (
                <>
                  <div className="mt-4 rounded-xl border border-border bg-subtle/60 p-4">
                    <p className="text-xs text-muted">Account</p>
                    <div className="mt-1">
                      <AddressChip address={account} lead={8} tail={6} link />
                    </div>
                    <p className="mt-4 text-xs text-muted">Wallet balance</p>
                    <p className="mt-1 text-lg font-semibold tabular-nums">
                      {walletBalance !== null ? `${formatEth(walletBalance, 4)} ETH` : 'Loading…'}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-between text-xs">
                    <span className="text-muted">Network</span>
                    {isCorrectNetwork ? (
                      <span className="inline-flex items-center gap-1.5 font-medium text-success">
                        <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" /> {CHAIN.name}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 font-medium text-warning">
                        <span className="h-1.5 w-1.5 rounded-full bg-warning" aria-hidden="true" /> Switch to {CHAIN.name}
                      </span>
                    )}
                  </div>
                  <Link to="/fund" className="btn-primary mt-5 w-full">
                    Fund the project <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </>
              ) : (
                <>
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    Connect MetaMask to see your wallet balance and contribute. Read-only data above works without a
                    wallet.
                  </p>
                  <button
                    type="button"
                    onClick={() => void connect()}
                    disabled={walletStatus === 'connecting'}
                    className="btn-primary mt-5 w-full"
                  >
                    <Wallet className="h-4 w-4" aria-hidden="true" />
                    {walletStatus === 'connecting' ? 'Connecting…' : 'Connect Wallet'}
                  </button>
                </>
              )}
            </div>
          </section>

          <section className="mt-10">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold tracking-tight">Recent transactions</h2>
                <p className="mt-1 text-sm text-muted">Funding and withdrawal events emitted by the contract.</p>
              </div>
              <Link to="/contributors" className="btn-secondary h-9 text-xs">
                View contributors <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
            <div className="card mt-4 overflow-hidden">
              <ActivityTable
                items={activities}
                limit={8}
                loading={loading}
                emptyTitle="No transactions yet"
                emptyDescription="Once a funding transaction is confirmed, it will appear here with its hash and block."
              />
            </div>
            {data && !data.eventsAvailable && (
              <p className="mt-3 text-xs text-muted">
                Event logs could not be retrieved from the RPC endpoint. Set <span className="mono">VITE_DEPLOY_BLOCK</span>{' '}
                to the deployment block to narrow the query range.
              </p>
            )}
          </section>

          {IS_CONTRACT_CONFIGURED && (
            <p className="mt-8 flex flex-wrap items-center gap-1.5 text-xs text-muted">
              Contract <AddressChip address={CONTRACT_ADDRESS} copyable={false} link lead={8} tail={6} /> on {CHAIN.name} ·
              values refresh on demand
            </p>
          )}
        </>
      )}
    </div>
  );
}
