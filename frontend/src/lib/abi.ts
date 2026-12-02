import type { InterfaceAbi } from 'ethers';

/**
 * ABI generated from `contracts/FundMe.sol` with
 * `forge inspect FundMe abi`. Keep in sync when the contract changes.
 */
export const FUNDME_ABI: InterfaceAbi = [
  { type: 'constructor', inputs: [{ name: 'priceFeed', type: 'address', internalType: 'address' }], stateMutability: 'nonpayable' },
  { type: 'function', name: 'MINIMUM_USD', inputs: [], outputs: [{ name: '', type: 'uint256', internalType: 'uint256' }], stateMutability: 'view' },
  { type: 'function', name: 'PRICE_FEED_STALENESS', inputs: [], outputs: [{ name: '', type: 'uint256', internalType: 'uint256' }], stateMutability: 'view' },
  { type: 'function', name: 'USD_PRECISION', inputs: [], outputs: [{ name: '', type: 'uint256', internalType: 'uint256' }], stateMutability: 'view' },
  { type: 'function', name: 'VERSION', inputs: [], outputs: [{ name: '', type: 'uint256', internalType: 'uint256' }], stateMutability: 'view' },
  { type: 'function', name: 'fund', inputs: [], outputs: [], stateMutability: 'payable' },
  {
    type: 'function',
    name: 'getAddressToAmountFunded',
    inputs: [{ name: 'funder', type: 'address', internalType: 'address' }],
    outputs: [{ name: '', type: 'uint256', internalType: 'uint256' }],
    stateMutability: 'view',
  },
  { type: 'function', name: 'getBalance', inputs: [], outputs: [{ name: '', type: 'uint256', internalType: 'uint256' }], stateMutability: 'view' },
  { type: 'function', name: 'getEthUsdPrice', inputs: [], outputs: [{ name: '', type: 'uint256', internalType: 'uint256' }], stateMutability: 'view' },
  {
    type: 'function',
    name: 'getEthUsdValue',
    inputs: [{ name: 'ethAmount', type: 'uint256', internalType: 'uint256' }],
    outputs: [{ name: '', type: 'uint256', internalType: 'uint256' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'getFunder',
    inputs: [{ name: 'index', type: 'uint256', internalType: 'uint256' }],
    outputs: [{ name: '', type: 'address', internalType: 'address' }],
    stateMutability: 'view',
  },
  { type: 'function', name: 'getFunders', inputs: [], outputs: [{ name: '', type: 'address[]', internalType: 'address[]' }], stateMutability: 'view' },
  { type: 'function', name: 'getFundersCount', inputs: [], outputs: [{ name: '', type: 'uint256', internalType: 'uint256' }], stateMutability: 'view' },
  {
    type: 'function',
    name: 'getFundersWithAmounts',
    inputs: [],
    outputs: [
      {
        name: 'funders',
        type: 'tuple[]',
        internalType: 'struct FundMe.Funder[]',
        components: [
          { name: 'account', type: 'address', internalType: 'address' },
          { name: 'amount', type: 'uint256', internalType: 'uint256' },
        ],
      },
    ],
    stateMutability: 'view',
  },
  { type: 'function', name: 'getMinimumEthAmount', inputs: [], outputs: [{ name: '', type: 'uint256', internalType: 'uint256' }], stateMutability: 'view' },
  { type: 'function', name: 'getMinimumUsd', inputs: [], outputs: [{ name: '', type: 'uint256', internalType: 'uint256' }], stateMutability: 'pure' },
  { type: 'function', name: 'getOwner', inputs: [], outputs: [{ name: '', type: 'address', internalType: 'address' }], stateMutability: 'view' },
  { type: 'function', name: 'getPriceFeed', inputs: [], outputs: [{ name: '', type: 'address', internalType: 'address' }], stateMutability: 'view' },
  { type: 'function', name: 'getVersion', inputs: [], outputs: [{ name: '', type: 'uint256', internalType: 'uint256' }], stateMutability: 'pure' },
  { type: 'function', name: 'withdraw', inputs: [], outputs: [], stateMutability: 'nonpayable' },
  {
    type: 'event',
    name: 'Funded',
    inputs: [
      { name: 'funder', type: 'address', indexed: true, internalType: 'address' },
      { name: 'amount', type: 'uint256', indexed: false, internalType: 'uint256' },
      { name: 'amountUsd', type: 'uint256', indexed: false, internalType: 'uint256' },
    ],
    anonymous: false,
  },
  {
    type: 'event',
    name: 'Withdrawn',
    inputs: [
      { name: 'owner', type: 'address', indexed: true, internalType: 'address' },
      { name: 'amount', type: 'uint256', indexed: false, internalType: 'uint256' },
    ],
    anonymous: false,
  },
  {
    type: 'error',
    name: 'FundMe__InsufficientFunds',
    inputs: [
      { name: 'sentUsd', type: 'uint256', internalType: 'uint256' },
      { name: 'minimumUsd', type: 'uint256', internalType: 'uint256' },
    ],
  },
  { type: 'error', name: 'FundMe__InvalidPriceFeed', inputs: [] },
  { type: 'error', name: 'FundMe__NotOwner', inputs: [] },
  { type: 'error', name: 'FundMe__NothingToWithdraw', inputs: [] },
  { type: 'error', name: 'FundMe__WithdrawFailed', inputs: [] },
  { type: 'error', name: 'FundMe__ZeroAddress', inputs: [] },
  { type: 'error', name: 'ReentrancyGuardReentrantCall', inputs: [] },
];
