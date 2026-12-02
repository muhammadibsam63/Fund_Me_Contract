import { CHAIN } from '../lib/config';

export function NetworkBadge({ className = '' }: { className?: string }) {
  return (
    <span className={`badge ${className}`}>
      <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-60" />
        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-success" />
      </span>
      {CHAIN.name}
      <span className="text-muted/70">·</span>
      <span className="font-mono text-[10px]">{CHAIN.chainId}</span>
    </span>
  );
}
