import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { AlertTriangle, Menu, X } from 'lucide-react';
import { Logo } from './Logo';
import { ThemeToggle } from './ThemeToggle';
import { WalletButton } from './WalletButton';
import { useWallet } from '../context/WalletContext';
import { CHAIN } from '../lib/config';

const NAV_ITEMS = [
  { to: '/', label: 'Overview', end: true },
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/fund', label: 'Fund' },
  { to: '/contributors', label: 'Contributors' },
  { to: '/owner', label: 'Owner' },
  { to: '/contract', label: 'Contract' },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const { account, isCorrectNetwork, switchNetwork } = useWallet();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-[13px] font-medium transition-colors ${
      isActive ? 'bg-primary-soft text-primary' : 'text-muted hover:bg-subtle hover:text-text'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-bg/85 backdrop-blur-md">
      <div className="container-page flex h-16 items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-7">
          <Logo />
          <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Primary">
            {NAV_ITEMS.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={linkClass}>
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {account && !isCorrectNetwork && (
            <button
              type="button"
              onClick={() => void switchNetwork()}
              className="hidden items-center gap-1.5 rounded-lg border border-warning/30 bg-warning-soft px-2.5 py-2 text-xs font-semibold text-warning sm:inline-flex"
            >
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              Switch to {CHAIN.name}
            </button>
          )}
          <ThemeToggle className="hidden sm:inline-flex" />
          <WalletButton />
          <button
            type="button"
            onClick={() => setMobileOpen((value) => !value)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface text-muted transition-colors hover:bg-subtle hover:text-text lg:hidden"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
          >
            {mobileOpen ? <X className="h-4 w-4" aria-hidden="true" /> : <Menu className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div id="mobile-nav" className="border-t border-border bg-surface lg:hidden">
          <nav className="container-page grid gap-1 py-4" aria-label="Mobile">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive ? 'bg-primary-soft text-primary' : 'text-muted hover:bg-subtle hover:text-text'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <div className="mt-3 flex items-center justify-between border-t border-border pt-3 sm:hidden">
              <span className="text-xs font-medium text-muted">Appearance</span>
              <ThemeToggle />
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
