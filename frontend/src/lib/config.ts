/**
 * Static network + deployment configuration.
 * All VITE_* values are public by definition — never put secrets here.
 */

const rawAddress = (import.meta.env.VITE_CONTRACT_ADDRESS ?? '').trim();

export const CONTRACT_ADDRESS = rawAddress;
export const IS_CONTRACT_CONFIGURED = /^0x[0-9a-fA-F]{40}$/.test(rawAddress);

const DEFAULT_CHAIN_ID = 11155111; // Sepolia
const parsedChainId = Number.parseInt(import.meta.env.VITE_CHAIN_ID ?? '', 10);
const chainId = Number.isFinite(parsedChainId) && parsedChainId > 0 ? parsedChainId : DEFAULT_CHAIN_ID;

const isSepolia = chainId === 11155111;

const rawRpc = (import.meta.env.VITE_SEPOLIA_RPC_URL ?? '').trim();
const rawExplorer = (import.meta.env.VITE_EXPLORER_URL ?? '').trim();
const explorer = rawExplorer || (isSepolia ? 'https://sepolia.etherscan.io' : '');

const chainName = (import.meta.env.VITE_CHAIN_NAME ?? '').trim() || (isSepolia ? 'Sepolia' : `Chain ${chainId}`);

export const CHAIN = {
  chainId,
  chainIdHex: `0x${chainId.toString(16)}`,
  name: chainName,
  currency: { name: isSepolia ? 'Sepolia Ether' : 'Ether', symbol: 'ETH', decimals: 18 },
  explorer,
  rpcUrl: rawRpc || (isSepolia ? 'https://ethereum-sepolia-rpc.publicnode.com' : 'http://127.0.0.1:8545'),
} as const;

/** False on local chains with no block explorer. */
export const HAS_EXPLORER = CHAIN.explorer !== '';

export const DEPLOY_BLOCK = Math.max(0, Number.parseInt(import.meta.env.VITE_DEPLOY_BLOCK ?? '0', 10) || 0);

const goal = Number.parseFloat(import.meta.env.VITE_FUNDING_GOAL_ETH ?? '');
export const FUNDING_GOAL_ETH = Number.isFinite(goal) && goal > 0 ? goal : 10;

export const CONTRACT_META = {
  name: 'FundMe',
  version: '1.0.0',
  solidityVersion: '0.8.26',
  standard: 'Solidity ^0.8.26 · EVM Cancun',
  explorerBase: CHAIN.explorer,
} as const;

export function txUrl(hash: string): string | null {
  return HAS_EXPLORER ? `${CHAIN.explorer}/tx/${hash}` : null;
}

export function addressUrl(address: string): string | null {
  return HAS_EXPLORER ? `${CHAIN.explorer}/address/${address}` : null;
}

export function contractCodeUrl(address: string): string | null {
  return HAS_EXPLORER ? `${CHAIN.explorer}/address/${address}#code` : null;
}
