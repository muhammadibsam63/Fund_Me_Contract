import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, ExternalLink, Loader2, Rocket, ShieldCheck, Wallet } from 'lucide-react';
import { ContractFactory } from 'ethers';
import { Alert } from '../components/Alert';
import { CopyButton } from '../components/CopyButton';
import { useWallet } from '../context/WalletContext';
import { FUNDME_ABI } from '../lib/abi';
import { FUNDME_BYTECODE } from '../lib/bytecode';
import {
  CHAIN,
  CONTRACT_ADDRESS,
  IS_CONTRACT_CONFIGURED,
  SEPOLIA_ETH_USD_FEED,
  addressUrl,
  saveLocalContractAddress,
} from '../lib/config';
import { getBrowserProvider } from '../lib/contracts';
import { describeError } from '../lib/errors';

type DeployStatus = 'idle' | 'deploying' | 'done' | 'error';

export function Deploy() {
  const { account, status: walletStatus, connect, isCorrectNetwork, switchNetwork } = useWallet();
  const [status, setStatus] = useState<DeployStatus>('idle');
  const [address, setAddress] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const deploy = async () => {
    setStatus('deploying');
    setError(null);
    setAddress(null);
    setTxHash(null);

    try {
      const provider = getBrowserProvider();
      const signer = await provider.getSigner();
      const factory = new ContractFactory(FUNDME_ABI, FUNDME_BYTECODE, signer);
      const contract = await factory.deploy(SEPOLIA_ETH_USD_FEED);
      setTxHash(contract.deploymentTransaction()?.hash ?? null);

      await contract.waitForDeployment();

      const target = await contract.getAddress();
      saveLocalContractAddress(target);
      setAddress(target);
      setStatus('done');
    } catch (caught) {
      setError(describeError(caught));
      setStatus('error');
    }
  };

  const busy = status === 'deploying';

  return (
    <div className="container-page py-10">
      <div className="mx-auto max-w-2xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">Contract deployment</p>
        <h1 className="mt-1.5 text-3xl font-bold tracking-tight">Deploy FundMe</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          This sends one transaction from your own wallet and deploys the FundMe contract to {CHAIN.name}. Your
          private key never leaves your wallet — FundFlow only asks your wallet to sign.
        </p>

        <div className="card mt-6 p-6">
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-muted">Network</dt>
              <dd className="mt-0.5 font-medium">
                {CHAIN.name} <span className="mono text-xs text-muted">({CHAIN.chainId})</span>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Owner after deploy</dt>
              <dd className="mono mt-0.5 truncate text-text">{account ?? 'your connected wallet'}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-muted">ETH/USD price feed (constructor argument)</dt>
              <dd className="mono mt-0.5 break-all text-xs text-text">{SEPOLIA_ETH_USD_FEED}</dd>
            </div>
          </dl>

          {!account && (
            <button
              type="button"
              onClick={() => void connect()}
              disabled={walletStatus === 'connecting'}
              className="btn-primary mt-6 w-full"
            >
              {walletStatus === 'connecting' ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Wallet className="h-4 w-4" aria-hidden="true" />
              )}
              Connect wallet
            </button>
          )}

          {account && !isCorrectNetwork && (
            <button type="button" onClick={() => void switchNetwork()} className="btn-secondary mt-6 w-full">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              Switch to {CHAIN.name}
            </button>
          )}

          {account && isCorrectNetwork && (
            <button type="button" onClick={() => void deploy()} disabled={busy} className="btn-primary mt-6 w-full">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Rocket className="h-4 w-4" aria-hidden="true" />}
              {busy ? 'Waiting for confirmation…' : 'Deploy FundMe'}
            </button>
          )}

          {!account && (
            <p className="mt-3 text-center text-[11px] leading-relaxed text-muted">
              MetaMask was not detected in this browser. Install it, or deploy from the command line instead.
            </p>
          )}
        </div>

        {status === 'deploying' && (
          <Alert tone="info" title="Transaction submitted" className="mt-4">
            <p>Confirm the deployment in your wallet, then wait for the next block.</p>
            {txHash && <p className="mono mt-2 break-all text-xs">{txHash}</p>}
          </Alert>
        )}

        {status === 'done' && address && (
          <Alert tone="success" title="Contract deployed" className="mt-4">
            <p>FundMe is live and this browser now points at it. Open the dashboard to see on-chain data.</p>
            <p className="mono mt-2 flex flex-wrap items-center gap-1.5 break-all text-xs text-text">
              {address} <CopyButton value={address} />
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link to="/dashboard" reloadDocument className="btn-primary py-2 text-xs">
                Open dashboard
              </Link>
              {addressUrl(address) && (
                <a href={addressUrl(address) ?? '#'} target="_blank" rel="noreferrer noopener" className="btn-secondary py-2 text-xs">
                  View on explorer
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              )}
            </div>
          </Alert>
        )}

        {status === 'error' && error && (
          <Alert tone="error" title="Deployment failed" className="mt-4">
            {error}
          </Alert>
        )}

        {IS_CONTRACT_CONFIGURED && (
          <Alert tone="info" title="A contract is already configured" className="mt-4">
            <p className="break-all">
              This build is already using <span className="mono">{CONTRACT_ADDRESS}</span>. Deploying again creates a
              second contract and points this browser at the new one.
            </p>
          </Alert>
        )}

        <div className="card mt-6 p-6">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
            What this does
          </h2>
          <ul className="mt-3 space-y-2.5 text-sm text-muted">
            <li className="flex gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              Deploys the compiled <span className="mono text-text">FundMe</span> bytecode — no proxy, no admin keys.
            </li>
            <li className="flex gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              Sets the connected wallet as the owner, so only you can withdraw.
            </li>
            <li className="flex gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              Costs only the network gas fee; the contract itself takes no deployment fee.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
