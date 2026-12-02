import { Link } from 'react-router-dom';
import { Rocket, Terminal } from 'lucide-react';
import { Alert } from './Alert';

/**
 * Shown whenever the frontend has no usable contract address.
 * We never substitute demo values — the app states the deployment requirement instead.
 */
export function DeploymentNotice({ detail }: { detail?: string | null }) {
  return (
    <div className="card p-6 sm:p-8">
      <div className="flex items-start gap-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
          <Rocket className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="text-lg font-bold">Deployment required</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">
            This build is not connected to a FundMe contract, so balances, contributors and transactions cannot be
            loaded. Run the local development script, or deploy to Sepolia and set the address in the environment.
          </p>
          {detail && <p className="mt-2 break-words rounded-lg bg-subtle px-3 py-2 font-mono text-[12px] text-muted">{detail}</p>}
        </div>
      </div>

      <Link to="/deploy" className="btn-primary mt-6 w-full sm:w-auto">
        <Rocket className="h-4 w-4" aria-hidden="true" />
        Deploy with your wallet
      </Link>

      <div className="mt-6 rounded-xl border border-border bg-subtle/60 p-4">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
          <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
          Deploy from the repository root
        </p>
        <pre className="mt-3 overflow-x-auto rounded-lg bg-[#0B1220] p-3 font-mono text-[12px] leading-relaxed text-[#DBEAFE]">
          <code>{`bash scripts/start-local.sh\n\n# or, for Sepolia:\nforge script script/DeployFundMe.s.sol \\\n  --rpc-url $SEPOLIA_RPC_URL \\\n  --account fundflow --broadcast --verify`}</code>
        </pre>
        <p className="mt-3 text-xs leading-relaxed text-muted">
          Then copy the deployed address into <span className="mono text-text">frontend/.env.local</span> as{' '}
          <span className="mono text-text">VITE_CONTRACT_ADDRESS</span> and restart the dev server. Full steps are in{' '}
          <span className="mono text-text">docs/DEPLOYMENT.md</span>.
        </p>
      </div>

      <Alert tone="info" className="mt-5">
        Nothing on this screen is mocked. Without a deployed address there is no on-chain data to display.
      </Alert>
    </div>
  );
}
