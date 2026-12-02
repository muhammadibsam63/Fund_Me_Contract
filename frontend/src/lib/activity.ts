import type { Contribution, Withdrawal } from '../hooks/useFundMeData';

export interface ActivityItem {
  id: string;
  kind: 'fund' | 'withdraw';
  address: string;
  amount: bigint;
  amountUsd?: bigint;
  txHash: string;
  blockNumber: number;
}

/** Merge funding and withdrawal events into one newest-first feed. */
export function buildActivity(contributions: Contribution[], withdrawals: Withdrawal[]): ActivityItem[] {
  const funded: ActivityItem[] = contributions.map((entry, index) => ({
    id: `fund-${entry.txHash}-${index}`,
    kind: 'fund',
    address: entry.funder,
    amount: entry.amount,
    amountUsd: entry.amountUsd,
    txHash: entry.txHash,
    blockNumber: entry.blockNumber,
  }));

  const withdrawn: ActivityItem[] = withdrawals.map((entry, index) => ({
    id: `withdraw-${entry.txHash}-${index}`,
    kind: 'withdraw',
    address: entry.owner,
    amount: entry.amount,
    txHash: entry.txHash,
    blockNumber: entry.blockNumber,
  }));

  return [...funded, ...withdrawn].sort((a, b) => b.blockNumber - a.blockNumber);
}
