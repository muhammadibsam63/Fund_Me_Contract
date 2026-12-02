import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Loader2, LogOut, Wallet } from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import { formatEth, truncateAddress } from '../lib/format';
import { CopyButton } from './CopyButton';
import { CHAIN } from '../lib/config';

export function WalletButton() {
  const { account, balance, status, connect, disconnect, isCorrectNetwork, switchNetwork } = useWallet();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (!account) {
    return (
      <button
        type="button"
        onClick={() => void connect()}
        disabled={status === 'connecting'}
        className="btn-primary h-9 px-3 text-[13px] sm:px-4"
      >
        {status === 'connecting' ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <Wallet className="h-4 w-4" aria-hidden="true" />
        )}
        <span>{status === 'connecting' ? 'Connecting' : 'Connect Wallet'}</span>
      </button>
    );
  }

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="inline-flex h-9 items-center gap-2 rounded-xl border border-border bg-surface px-2.5 text-sm font-medium text-text transition-colors hover:bg-subtle"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <span
          className={`h-2 w-2 shrink-0 rounded-full ${isCorrectNetwork ? 'bg-success' : 'bg-warning'}`}
          aria-hidden="true"
        />
        <span className="mono text-[12px] sm:text-[13px]">{truncateAddress(account, 5, 4)}</span>
        <span className="hidden text-xs font-normal text-muted lg:inline">
          {balance !== null ? `${formatEth(balance, 3)} ETH` : ''}
        </span>
        <ChevronDown className={`h-3.5 w-3.5 text-muted transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      {open && (
        <div
          className="absolute right-0 z-50 mt-2 w-72 rounded-2xl border border-border bg-surface p-3 shadow-lift"
          role="menu"
        >
          <div className="rounded-xl bg-subtle p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Connected account</p>
            <p className="mono mt-1 break-all text-[12px] text-text">{account}</p>
            <div className="mt-2 flex items-center justify-between">
              <CopyButton value={account} label="Copy address" />
              <span className="text-xs text-muted">
                {balance !== null ? `${formatEth(balance, 4)} ETH` : '—'}
              </span>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between px-1 text-xs">
            <span className="text-muted">Network</span>
            <span className={`inline-flex items-center gap-1.5 font-medium ${isCorrectNetwork ? 'text-success' : 'text-warning'}`}>
              <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
              {isCorrectNetwork ? CHAIN.name : 'Wrong network'}
            </span>
          </div>

          {!isCorrectNetwork && (
            <button type="button" onClick={() => void switchNetwork()} className="btn-secondary mt-3 w-full py-2 text-xs">
              Switch to {CHAIN.name}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              disconnect();
              setOpen(false);
            }}
            className="btn-ghost mt-2 w-full justify-start px-2 py-2 text-xs"
            role="menuitem"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Disconnect
          </button>
        </div>
      )}
    </div>
  );
}
