import { motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  Blocks,
  Coins,
  ExternalLink,
  Lock,
  ShieldCheck,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ActivityTable } from '../components/ActivityTable';
import { DeploymentNotice } from '../components/DeploymentNotice';
import { NetworkBadge } from '../components/NetworkBadge';
import { ProgressBar } from '../components/ProgressBar';
import { SectionHeading } from '../components/SectionHeading';
import { StatCard } from '../components/StatCard';
import { useFundMeData } from '../hooks/useFundMeData';
import { buildActivity } from '../lib/activity';
import { CHAIN, HAS_EXPLORER, IS_CONTRACT_CONFIGURED, FUNDING_GOAL_ETH } from '../lib/config';
import { formatEth, formatNumber, formatUsd, percent } from '../lib/format';

const STEPS = [
  {
    icon: Wallet,
    title: 'Connect your wallet',
    body: `Authorize MetaMask on ${CHAIN.name}. FundFlow never asks for an email, seed phrase or private key.`,
  },
  {
    icon: Coins,
    title: 'Contribute ETH',
    body: 'Pick an amount. The contract converts it to USD using the live Chainlink ETH/USD feed and enforces the $5 minimum.',
  },
  {
    icon: Blocks,
    title: 'Verify on-chain',
    body: `Every contribution emits an event with a transaction hash and block number you can open in a block explorer.`,
  },
];

const PRINCIPLES = [
  {
    icon: TrendingUp,
    title: 'Priced in dollars, settled in ETH',
    body: 'The minimum is $5.00 of value, not a fixed ETH amount. Funding reverts if the live price feed is stale or unavailable.',
  },
  {
    icon: Lock,
    title: 'Owner-only withdrawals',
    body: 'Withdrawals are restricted to the deployer and follow checks-effects-interactions with a reentrancy guard.',
  },
  {
    icon: ShieldCheck,
    title: 'Nothing hidden',
    body: 'Balances, contributors and withdrawals are read directly from the contract. No mock data, no simulated receipts.',
  },
];

export function Landing() {
  const { data, status, error, refreshing } = useFundMeData();

  const loading = status === 'loading';
  const notDeployed = status === 'not-deployed';
  const balanceNumber = data ? Number(data.balance) / 1e18 : 0;
  const balanceUsd = data && data.ethUsdPrice ? (data.balance * data.ethUsdPrice) / 10n ** 18n : null;
  const progress = percent(balanceNumber, FUNDING_GOAL_ETH);
  const activities = data ? buildActivity(data.contributions, data.withdrawals) : [];

  return (
    <div>
      {/* ---------------------------------------------------------------- hero */}
      <section className="relative overflow-hidden border-b border-border bg-subtle">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-70" aria-hidden="true" />
        <div
          className="pointer-events-none absolute -top-40 right-[-10%] h-[420px] w-[620px] rounded-full bg-primary/10 blur-3xl"
          aria-hidden="true"
        />
        <div className="container-page relative grid items-center gap-12 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: 'easeOut' }}>
            <div className="flex flex-wrap items-center gap-2">
              <span className="badge border-primary/20 bg-surface text-primary">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
                On-chain crowdfunding
              </span>
              <NetworkBadge className="bg-surface" />
            </div>

            <h1 className="mt-6 text-[40px] font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-[56px]">
              Power Ideas.
              <br />
              <span className="text-primary">Fund the Future.</span>
            </h1>

            <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-muted sm:text-base">
              FundFlow is a transparent crowdfunding contract on {CHAIN.name}. Contribute ETH, watch the balance update
              on-chain in real time, and verify every transaction in a block explorer — no intermediaries, no hidden
              ledgers.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/fund" className="btn-primary h-11 px-5">
                Fund the project
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link to="/dashboard" className="btn-secondary h-11 px-5">
                View live dashboard
              </Link>
            </div>

            <dl className="mt-9 flex flex-wrap gap-x-8 gap-y-3 border-t border-border/80 pt-5 text-xs text-muted">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                <dt className="sr-only">Security</dt>
                <dd>Reentrancy-guarded withdrawals</dd>
              </div>
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-primary" aria-hidden="true" />
                <dt className="sr-only">Pricing</dt>
                <dd>Chainlink ETH/USD pricing</dd>
              </div>
              <div className="flex items-center gap-2">
                <Blocks className="h-4 w-4 text-primary" aria-hidden="true" />
                <dt className="sr-only">Network</dt>
                <dd>{CHAIN.name} network</dd>
              </div>
            </dl>
          </motion.div>

          {/* live campaign card */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1, ease: 'easeOut' }}
            className="relative"
          >
            <div className="card p-6 sm:p-7">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold">Campaign balance</p>
                <span className="badge bg-subtle">Live contract data</span>
              </div>

              {notDeployed ? (
                <div className="mt-6 rounded-xl border border-dashed border-border bg-subtle/60 p-5 text-sm">
                  <p className="font-semibold">Awaiting deployment</p>
                  <p className="mt-1 text-muted">
                    This build has no contract address yet, so there is no balance to show.
                  </p>
                  <Link to="/contract" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary">
                    Deployment details <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              ) : (
                <>
                  <div className="mt-5">
                    {loading || !data ? (
                      <>
                        <div className="skeleton h-11 w-44" />
                        <div className="skeleton mt-3 h-4 w-28" />
                      </>
                    ) : (
                      <>
                        <p className="text-[42px] font-bold leading-none tracking-tight tabular-nums">
                          {formatEth(data.balance, 4)}
                          <span className="ml-2 text-lg font-semibold text-muted">ETH</span>
                        </p>
                        <p className="mt-2 text-sm text-muted">
                          {balanceUsd !== null ? `≈ ${formatUsd(balanceUsd)} at the current ETH price` : 'USD value unavailable'}
                        </p>
                      </>
                    )}
                  </div>

                  <div className="mt-6">
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <span className="font-medium text-muted">Progress to {formatNumber(FUNDING_GOAL_ETH, 0)} ETH target</span>
                      <span className="font-semibold tabular-nums text-text">{Math.round(progress)}%</span>
                    </div>
                    <ProgressBar value={progress} label="Funding progress" />
                  </div>

                  <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-border pt-5 text-sm">
                    <div>
                      <dt className="text-xs text-muted">Contributors</dt>
                      <dd className="mt-0.5 font-semibold tabular-nums">
                        {data ? formatNumber(data.contributorCount, 0) : '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted">Minimum contribution</dt>
                      <dd className="mt-0.5 font-semibold tabular-nums">
                        {data ? formatUsd(data.minimumUsd) : '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted">ETH / USD</dt>
                      <dd className="mt-0.5 font-semibold tabular-nums">
                        {data?.ethUsdPrice ? formatUsd(data.ethUsdPrice) : 'unavailable'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted">Network</dt>
                      <dd className="mt-0.5 font-semibold">{CHAIN.name}</dd>
                    </div>
                  </dl>

                  <Link
                    to="/dashboard"
                    className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-subtle px-4 py-2.5 text-sm font-semibold text-text transition-colors hover:bg-primary-soft"
                  >
                    Open dashboard
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </>
              )}
            </div>

            <div className="mt-3 flex items-center justify-center gap-2 text-xs text-muted">
              <span className={`h-1.5 w-1.5 rounded-full ${refreshing ? 'bg-primary' : 'bg-success'}`} aria-hidden="true" />
              {refreshing ? `Syncing with ${CHAIN.name}…` : 'Values read from the deployed contract'}
            </div>
          </motion.div>
        </div>
      </section>

      <div className="container-page">
        {notDeployed && (
          <div className="pt-10">
            <DeploymentNotice detail={error} />
          </div>
        )}

        {/* ------------------------------------------------------------- stats */}
        <section className="grid gap-4 pt-10 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Total ETH raised"
            value={data ? `${formatEth(data.totalRaised, 4)} ETH` : '—'}
            hint={data?.eventsAvailable ? 'Lifetime confirmed contributions' : 'Contribution events unavailable'}
            icon={Coins}
            loading={loading}
            accent
          />
          <StatCard
            label="Contributors"
            value={data ? formatNumber(data.contributorCount, 0) : '—'}
            hint={data ? `${formatEth(data.activeRaised, 3)} ETH active balance` : 'Unique funder wallets'}
            icon={Users}
            loading={loading}
          />
          <StatCard
            label="Minimum contribution"
            value={data ? formatUsd(data.minimumUsd) : '—'}
            hint={data?.minimumEth ? `≈ ${formatEth(data.minimumEth, 6)} ETH right now` : 'Priced live via Chainlink'}
            icon={TrendingUp}
            loading={loading}
          />
          <StatCard
            label="Contract balance"
            value={data ? `${formatEth(data.balance, 4)} ETH` : '—'}
            hint="Held transparently by the contract"
            icon={Wallet}
            loading={loading}
          />
        </section>

        {/* -------------------------------------------------------- how it works */}
        <motion.section
          className="pt-20"
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.4 }}
        >
          <SectionHeading
            eyebrow="How Fund Me works"
            title="Three steps from wallet to on-chain receipt"
            description="The contract is the escrow. FundFlow only reads and writes to it through your own wallet."
          />
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <div key={step.title} className="card p-6">
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                    <step.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-xs font-medium text-muted">0{index + 1}</span>
                </div>
                <h3 className="mt-4 text-base font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{step.body}</p>
              </div>
            ))}
          </div>
        </motion.section>

        {/* ------------------------------------------------------ contributions */}
        <section className="pt-20">
          <SectionHeading
            eyebrow="Recent contributions"
            title="Every contribution is public"
            description={
              data?.eventsAvailable === false
                ? 'The RPC endpoint could not return event logs for this range. On-chain totals above are still read directly from the contract.'
                : `Newest confirmed funding transactions from ${CHAIN.name}, including hashes and block numbers.`
            }
            action={
              <Link to="/contributors" className="btn-secondary h-10">
                All contributors
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            }
          />
          <div className="card mt-6 overflow-hidden">
            <ActivityTable
              items={activities}
              limit={5}
              loading={loading}
              compact
              emptyTitle={notDeployed ? 'Deployment required' : 'Be the first contributor'}
              emptyDescription={
                notDeployed
                  ? 'Deploy FundMe and configure VITE_CONTRACT_ADDRESS to load on-chain activity.'
                  : 'Contributions appear here as soon as the first funding transaction is confirmed.'
              }
            />
          </div>
        </section>

        {/* --------------------------------------------------------- principles */}
        <motion.section
          className="pt-20"
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.4 }}
        >
          <SectionHeading
            eyebrow="Why FundFlow"
            title="A funding page you can audit, not just read"
            description="The interface is a window into the contract. Every number has an on-chain source."
          />
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {PRINCIPLES.map((principle) => (
              <div key={principle.title} className="card p-6">
                <principle.icon className="h-5 w-5 text-primary" aria-hidden="true" />
                <h3 className="mt-3 text-base font-semibold">{principle.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{principle.body}</p>
              </div>
            ))}
          </div>
        </motion.section>

        {/* ---------------------------------------------------------------- cta */}
        <section className="pt-20">
          <div className="relative overflow-hidden rounded-3xl bg-primary px-6 py-12 text-on-primary sm:px-12">
            <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border border-white/15" aria-hidden="true" />
            <div className="pointer-events-none absolute -bottom-24 right-24 h-56 w-56 rounded-full border border-white/10" aria-hidden="true" />
            <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div className="max-w-xl">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] opacity-80">Join the campaign</p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                  Fund ideas with a receipt anyone can verify.
                </h2>
                <p className="mt-2 text-sm leading-relaxed opacity-85">
                  Contribute from {IS_CONTRACT_CONFIGURED ? CHAIN.name : 'your wallet'} and follow the balance update
                  the moment your block is mined.
                </p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Link
                  to="/fund"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-surface px-5 text-sm font-semibold text-primary shadow-sm transition-opacity hover:opacity-90"
                >
                  Start funding
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                {HAS_EXPLORER && (
                  <a
                    href={CHAIN.explorer}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-white/30 px-5 text-sm font-semibold text-current transition-colors hover:bg-white/10"
                  >
                    {CHAIN.name} explorer
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
