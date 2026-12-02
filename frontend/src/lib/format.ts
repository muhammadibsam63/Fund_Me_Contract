import { formatEther, formatUnits } from 'ethers';

/** Trim trailing zeros from a fixed-point string without touching the integer part. */
function trim(value: string): string {
  if (!value.includes('.')) return value;
  return value.replace(/\.?0+$/, '');
}

/** Format wei as ETH with grouping and a bounded number of decimals. */
export function formatEth(value: bigint | null | undefined, maxFractionDigits = 4): string {
  if (value === null || value === undefined) return '—';
  const raw = formatEther(value);
  const [whole, fraction = ''] = raw.split('.');
  const grouped = new Intl.NumberFormat('en-US').format(BigInt(whole));
  const trimmedFraction = fraction.slice(0, maxFractionDigits).replace(/0+$/, '');
  return trimmedFraction ? `${grouped}.${trimmedFraction}` : grouped;
}

/** Format an 18-decimal USD value (contract precision) as e.g. "$1,240.50". */
export function formatUsd(value: bigint | null | undefined, maxFractionDigits = 2): string {
  if (value === null || value === undefined) return '—';
  const raw = formatUnits(value, 18);
  const numeric = Number(raw);
  if (!Number.isFinite(numeric)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: maxFractionDigits,
  }).format(numeric);
}

export function formatNumber(value: number, maxFractionDigits = 2): string {
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: maxFractionDigits }).format(value);
}

export function truncateAddress(address: string | null | undefined, lead = 6, tail = 4): string {
  if (!address) return '—';
  if (address.length <= lead + tail + 2) return address;
  return `${address.slice(0, lead)}…${address.slice(-tail)}`;
}

export function formatGwei(value: bigint | null | undefined): string {
  if (value === null || value === undefined) return '—';
  return `${Number(formatUnits(value, 'gwei')).toFixed(2)} gwei`;
}

export function percent(numerator: number, denominator: number): number {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator <= 0) return 0;
  return Math.min(100, Math.max(0, (numerator / denominator) * 100));
}

export function average(values: bigint[]): bigint {
  if (values.length === 0) return 0n;
  const total = values.reduce((sum, value) => sum + value, 0n);
  return total / BigInt(values.length);
}

export { trim };
