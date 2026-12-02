import { useCallback, useEffect, useRef, useState } from 'react';
import { Contract, type EventLog } from 'ethers';
import { FUNDME_ABI } from '../lib/abi';
import { CHAIN, CONTRACT_ADDRESS, DEPLOY_BLOCK, IS_CONTRACT_CONFIGURED } from '../lib/config';
import { getReadProvider } from '../lib/contracts';
import { describeError } from '../lib/errors';

export interface Contribution {
  funder: string;
  amount: bigint;
  amountUsd: bigint;
  txHash: string;
  blockNumber: number;
}

export interface Withdrawal {
  owner: string;
  amount: bigint;
  txHash: string;
  blockNumber: number;
}

export interface FundMeSnapshot {
  owner: string;
  priceFeed: string;
  balance: bigint;
  minimumUsd: bigint;
  minimumEth: bigint | null;
  ethUsdPrice: bigint | null;
  contributorCount: number;
  activeRaised: bigint;
  totalRaised: bigint;
  contributions: Contribution[];
  withdrawals: Withdrawal[];
  eventsAvailable: boolean;
}

export type FundMeStatus = 'loading' | 'ready' | 'error' | 'not-deployed';

interface FetchState {
  status: FundMeStatus;
  data: FundMeSnapshot | null;
  error: string | null;
  refreshing: boolean;
}

export interface UseFundMeDataResult extends FetchState {
  refresh: () => Promise<void>;
}

const initialState: FetchState = { status: 'loading', data: null, error: null, refreshing: false };

export function useFundMeData(): UseFundMeDataResult {
  const [state, setState] = useState<FetchState>(initialState);
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const currentRequest = ++requestId.current;

    if (!IS_CONTRACT_CONFIGURED) {
      setState({
        status: 'not-deployed',
        data: null,
        error: 'No contract address is configured for this build.',
        refreshing: false,
      });
      return;
    }

    setState((previous) => ({
      status: previous.data ? 'ready' : 'loading',
      data: previous.data,
      error: null,
      refreshing: true,
    }));

    try {
      const provider = getReadProvider();

      const code = await provider.getCode(CONTRACT_ADDRESS);
      if (code === '0x' || code === '0x0') {
        if (requestId.current !== currentRequest) return;
        setState({
          status: 'not-deployed',
          data: null,
          error: `No contract bytecode found at ${CONTRACT_ADDRESS} on ${CHAIN.name}.`,
          refreshing: false,
        });
        return;
      }

      const contract = new Contract(CONTRACT_ADDRESS, FUNDME_ABI, provider);

      const [owner, priceFeed, balance, minimumUsd, contributorCount, fundersRaw] = await Promise.all([
        contract.getOwner() as Promise<string>,
        contract.getPriceFeed() as Promise<string>,
        contract.getBalance() as Promise<bigint>,
        contract.getMinimumUsd() as Promise<bigint>,
        contract.getFundersCount() as Promise<bigint>,
        contract.getFundersWithAmounts() as Promise<Array<{ account: string; amount: bigint }>>,
      ]);

      const funders = Array.from(fundersRaw ?? []).map((entry) => ({
        account: entry.account,
        amount: entry.amount,
      }));
      const activeRaised = funders.reduce((sum, entry) => sum + entry.amount, 0n);

      let ethUsdPrice: bigint | null = null;
      try {
        ethUsdPrice = (await contract.getEthUsdPrice()) as bigint;
      } catch {
        ethUsdPrice = null;
      }

      let minimumEth: bigint | null = null;
      try {
        minimumEth = (await contract.getMinimumEthAmount()) as bigint;
      } catch {
        minimumEth = null;
      }

      let contributions: Contribution[] = [];
      let withdrawals: Withdrawal[] = [];
      let eventsAvailable = true;

      try {
        const [fundedLogs, withdrawnLogs] = await Promise.all([
          contract.queryFilter(contract.filters.Funded(), DEPLOY_BLOCK),
          contract.queryFilter(contract.filters.Withdrawn(), DEPLOY_BLOCK),
        ]);

        contributions = fundedLogs
          .filter((log): log is EventLog => 'args' in log)
          .map((log) => ({
            funder: (log.args as unknown as { funder: string }).funder,
            amount: (log.args as unknown as { amount: bigint }).amount,
            amountUsd: (log.args as unknown as { amountUsd: bigint }).amountUsd,
            txHash: log.transactionHash,
            blockNumber: log.blockNumber,
          }))
          .sort((a, b) => b.blockNumber - a.blockNumber);

        withdrawals = withdrawnLogs
          .filter((log): log is EventLog => 'args' in log)
          .map((log) => ({
            owner: (log.args as unknown as { owner: string }).owner,
            amount: (log.args as unknown as { amount: bigint }).amount,
            txHash: log.transactionHash,
            blockNumber: log.blockNumber,
          }))
          .sort((a, b) => b.blockNumber - a.blockNumber);
      } catch {
        eventsAvailable = false;
      }

      const totalRaised = contributions.reduce((sum, entry) => sum + entry.amount, 0n);

      if (requestId.current !== currentRequest) return;

      setState({
        status: 'ready',
        data: {
          owner,
          priceFeed,
          balance,
          minimumUsd,
          minimumEth,
          ethUsdPrice,
          contributorCount: Number(contributorCount),
          activeRaised,
          totalRaised,
          contributions,
          withdrawals,
          eventsAvailable,
        },
        error: null,
        refreshing: false,
      });
    } catch (caught) {
      if (requestId.current !== currentRequest) return;
      setState((previous) => ({
        status: previous.data ? 'ready' : 'error',
        data: previous.data,
        error: describeError(caught),
        refreshing: false,
      }));
    }
  }, []);

  useEffect(() => {
    void load();
    return () => {
      requestId.current += 1;
    };
  }, [load]);

  return { ...state, refresh: load };
}
