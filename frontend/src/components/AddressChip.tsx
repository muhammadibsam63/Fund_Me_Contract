import { ExternalLink } from 'lucide-react';
import { addressUrl } from '../lib/config';
import { truncateAddress } from '../lib/format';
import { CopyButton } from './CopyButton';

interface AddressChipProps {
  address: string;
  lead?: number;
  tail?: number;
  copyable?: boolean;
  link?: boolean;
  className?: string;
}

export function AddressChip({ address, lead = 6, tail = 4, copyable = true, link = false, className = '' }: AddressChipProps) {
  const href = addressUrl(address);

  return (
    <span className={`inline-flex items-center gap-1 ${className}`}>
      <span className="mono text-text" title={address}>
        {truncateAddress(address, lead, tail)}
      </span>
      {copyable && <CopyButton value={address} label="Copy" className="px-1.5" />}
      {link && href && (
        <a
          href={href}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex items-center rounded-lg px-1.5 py-1 text-muted transition-colors hover:bg-subtle hover:text-text"
          aria-label={`View ${address} in the block explorer`}
        >
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      )}
    </span>
  );
}
