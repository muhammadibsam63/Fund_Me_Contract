import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { formatEther, parseEther } from 'ethers';
import {
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Fuel,
  Info,
  Loader2,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { Alert } from '../components/Alert';
import { DeploymentNotice } from '../components/DeploymentNotice';
import { NetworkBadge } from '../components/NetworkBadge';
import { useFundMeData } from '../hooks/useFundMeData';
import { useWallet } from '../context/WalletContext';
import { getReadContract, getWriteContract } from '../lib/contracts';
import { describeError } from '../lib/errors';
import { CHAIN, txUrl } from '../lib/config';
import { formatEth, formatUsd } from '../lib/format';

type TxStatus = 'idle' | 'pending' | 'success' | 'error';

const PRESET_AMOUNTS = ['0.01', '0.05', '0.1', '0.5'];

export function Fund() {
  const { data, status, error: dataError, refresh } = useFundMeData();
  const {
    account,
    balance: walletBalance,
    isCorrectNetwork,
    connect,
    switchNetwork,
    status: walletStatus,
    refreshBalance,
  } = useWallet();

  const [amount, setAmount] = useState('');
  const [txStatus, setTxStatus] = useState<TxStatus>('idle');
  const [txHash, setTxHash] = useState<string | null>(null);
  const [txError, setTxError] = useState<string | null>(null);
  const [feeEstimate, setFeeEstimate] = useState<bigint | null>(null);
  const [estimating, setEstimating] = useState(false);

  const notDeployed = status === 'not-deployed';
  const loading = status === 'loading';

  const amountEth = useMemo(() => {
    const trimmed = amount.trim();
    if (!trimmed) return null;
    try {
      const parsed = parseEther(trimmed);
      return parsed > 0n ? parsed : null;
    } catch {
      return null;
    }
  }, [amount]);

  const amountUsd = data?.ethUsdPrice && amountEth ? (amountEth * data.ethUsdPrice) / 10n ** 18n : null;
  const belowMinimum = Boolean(data && amountUsd !== null && amountUsd < data.minimumUsd);
  const exceedsBalance = Boolean(walletBalance !== null && amountEth !== null && amountEth > walletBalance);
  const canSubmit =
    Boolean(account) &&
    isCorrectNetwork &&
    amountEth !== null &&
    !belowMinimum &&
    !exceedsBalance &&
    txStatus !== 'pending' &&
    Boolean(data);

  // Preview the real gas cost for this exact call through the connected signer.
  useEffect(() => {
    if (!amountEth || !account || !isCorrectNetwork) {
      setFeeEstimate(null);
      return;
    }

    let cancelled = false;
    setEstimating(true);

    const timer = window.setTimeout(async () => {
      try {
        const contract = await getWriteContract();
        const [gas, feeData] = await Promise.all([contract.fund.estimateGas({ value: amountEth }), contract.runner?.provider?.getFeeData()]);
        const gasPrice = feeData?.maxFeePerGas ?? feeData?.gasPrice ?? null;
        if (!cancelled) setFeeEstimate(gasPrice !== null ? gas * gasPrice : null);
      } catch {
        if (!cancelled) setFeeEstimate(null);
      } finally {
        if (!cancelled) setEstimating(false);
      }
    }, 400);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [amountEth, account, isCorrectNetwork]);

  const setPreset = (value: string) => {
    setAmount(value);
    setTxStatus('idle');
    setTxError(null);
  };

  const handleFund = async () => {
    if (!amountEth || !canSubmit) return;

    setTxStatus('pending');
    setTxError(null);
    setTxHash(null);

    try {
      const contract = await getWriteContract();
      const tx = await contract.fund({ value: amountEth });
      setTxHash(tx.hash);

      const receipt = await tx.wait();
      if (!receipt || receipt.status !== 1) {
        throw new Error('The transaction was mined but reverted.');
      }

      setTxStatus('success');
      setAmount('');
      setFeeEstimate(null);
      await Promise.all([refresh(), refreshBalance()]);
    } catch (caught) {
      setTxStatus('error');
      setTxError(describeError(caught, getReadContract()));
    }
  };

  const minimumEthPreset = data?.minimumEth ? formatEther(data.minimumEth + 1n) : null;

  return (
    <div className="container-page py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">Contribute</p>
          <h1 className="mt-1.5 text-3xl font-bold tracking-tight">Fund the project</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Your contribution is sent straight to the FundMe contract. The minimum is enforced in USD using the live
            Chainlink ETH/USD price feed.
          </p>
        </div>
        <NetworkBadge />
      </div>

      {notDeployed ? (
        <div className="mt-8">
          <DeploymentNotice detail={dataError} />
        </div>
      ) : (
        <div className="mt-8 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          {/* ------------------------------------------------------------ form */}
          <div className="card p-6 sm:p-7">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold">Contribution amount</h2>
              <span className="text-xs text-muted">
                Wallet:{' '}
                <span className="font-medium text-text">
                  {walletBalance !== null ? `${formatEth(walletBalance, 4)} ETH` : account ? 'loading…' : 'not connected'}
                </span>
              </span>
            </div>

            <label htmlFor="fund-amount" className="label mt-6">
              Amount
            </label>
            <div className="relative">
              <input
                id="fund-amount"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder="0.00"
                value={amount}
                onChange={(event) => {
                  setAmount(event.target.value.replace(/[^0-9.]/g, ''));
                  setTxStatus('idle');
                  setTxError(null);
                }}
                className="input h-16 pr-20 text-2xl font-semibold tabular-nums"
                aria-describedby="fund-amount-help"
                aria-invalid={belowMinimum || exceedsBalance}
              />
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted">
                ETH
              </span>
            </div>
            <p id="fund-amount-help" className="mt-2 flex items-center gap-1.5 text-xs text-muted">
              <Info className="h-3.5 w-3.5" aria-hidden="true" />
              Minimum {data ? formatUsd(data.minimumUsd) : '$5.00'} of value
              {data?.minimumEth ? ` · ≈ ${formatEth(data.minimumEth, 6)} ETH right now` : ''}
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              {minimumEthPreset && (
                <button type="button" onClick={() => setPreset(minimumEthPreset)} className="btn-secondary h-8 px-3 text-xs">
                  Minimum
                </button>
              )}
              {PRESET_AMOUNTS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setPreset(preset)}
                  className={`h-8 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                    amount === preset
                      ? 'border-primary/40 bg-primary-soft text-primary'
                      : 'border-border bg-surface text-muted hover:bg-subtle hover:text-text'
                  }`}
                >
                  {preset} ETH
                </button>
              ))}
            </div>

            <div className="mt-5 space-y-3 rounded-xl border border-border bg-subtle/60 p-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted">Value at current price</span>
                <span className="font-semibold tabular-nums">
                  {amountUsd !== null ? formatUsd(amountUsd) : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">ETH / USD</span>
                <span className="font-semibold tabular-nums">
                  {data?.ethUsdPrice ? formatUsd(data.ethUsdPrice) : 'Unavailable'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-muted">
                  <Fuel className="h-3.5 w-3.5" aria-hidden="true" /> Estimated network fee
                </span>
                <span className="font-semibold tabular-nums">
                  {estimating ? 'Estimating…' : feeEstimate !== null ? `${formatEth(feeEstimate, 6)} ETH` : '—'}
                </span>
              </div>
            </div>

            {(belowMinimum || exceedsBalance) && (
              <div className="mt-3 space-y-2">
                {belowMinimum && (
                  <Alert tone="warning" title="Below the minimum">
                    That amount is worth {amountUsd !== null ? formatUsd(amountUsd) : 'less'} — the contract requires at
                    least {data ? formatUsd(data.minimumUsd) : '$5.00'}.
                  </Alert>
                )}
                {exceedsBalance && (
                  <Alert tone="error" title="Insufficient wallet balance">
                    Your wallet holds {walletBalance !== null ? formatEth(walletBalance, 4) : '0'} ETH. Lower the amount
                    or top up with test ETH.
                  </Alert>
                )}
              </div>
            )}

            <div className="mt-5">
              {!account ? (
                <button
                  type="button"
                  onClick={() => void connect()}
                  disabled={walletStatus === 'connecting'}
                  className="btn-primary h-12 w-full"
                >
                  <Wallet className="h-4 w-4" aria-hidden="true" />
                  {walletStatus === 'connecting' ? 'Connecting…' : 'Connect wallet to continue'}
                </button>
              ) : !isCorrectNetwork ? (
                <button type="button" onClick={() => void switchNetwork()} className="btn-primary h-12 w-full">
                  Switch to {CHAIN.name}
                </button>
              ) : (
                <button type="button" onClick={() => void handleFund()} disabled={!canSubmit} className="btn-primary h-12 w-full">
                  {txStatus === 'pending' ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Waiting for confirmation
                    </>
                  ) : (
                    <>
                      Fund now
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </>
                  )}
                </button>
              )}
              <p className="mt-3 text-center text-[11px] leading-relaxed text-muted">
                FundFlow never requests your seed phrase or private key. You sign the transaction in your own wallet.
              </p>
            </div>

            <AnimatePresence mode="wait">
              {txStatus === 'pending' && (
                <motion.div
                  key="pending"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="mt-4"
                >
                  <Alert tone="info" title="Transaction submitted">
                    <p>Waiting for the network to include your contribution.</p>
                    {txHash && (
                      <a
                        href={txUrl(txHash) ?? undefined}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="mono mt-2 inline-flex items-center gap-1.5 break-all text-xs text-primary"
                      >
                        {txHash} <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                      </a>
                    )}
                  </Alert>
                </motion.div>
              )}

              {txStatus === 'success' && txHash && (
                <motion.div
                  key="success"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-4"
                >
                  <Alert tone="success" title="Contribution confirmed">
                    <p>Your ETH is now held by the contract and the funding balance has been refreshed.</p>
                    <a
                      href={txUrl(txHash) ?? undefined}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-primary"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      View transaction
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </Alert>
                </motion.div>
              )}

              {txStatus === 'error' && txError && (
                <motion.div
                  key="error"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-4"
                >
                  <Alert tone="error" title="Contribution failed">
                    {txError}
                  </Alert>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* --------------------------------------------------------- summary */}
          <div className="space-y-4">
            <div className="card p-6">
              <h2 className="text-base font-semibold">Transaction summary</h2>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="text-muted">Minimum contribution</dt>
                  <dd className="font-semibold tabular-nums">{data ? formatUsd(data.minimumUsd) : '—'}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-muted">Minimum in ETH</dt>
                  <dd className="font-semibold tabular-nums">
                    {data?.minimumEth ? `${formatEth(data.minimumEth, 6)} ETH` : '—'}
                  </dd>
                </div>
                <div className="flex items-center justify-between border-t border-border pt-3">
                  <dt className="text-muted">Contract balance</dt>
                  <dd className="font-semibold tabular-nums">
                    {data ? `${formatEth(data.balance, 4)} ETH` : '—'}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-muted">Contributors</dt>
                  <dd className="font-semibold tabular-nums">{data ? data.contributorCount : '—'}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-muted">Your wallet</dt>
                  <dd className="font-semibold tabular-nums">
                    {walletBalance !== null ? `${formatEth(walletBalance, 4)} ETH` : '—'}
                  </dd>
                </div>
              </dl>

              {loading && <p className="mt-4 text-xs text-muted">Reading the contract…</p>}
              {dataError && !data && <p className="mt-4 text-xs text-danger">{dataError}</p>}

              <div className="mt-5 flex items-start gap-2 rounded-xl bg-primary-soft/60 p-3 text-xs leading-relaxed text-muted">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <p>
                  Funds are escrowed by the contract at{' '}
                  <span className="mono text-text">FundMe</span>. Only the owner address can withdraw them — review the
                  contract before contributing.
                </p>
              </div>
            </div>

            <div className="card p-6">
              <h2 className="text-base font-semibold">Before you contribute</h2>
              <ul className="mt-3 space-y-2.5 text-sm text-muted">
                {[
                  `This is ${CHAIN.name} test ETH — it has no real monetary value.`,
                  'Contributions are non-refundable through this interface; funds go to the contract.',
                  'The owner can withdraw the entire balance, which also resets the funding roster.',
                  'Confirmation usually takes one block; the status above updates automatically.',
                ].map((item) => (
                  <li key={item} className="flex gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary/50" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
