import { BrowserProvider, Contract, JsonRpcProvider } from 'ethers';
import { FUNDME_ABI } from './abi';
import { CONTRACT_ADDRESS, IS_CONTRACT_CONFIGURED, CHAIN } from './config';
import { getEthereum } from './ethereum';

let readProvider: JsonRpcProvider | null = null;

/** Shared read-only provider pointed at Sepolia (works without a wallet). */
export function getReadProvider(): JsonRpcProvider {
  if (!readProvider) {
    readProvider = new JsonRpcProvider(CHAIN.rpcUrl, CHAIN.chainId, { staticNetwork: true });
  }
  return readProvider;
}

export function getReadContract(): Contract | null {
  if (!IS_CONTRACT_CONFIGURED) return null;
  return new Contract(CONTRACT_ADDRESS, FUNDME_ABI, getReadProvider());
}

export function getBrowserProvider(): BrowserProvider {
  const ethereum = getEthereum();
  if (!ethereum) {
    throw new Error('No injected wallet found. Install MetaMask to continue.');
  }
  return new BrowserProvider(ethereum);
}

/** Contract instance bound to the connected wallet signer. */
export async function getWriteContract(): Promise<Contract> {
  if (!IS_CONTRACT_CONFIGURED) {
    throw new Error('Contract address is not configured. Deploy FundMe and set VITE_CONTRACT_ADDRESS.');
  }
  const provider = getBrowserProvider();
  const signer = await provider.getSigner();
  return new Contract(CONTRACT_ADDRESS, FUNDME_ABI, signer);
}
