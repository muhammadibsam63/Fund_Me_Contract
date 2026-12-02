import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Coins, ExternalLink, Lock, Loader2, ShieldCheck, Users, Wallet } from 'lucide-react';
import { ActivityTable } from '../components/ActivityTable';
import { AddressChip } from '../components/AddressChip';
import { Alert } from '../components/Alert';
import { DeploymentNotice } from '../components/DeploymentNotice';
import { EmptyState } from '../components/EmptyState';
import { NetworkBadge } from '../components/NetworkBadge';
import { StatCard } from '../components/StatCard';
import { useFundMeData } from '../hooks/useFundMeData';
import { useWallet } from '../context/WalletContext';
import { getReadContract, getWriteContract } from '../lib/contracts';
import { describeError } from '../lib/errors';
import { CHAIN, txUrl } from '../lib/config';
import { formatEth, formatNumber, formatUsd } from '../lib/format';
import type { ActivityItem } from '../lib/activity';

type TxStatus = 'idle' | 'pending' | 'success' | 'error';

export function Owner() {
  const { data, status, error, refreshing, refresh } = useFundMeData();
  const { account, connect, status: walletStatus, isCorrectNetwork, switchNetwork } = useWallet();

  const [confirming, setConfirming] = useState(false);
  const [txStatus, setTxStatus] = useState<TxStatus>('idle');
  const [txHash, setTxHash] = useState<string | null>(null);
  const [txError, setTxError] = useState<string | null>(null);

  const loading = status === 'loading';
  const notDeployed = status === 'not-deployed';
  const isOwner = Boolean(account && data && account.toLowerCase() === data.owner.toLowerCase());
  const hasBalance = Boolean(data && data.balance > 0n);

  const withdrawalActivity: ActivityItem[] = (data?.withdrawals ?? []).map((entry, index) => ({
    id: `withdraw-${entry.txHash}-${index}`,
    kind: 'withdraw',
    address: entry.owner,
    amount: entry.amount,
    txHash: entry.txHash,
    blockNumber: entry.blockNumber,
  }));

  const handleWithdraw = async () => {
    setTxStatus('pending');
    setTxError(null);
    setTxHash(null);

    try {
      const contract = await getWriteContract();
      const tx = await contract.withdraw();
      setTxHash(tx.hash);

      const receipt = await tx.wait();
      if (!receipt || receipt.status !== 1) {
        throw new Error('The withdrawal transaction reverted.');
      }

      setTxStatus('success');
      setConfirming(false);
      await refresh();
    } catch (caught) {
      setTxStatus('error');
      setTxError(describeError(caught, getReadContract()));
    }
  };

  return (
    <div className="container-page py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">Restricted</p>
          <h1 className="mt-1.5 text-3xl font-bold tracking-tight">Owner console</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Contract administration. Access is verified against the owner address stored in the FundMe contract — not
            against a local flag.
          </p>
        </div>
        <NetworkBadge />
      </div>

      {notDeployed && (
        <div className="mt-8">
          <DeploymentNotice detail={error} />
        </div>
      )}

      {!notDeployed && loading && !data && (
        <div className="card mt-8 p-8">
          <div className="skeleton h-6 w-52" />
          <div className="skeleton mt-3 h-4 w-80" />
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            <div className="skeleton h-24" />
            <div className="skeleton h-24" />
            <div className="skeleton h-24" />
          </div>
        </div>
      )}

      {!notDeployed && status === 'error' && !data && (
        <Alert tone="error" className="mt-8" title="Could not verify contract ownership">
          {error}
        </Alert>
      )}

      {!notDeployed && data && !account && (
        <div className="card mt-8 p-8">
          <div className="flex items-start gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <Wallet className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-lg font-bold">Connect a wallet to verify access</h2>
              <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted">
                Owner functions are restricted to the deployer address. Connect the wallet you deployed with and this
                page will verify it against the contract.
              </p>
              <button
                type="button"
                onClick={() => void connect()}
                disabled={walletStatus === 'connecting'}
                className="btn-primary mt-5"
              >
                <Wallet className="h-4 w-4" aria-hidden="true" />
                {walletStatus === 'connecting' ? 'Connecting…' : 'Connect Wallet'}
              </button>
            </div>
          </div>
        </div>
      )}

      {!notDeployed && data && account && !isOwner && (
        <div className="card mt-8 p-8">
          <div className="flex items-start gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-warning-soft text-warning">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="text-lg font-bold">Owner access only</h2>
              <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted">
                This wallet is not the contract owner, so withdrawal controls are hidden. The contract itself would
                reject a <span className="mono">withdraw()</span> call from this address.
              </p>
              <dl className="mt-5 max-w-lg space-y-3 rounded-xl border border-border bg-subtle/60 p-4 text-sm">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                  <dt className="text-muted">Connected wallet</dt>
                  <dd>
                    <AddressChip address={account} lead={8} tail={6} />
                  </dd>
                </div>
                <div className="flex flex-col gap-1 border-t border-border pt-3 sm:flex-row sm:items-center sm:justify-between">
                  <dt className="text-muted">Contract owner</dt>
                  <dd>
                    <AddressChip address={data.owner} lead={8} tail={6} link />
                  </dd>
                </div>
              </dl>
              <p className="mt-4 text-xs text-muted">
                Switch to the deployer account in MetaMask if you should have access.
              </p>
            </div>
          </div>
        </div>
      )}

      {!notDeployed && data && isOwner && (
        <>
          <Alert tone="success" className="mt-6" title="Owner verified">
            <span className="flex flex-wrap items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Signed in as the contract owner <AddressChip address={data.owner} lead={6} tail={4} copyable={false} />
            </span>
          </Alert>

          <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Contract balance"
              value={`${formatEth(data.balance, 4)} ETH`}
              hint={data.ethUsdPrice ? `≈ ${formatUsd((data.balance * data.ethUsdPrice) / 10n ** 18n)}` : 'Held by the contract'}
              icon={Wallet}
              accent
            />
            <StatCard
              label="Total raised"
              value={`${formatEth(data.totalRaised, 4)} ETH`}
              hint="Lifetime contributions"
              icon={Coins}
            />
            <StatCard
              label="Contributors"
              value={formatNumber(data.contributorCount, 0)}
              hint={`${formatEth(data.activeRaised, 3)} ETH currently recorded`}
              icon={Users}
            />
            <StatCard
              label="Withdrawals"
              value={formatNumber(data.withdrawals.length, 0)}
              hint="Confirmed withdrawal events"
              icon={ExternalLink}
            />
          </section>

          <section className="mt-4 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
            <div className="card p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold">Withdraw contract funds</h2>
                  <p className="mt-1 max-w-lg text-sm leading-relaxed text-muted">
                    Transfers the entire contract balance to the owner address and clears every recorded contribution.
                    This action cannot be undone.
                  </p>
                </div>
                <span className="rounded-lg bg-primary-soft px-2.5 py-1 text-xs font-semibold text-primary">
                  Owner only
                </span>
              </div>

              <div className="mt-5 rounded-xl border border-border bg-subtle/60 p-4">
                <p className="text-xs font-medium uppercase tracking-wider text-muted">Available to withdraw</p>
                <p className="mt-1 text-2xl font-bold tabular-nums">
                  {formatEth(data.balance, 5)} <span className="text-base font-semibold text-muted">ETH</span>
                </p>
                <p className="mt-1 text-xs text-muted">
                  {data.ethUsdPrice ? `≈ ${formatUsd((data.balance * data.ethUsdPrice) / 10n ** 18n)} at the current price` : 'USD value unavailable'}
                </p>
              </div>

              <AnimatePresence mode="wait">
                {confirming ? (
                  <motion.div
                    key="confirm"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="mt-5 rounded-xl border border-warning/30 bg-warning-soft p-4"
                  >
                    <p className="flex items-center gap-2 text-sm font-semibold">
                      <AlertTriangle className="h-4 w-4 text-warning" aria-hidden="true" />
                      Confirm withdrawal of {formatEth(data.balance, 5)} ETH
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted">
                      Funds go to {data.owner.slice(0, 10)}…{data.owner.slice(-6)}. The contributor roster and recorded
                      amounts will be reset on-chain.
                    </p>
                    <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                      <button
                        type="button"
                        onClick={() => void handleWithdraw()}
                        disabled={txStatus === 'pending' || !hasBalance}
                        className="btn-primary h-10"
                      >
                        {txStatus === 'pending' ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Withdrawing…
                          </>
                        ) : (
                          'Confirm withdrawal'
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirming(false)}
                        disabled={txStatus === 'pending'}
                        className="btn-secondary h-10"
                      >
                        Cancel
                      </button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div key="actions" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirming(true);
                        setTxStatus('idle');
                        setTxError(null);
                      }}
                      disabled={!hasBalance || refreshing}
                      className="btn-primary mt-5 w-full sm:w-auto"
                    >
                      {hasBalance ? 'Withdraw all funds' : 'Nothing to withdraw'}
                    </button>
                    {!hasBalance && (
                      <p className="mt-2 text-xs text-muted">
                        The contract has no ETH balance. Withdrawals are only possible after contributions arrive.
                      </p>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {txStatus === 'pending' && txHash && (
                <div className="mt-4">
                  <Alert tone="info" title="Withdrawal submitted">
                    <a
                      href={txUrl(txHash) ?? undefined}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="mono inline-flex items-center gap-1.5 break-all text-xs text-primary"
                    >
                      {txHash} <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                    </a>
                  </Alert>
                </div>
              )}

              {txStatus === 'success' && txHash && (
                <div className="mt-4">
                  <Alert tone="success" title="Withdrawal confirmed">
                    <p>The contract balance has been transferred to the owner address.</p>
                    <a
                      href={txUrl(txHash) ?? undefined}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-primary"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> View transaction
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </Alert>
                </div>
              )}

              {txStatus === 'error' && txError && (
                <div className="mt-4">
                  <Alert tone="error" title="Withdrawal failed">
                    {txError}
                  </Alert>
                </div>
              )}
            </div>

            <div className="card p-6">
              <h2 className="text-base font-semibold">Access & network</h2>
              <dl className="mt-4 space-y-3 text-sm">
                <div>
                  <dt className="text-xs text-muted">Owner address</dt>
                  <dd className="mt-1">
                    <AddressChip address={data.owner} lead={8} tail={6} link />
                  </dd>
                </div>
                <div className="border-t border-border pt-3">
                  <dt className="text-xs text-muted">Connected account</dt>
                  <dd className="mt-1">
                    <AddressChip address={account ?? data.owner} lead={8} tail={6} />
                  </dd>
                </div>
                <div className="flex items-center justify-between border-t border-border pt-3">
                  <dt className="text-xs text-muted">Network</dt>
                  <dd className="font-medium">
                    {isCorrectNetwork ? (
                      CHAIN.name
                    ) : (
                      <button
                        type="button"
                        onClick={() => void switchNetwork()}
                        className="text-warning underline-offset-2 hover:underline"
                      >
                        Switch to {CHAIN.name}
                      </button>
                    )}
                  </dd>
                </div>
                <div className="flex items-center justify-between border-t border-border pt-3">
                  <dt className="text-xs text-muted">Withdraw guard</dt>
                  <dd className="font-medium">nonReentrant</dd>
                </div>
              </dl>
            </div>
          </section>

          <section className="mt-10">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold tracking-tight">Withdrawal history</h2>
                <p className="mt-1 text-sm text-muted">Confirmed <span className="mono">Withdrawn</span> events from this contract.</p>
              </div>
              <button type="button" onClick={() => void refresh()} disabled={refreshing} className="btn-secondary h-9 text-xs">
                {refreshing ? 'Syncing…' : 'Refresh'}
              </button>
            </div>
            <div className="card mt-4 overflow-hidden">
              {withdrawalActivity.length === 0 ? (
                <EmptyState
                  icon={Coins}
                  title="No withdrawals yet"
                  description="When the owner withdraws, the transaction and amount will be recorded here."
                  compact
                />
              ) : (
                <ActivityTable items={withdrawalActivity} loading={loading} />
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
