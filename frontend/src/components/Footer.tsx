import { ExternalLink } from 'lucide-react';
import { Logo } from './Logo';
import { CONTRACT_ADDRESS, IS_CONTRACT_CONFIGURED, CHAIN, HAS_EXPLORER, addressUrl } from '../lib/config';

export function Footer() {
  return (
    <footer className="mt-20 border-t border-border bg-subtle/50">
      <div className="container-page grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">
            On-chain crowdfunding for early ideas. Contributions are priced in USD through Chainlink and held by a
            public smart contract.
          </p>
          <p className="mt-4 text-xs text-muted">Built with Solidity, Foundry and React on {CHAIN.name}.</p>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Navigate</p>
          <ul className="mt-3 space-y-2 text-sm">
            {[
              ['Dashboard', '/dashboard'],
              ['Fund the project', '/fund'],
              ['Contributors', '/contributors'],
              ['Owner console', '/owner'],
              ['Contract details', '/contract'],
            ].map(([label, to]) => (
              <li key={to}>
                <a href={to} className="text-muted transition-colors hover:text-text">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Network</p>
          <ul className="mt-3 space-y-2 text-sm">
            {HAS_EXPLORER && (
              <li>
                <a
                  href={CHAIN.explorer}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-1.5 text-muted transition-colors hover:text-text"
                >
                  {CHAIN.name} explorer <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </li>
            )}
            {IS_CONTRACT_CONFIGURED && HAS_EXPLORER && (
              <li>
                <a
                  href={addressUrl(CONTRACT_ADDRESS) ?? undefined}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-1.5 text-muted transition-colors hover:text-text"
                >
                  Contract in explorer <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </li>
            )}
            <li>
              <a
                href="https://docs.chain.link/data-feeds/price-feeds/addresses?network=ethereum&page=1#sepolia"
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1.5 text-muted transition-colors hover:text-text"
              >
                Chainlink ETH/USD feed <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="container-page flex flex-col gap-2 py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} FundFlow. Testnet software — {CHAIN.name} ETH only.
          </p>
          <p>Never share your seed phrase. FundFlow never asks for private keys.</p>
        </div>
      </div>
    </footer>
  );
}
