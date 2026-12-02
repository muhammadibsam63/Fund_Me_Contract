export interface Eip1193Provider {
  isMetaMask?: boolean;
  request(args: { method: string; params?: unknown[] | Record<string, unknown> }): Promise<unknown>;
  on?(event: string, listener: (...args: unknown[]) => void): void;
  removeListener?(event: string, listener: (...args: unknown[]) => void): void;
}

declare global {
  interface Window {
    ethereum?: Eip1193Provider;
  }
}

export function getEthereum(): Eip1193Provider | null {
  if (typeof window === 'undefined') return null;
  return window.ethereum ?? null;
}

export function hasWallet(): boolean {
  return getEthereum() !== null;
}

export function isMetaMask(): boolean {
  return Boolean(getEthereum()?.isMetaMask);
}

/** EIP-1193 error codes we care about. */
export const WALLET_ERROR = {
  rejected: 4001,
  unauthorized: 4100,
  unsupportedChain: 4902,
} as const;

export function walletErrorCode(error: unknown): number | null {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = (error as { code?: unknown }).code;
    if (typeof code === 'number') return code;
  }
  return null;
}
