import type { Contract } from 'ethers';
import { CHAIN } from './config';
import { walletErrorCode, WALLET_ERROR } from './ethereum';

type UnknownRecord = Record<string, unknown>;

function asRecord(value: unknown): UnknownRecord | null {
  return typeof value === 'object' && value !== null ? (value as UnknownRecord) : null;
}

function collectData(error: UnknownRecord): string | null {
  const direct = error.data;
  if (typeof direct === 'string' && direct.startsWith('0x')) return direct;

  const nested = asRecord(direct)?.data;
  if (typeof nested === 'string' && nested.startsWith('0x')) return nested;

  const info = asRecord(error.info);
  const infoError = info ? asRecord(info.error) : null;
  const infoData = infoError?.data;
  if (typeof infoData === 'string' && infoData.startsWith('0x')) return infoData;

  return null;
}

const CONTRACT_ERROR_MESSAGES: Record<string, string> = {
  FundMe__NotOwner: 'Only the contract owner can perform this action.',
  FundMe__InsufficientFunds: 'That amount is below the $5.00 minimum at the current ETH price.',
  FundMe__InvalidPriceFeed: 'The ETH/USD price feed is unavailable or stale. Please try again shortly.',
  FundMe__NothingToWithdraw: 'There is no ETH available to withdraw.',
  FundMe__WithdrawFailed: 'The withdrawal transfer failed. No funds were moved.',
  FundMe__ZeroAddress: 'The price feed address cannot be zero.',
  ReentrancyGuardReentrantCall: 'Reentrant call blocked by the contract guard.',
};

function decodeContractError(error: UnknownRecord, contract?: Contract | null): string | null {
  if (!contract) return null;
  const data = collectData(error);
  if (!data) return null;

  try {
    const decoded = contract.interface.parseError(data);
    if (!decoded) return null;
    return CONTRACT_ERROR_MESSAGES[decoded.name] ?? `Transaction reverted: ${decoded.name}`;
  } catch {
    return null;
  }
}

/**
 * Turn wallet/RPC/library errors into a message we are willing to show a user.
 * Never surfaces raw stack traces or node internals.
 */
export function describeError(error: unknown, contract?: Contract | null): string {
  const code = walletErrorCode(error);
  if (code === WALLET_ERROR.rejected) return 'You rejected the request in your wallet.';

  const record = asRecord(error);
  if (!record) return 'Something went wrong. Please try again.';

  const decoded = decodeContractError(record, contract);
  if (decoded) return decoded;

  const ethersCode = record.code;
  const shortMessage = typeof record.shortMessage === 'string' ? record.shortMessage : null;
  const reason = typeof record.reason === 'string' ? record.reason : null;

  if (ethersCode === 'INSUFFICIENT_FUNDS' || ethersCode === 'INSUFFICIENT_FUNDS_FOR_FEE') {
    return 'Your wallet balance cannot cover this amount plus the network fee.';
  }
  if (ethersCode === 'NETWORK_ERROR' || ethersCode === 'SERVER_ERROR' || ethersCode === 'TIMEOUT') {
    return `Could not reach the ${CHAIN.name} network. Check your RPC connection and retry.`;
  }
  if (ethersCode === 'ACTION_REJECTED') return 'You rejected the request in your wallet.';
  if (ethersCode === 'CALL_EXCEPTION') {
    return reason || shortMessage || 'The transaction would revert. Check the amount and try again.';
  }
  if (ethersCode === 'UNPREDICTABLE_GAS_LIMIT') {
    return 'The transaction could not be estimated — it would likely revert.';
  }
  if (ethersCode === 'INVALID_ARGUMENT') {
    return 'That value is not valid. Check the amount and try again.';
  }

  if (reason) return reason;

  const info = asRecord(record.info);
  const infoError = info ? asRecord(info.error) : null;
  const infoMessage = infoError?.message;
  if (typeof infoMessage === 'string' && infoMessage.length < 160) return infoMessage;

  if (shortMessage) return shortMessage;
  if (typeof record.message === 'string' && record.message.length < 160) return record.message;

  return 'The transaction failed. Please try again.';
}
