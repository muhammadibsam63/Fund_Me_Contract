import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { getReadProvider } from '../lib/contracts';
import { describeError } from '../lib/errors';
import { getEthereum, walletErrorCode, WALLET_ERROR, type Eip1193Provider } from '../lib/ethereum';
import { CHAIN } from '../lib/config';

type WalletStatus = 'disconnected' | 'connecting' | 'connected';

interface WalletContextValue {
  account: string | null;
  chainId: number | null;
  balance: bigint | null;
  status: WalletStatus;
  error: string | null;
  hasProvider: boolean;
  isCorrectNetwork: boolean;
  connect: () => Promise<void>;
  disconnect: () => void;
  switchNetwork: () => Promise<void>;
  refreshBalance: () => Promise<void>;
  clearError: () => void;
}

const WalletContext = createContext<WalletContextValue | null>(null);

export function WalletProvider({ children }: { children: ReactNode }) {
  const ethereumRef = useRef<Eip1193Provider | null>(getEthereum());
  const accountRef = useRef<string | null>(null);

  const [account, setAccount] = useState<string | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [balance, setBalance] = useState<bigint | null>(null);
  const [status, setStatus] = useState<WalletStatus>('disconnected');
  const [error, setError] = useState<string | null>(null);

  const applyAccount = useCallback((next: string | null) => {
    accountRef.current = next;
    setAccount(next);
  }, []);

  const refreshBalance = useCallback(async () => {
    const target = accountRef.current;
    if (!target) {
      setBalance(null);
      return;
    }
    try {
      const value = await getReadProvider().getBalance(target);
      setBalance(value);
    } catch {
      // Keep the last known balance; the balance card surfaces RPC issues separately.
    }
  }, []);

  useEffect(() => {
    const ethereum = ethereumRef.current;
    if (!ethereum) return;

    let cancelled = false;

    const hydrate = async () => {
      try {
        const accounts = (await ethereum.request({ method: 'eth_accounts' })) as string[];
        if (cancelled || !Array.isArray(accounts) || accounts.length === 0) return;
        const hexChain = (await ethereum.request({ method: 'eth_chainId' })) as string;
        if (cancelled) return;
        applyAccount(accounts[0]);
        setChainId(Number(hexChain));
        setStatus('connected');
        void refreshBalance();
      } catch {
        /* wallet locked or unavailable — remain disconnected */
      }
    };

    void hydrate();

    const handleAccountsChanged = (...args: unknown[]) => {
      const accounts = args[0];
      if (!Array.isArray(accounts) || accounts.length === 0) {
        applyAccount(null);
        setBalance(null);
        setStatus('disconnected');
        return;
      }
      applyAccount(accounts[0] as string);
      setStatus('connected');
      void refreshBalance();
    };

    const handleChainChanged = (...args: unknown[]) => {
      const hex = args[0];
      if (typeof hex === 'string') setChainId(Number(hex));
      void refreshBalance();
    };

    ethereum.on?.('accountsChanged', handleAccountsChanged);
    ethereum.on?.('chainChanged', handleChainChanged);

    return () => {
      cancelled = true;
      ethereum.removeListener?.('accountsChanged', handleAccountsChanged);
      ethereum.removeListener?.('chainChanged', handleChainChanged);
    };
  }, [applyAccount, refreshBalance]);

  const connect = useCallback(async () => {
    const ethereum = getEthereum();
    if (!ethereum) {
      setError('MetaMask was not detected. Install MetaMask to connect a wallet.');
      return;
    }

    setStatus('connecting');
    setError(null);

    try {
      const accounts = (await ethereum.request({ method: 'eth_requestAccounts' })) as string[];
      if (!Array.isArray(accounts) || accounts.length === 0) {
        throw new Error('No account was authorized.');
      }
      const hexChain = (await ethereum.request({ method: 'eth_chainId' })) as string;
      applyAccount(accounts[0]);
      setChainId(Number(hexChain));
      setStatus('connected');
      void refreshBalance();
    } catch (caught) {
      setError(describeError(caught));
      setStatus('disconnected');
    }
  }, [applyAccount, refreshBalance]);

  const disconnect = useCallback(() => {
    // Wallets do not expose a true disconnect; this forgets the account for this app.
    applyAccount(null);
    setBalance(null);
    setStatus('disconnected');
    setError(null);
  }, [applyAccount]);

  const switchNetwork = useCallback(async () => {
    const ethereum = getEthereum();
    if (!ethereum) {
      setError('MetaMask was not detected. Install MetaMask to switch networks.');
      return;
    }

    setError(null);
    try {
      await ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: CHAIN.chainIdHex }],
      });
    } catch (caught) {
      if (walletErrorCode(caught) === WALLET_ERROR.unsupportedChain) {
        try {
          const chainParams: Record<string, unknown> = {
            chainId: CHAIN.chainIdHex,
            chainName: CHAIN.name,
            nativeCurrency: CHAIN.currency,
            rpcUrls: [CHAIN.rpcUrl],
          };
          if (CHAIN.explorer) chainParams.blockExplorerUrls = [CHAIN.explorer];
          await ethereum.request({ method: 'wallet_addEthereumChain', params: [chainParams] });
          return;
        } catch (addError) {
          setError(describeError(addError));
          return;
        }
      }
      setError(describeError(caught));
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const value = useMemo<WalletContextValue>(
    () => ({
      account,
      chainId,
      balance,
      status,
      error,
      hasProvider: ethereumRef.current !== null,
      isCorrectNetwork: chainId === CHAIN.chainId,
      connect,
      disconnect,
      switchNetwork,
      refreshBalance,
      clearError,
    }),
    [account, chainId, balance, status, error, connect, disconnect, switchNetwork, refreshBalance, clearError],
  );

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet(): WalletContextValue {
  const context = useContext(WalletContext);
  if (!context) throw new Error('useWallet must be used inside <WalletProvider>');
  return context;
}
