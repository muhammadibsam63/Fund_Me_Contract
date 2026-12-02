import { ArrowDownLeft, ArrowUpRight, ExternalLink, Inbox } from 'lucide-react';
import { CHAIN, txUrl } from '../lib/config';
import { formatEth, formatNumber, formatUsd, truncateAddress } from '../lib/format';
import { AddressChip } from './AddressChip';
import { EmptyState } from './EmptyState';
import { TableSkeleton } from './TableSkeleton';
import type { ActivityItem } from '../lib/activity';

interface ActivityTableProps {
  items: ActivityItem[];
  loading?: boolean;
  limit?: number;
  emptyTitle?: string;
  emptyDescription?: string;
  compact?: boolean;
}

export function ActivityTable({
  items,
  loading = false,
  limit,
  emptyTitle = 'No on-chain activity yet',
  emptyDescription = `Contributions and withdrawals appear here as soon as they are confirmed on ${CHAIN.name}.`,
  compact = false,
}: ActivityTableProps) {
  const rows = typeof limit === 'number' ? items.slice(0, limit) : items;

  if (loading) return <TableSkeleton rows={4} />;

  if (rows.length === 0) {
    return <EmptyState icon={Inbox} title={emptyTitle} description={emptyDescription} compact={compact} />;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[620px] border-collapse text-sm">
        <thead>
          <tr className="bg-subtle/60">
            <th scope="col" className="table-head px-5 py-3">
              Type
            </th>
            <th scope="col" className="table-head px-5 py-3">
              Wallet
            </th>
            <th scope="col" className="table-head px-5 py-3 text-right">
              Amount
            </th>
            <th scope="col" className="table-head hidden px-5 py-3 text-right md:table-cell">
              Value
            </th>
            <th scope="col" className="table-head px-5 py-3">
              Transaction
            </th>
            <th scope="col" className="table-head hidden px-5 py-3 text-right sm:table-cell">
              Block
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((item) => {
            const isFund = item.kind === 'fund';
            return (
              <tr key={item.id} className="table-row">
                <td className="px-5 py-3.5">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      isFund ? 'bg-primary-soft text-primary' : 'bg-warning-soft text-warning'
                    }`}
                  >
                    {isFund ? (
                      <ArrowDownLeft className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    )}
                    {isFund ? 'Contribution' : 'Withdrawal'}
                  </span>
                </td>
                <td className="px-5 py-3.5">
                  <AddressChip address={item.address} />
                </td>
                <td className={`px-5 py-3.5 text-right font-medium tabular-nums ${isFund ? 'text-text' : 'text-warning'}`}>
                  {isFund ? '+' : '−'}
                  {formatEth(item.amount, 4)} ETH
                </td>
                <td className="hidden px-5 py-3.5 text-right text-muted tabular-nums md:table-cell">
                  {item.amountUsd !== undefined ? formatUsd(item.amountUsd) : '—'}
                </td>
                <td className="px-5 py-3.5">
                  <a
                    href={txUrl(item.txHash) ?? undefined}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-1.5 font-mono text-[12px] text-primary transition-colors hover:text-primary-hover"
                    title={item.txHash}
                  >
                    {truncateAddress(item.txHash, 8, 6)}
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </td>
                <td className="hidden px-5 py-3.5 text-right text-xs text-muted tabular-nums sm:table-cell">
                  #{formatNumber(item.blockNumber, 0)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
