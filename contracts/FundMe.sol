// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import { AggregatorV3Interface } from "./interfaces/AggregatorV3Interface.sol";
import { ReentrancyGuard } from "openzeppelin-contracts/contracts/utils/ReentrancyGuard.sol";

/**
 * @title FundMe
 * @author FundFlow
 * @notice Crowdfunding contract that accepts ETH only when the contribution is worth at least
 *         `MINIMUM_USD`, priced live through a Chainlink ETH/USD aggregator.
 * @dev Funding is value-denominated in USD; the owner is the deployer and is the only account
 *      allowed to withdraw. Withdrawals follow Checks-Effects-Interactions and are guarded
 *      against reentrancy.
 */
contract FundMe is ReentrancyGuard {
    /*//////////////////////////////////////////////////////////////
                                 TYPES
    //////////////////////////////////////////////////////////////*/

    struct Funder {
        address account;
        uint256 amount;
    }

    /*//////////////////////////////////////////////////////////////
                               CONSTANTS
    //////////////////////////////////////////////////////////////*/

    /// @notice Contract interface version reported by `getVersion`.
    uint256 public constant VERSION = 1;

    /// @notice Minimum contribution expressed in 18-decimal USD.
    uint256 public constant MINIMUM_USD = 5e18;

    /// @notice Maximum accepted age of a price feed answer.
    uint256 public constant PRICE_FEED_STALENESS = 2 hours;

    /// @notice Precision used for all USD values returned by this contract.
    uint256 public constant USD_PRECISION = 1e18;

    /*//////////////////////////////////////////////////////////////
                             STATE VARIABLES
    //////////////////////////////////////////////////////////////*/

    AggregatorV3Interface private immutable i_priceFeed;
    address private immutable i_owner;

    address[] private s_funders;
    mapping(address funder => uint256 amount) private s_addressToAmountFunded;

    /*//////////////////////////////////////////////////////////////
                                 ERRORS
    //////////////////////////////////////////////////////////////*/

    error FundMe__NotOwner();
    error FundMe__InsufficientFunds(uint256 sentUsd, uint256 minimumUsd);
    error FundMe__InvalidPriceFeed();
    error FundMe__ZeroAddress();
    error FundMe__NothingToWithdraw();
    error FundMe__WithdrawFailed();

    /*//////////////////////////////////////////////////////////////
                                 EVENTS
    //////////////////////////////////////////////////////////////*/

    event Funded(address indexed funder, uint256 amount, uint256 amountUsd);
    event Withdrawn(address indexed owner, uint256 amount);

    /*//////////////////////////////////////////////////////////////
                               MODIFIERS
    //////////////////////////////////////////////////////////////*/

    modifier onlyOwner() {
        if (msg.sender != i_owner) revert FundMe__NotOwner();
        _;
    }

    /*//////////////////////////////////////////////////////////////
                              CONSTRUCTOR
    //////////////////////////////////////////////////////////////*/

    /**
     * @param priceFeed Address of a Chainlink-compatible ETH/USD aggregator.
     */
    constructor(address priceFeed) {
        if (priceFeed == address(0)) revert FundMe__ZeroAddress();
        i_priceFeed = AggregatorV3Interface(priceFeed);
        i_owner = msg.sender;
    }

    /*//////////////////////////////////////////////////////////////
                            FUNDING LOGIC
    //////////////////////////////////////////////////////////////*/

    /**
     * @notice Fund this contract with ETH. The contributed value must be at least `MINIMUM_USD`.
     */
    function fund() external payable {
        if (msg.value == 0) revert FundMe__InsufficientFunds(0, MINIMUM_USD);

        uint256 usdAmount = getEthUsdValue(msg.value);
        if (usdAmount < MINIMUM_USD) revert FundMe__InsufficientFunds(usdAmount, MINIMUM_USD);

        // Effects: record the funder exactly once so the roster stays unique.
        if (s_addressToAmountFunded[msg.sender] == 0) {
            s_funders.push(msg.sender);
        }
        s_addressToAmountFunded[msg.sender] += msg.value;

        emit Funded(msg.sender, msg.value, usdAmount);
    }

    /**
     * @notice Withdraw the entire balance to the owner and reset all contribution records.
     * @dev Checks-Effects-Interactions: bookkeeping is cleared before the ETH transfer.
     */
    function withdraw() external onlyOwner nonReentrant {
        uint256 balance = address(this).balance;
        if (balance == 0) revert FundMe__NothingToWithdraw();

        uint256 funderCount = s_funders.length;
        for (uint256 i = 0; i < funderCount; i++) {
            s_addressToAmountFunded[s_funders[i]] = 0;
        }
        delete s_funders;

        (bool success,) = payable(i_owner).call{ value: balance }("");
        if (!success) revert FundMe__WithdrawFailed();

        emit Withdrawn(i_owner, balance);
    }

    /*//////////////////////////////////////////////////////////////
                                PRICING
    //////////////////////////////////////////////////////////////*/

    /**
     * @notice Current ETH price in USD with 18 decimals.
     * @dev Reverts when the feed answer is non-positive or stale.
     */
    function getEthUsdPrice() public view returns (uint256) {
        (, int256 answer,, uint256 updatedAt, uint80 answeredInRound) = i_priceFeed.latestRoundData();

        if (answer <= 0) revert FundMe__InvalidPriceFeed();
        if (updatedAt == 0 || answeredInRound == 0) revert FundMe__InvalidPriceFeed();
        if (block.timestamp - updatedAt > PRICE_FEED_STALENESS) revert FundMe__InvalidPriceFeed();

        return uint256(answer) * (USD_PRECISION / 10 ** i_priceFeed.decimals());
    }

    /**
     * @notice Convert an ETH amount (18 decimals) into its USD value (18 decimals).
     * @param ethAmount Amount of ETH in wei.
     */
    function getEthUsdValue(uint256 ethAmount) public view returns (uint256) {
        return (ethAmount * getEthUsdPrice()) / USD_PRECISION;
    }

    /**
     * @notice Minimum contribution denominated in ETH at the current price.
     */
    function getMinimumEthAmount() external view returns (uint256) {
        return (MINIMUM_USD * USD_PRECISION) / getEthUsdPrice();
    }

    /*//////////////////////////////////////////////////////////////
                                GETTERS
    //////////////////////////////////////////////////////////////*/

    function getOwner() external view returns (address) {
        return i_owner;
    }

    function getBalance() external view returns (uint256) {
        return address(this).balance;
    }

    function getPriceFeed() external view returns (address) {
        return address(i_priceFeed);
    }

    function getMinimumUsd() external pure returns (uint256) {
        return MINIMUM_USD;
    }

    function getAddressToAmountFunded(address funder) external view returns (uint256) {
        return s_addressToAmountFunded[funder];
    }

    function getFunder(uint256 index) external view returns (address) {
        return s_funders[index];
    }

    function getFundersCount() external view returns (uint256) {
        return s_funders.length;
    }

    function getFunders() external view returns (address[] memory) {
        return s_funders;
    }

    /**
     * @notice Snapshot of every funder and contribution. Handy for off-chain dashboards.
     */
    function getFundersWithAmounts() external view returns (Funder[] memory funders) {
        uint256 length = s_funders.length;
        funders = new Funder[](length);
        for (uint256 i = 0; i < length; i++) {
            address account = s_funders[i];
            funders[i] = Funder({ account: account, amount: s_addressToAmountFunded[account] });
        }
    }

    function getVersion() external pure returns (uint256) {
        return VERSION;
    }
}
