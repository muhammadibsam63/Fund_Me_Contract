// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import { Test } from "forge-std/Test.sol";
import { FundMe } from "../contracts/FundMe.sol";
import { MockV3Aggregator } from "../contracts/mocks/MockV3Aggregator.sol";

/**
 * @title FundMeTest
 * @notice Unit tests for funding, pricing, access control and withdrawal behaviour.
 */
contract FundMeTest is Test {
    FundMe private fundMe;
    MockV3Aggregator private priceFeed;

    address private constant OWNER = address(0xA11CE);
    address private constant ALICE = address(0xB0B);
    address private constant BOB = address(0xCAFE);

    uint8 private constant DECIMALS = 8;
    int256 private constant INITIAL_PRICE = 3_000e8; // $3,000.00
    uint256 private constant MIN_USD = 5e18;
    uint256 private constant FUND_AMOUNT = 0.01 ether; // $30.00
    uint256 private constant BELOW_MIN_AMOUNT = 0.0016 ether; // $4.80

    event Funded(address indexed funder, uint256 amount, uint256 amountUsd);
    event Withdrawn(address indexed owner, uint256 amount);

    function setUp() public {
        vm.prank(OWNER);
        priceFeed = new MockV3Aggregator(DECIMALS, INITIAL_PRICE);

        vm.prank(OWNER);
        fundMe = new FundMe(address(priceFeed));

        vm.deal(ALICE, 100 ether);
        vm.deal(BOB, 100 ether);
    }

    /*//////////////////////////////////////////////////////////////
                              CONSTRUCTOR
    //////////////////////////////////////////////////////////////*/

    function test_InitialState() public view {
        assertEq(fundMe.getOwner(), OWNER);
        assertEq(fundMe.getVersion(), 1);
        assertEq(fundMe.getBalance(), 0);
        assertEq(fundMe.getFundersCount(), 0);
        assertEq(fundMe.getMinimumUsd(), MIN_USD);
        assertEq(fundMe.getPriceFeed(), address(priceFeed));
        assertEq(fundMe.getEthUsdPrice(), 3_000e18);
        assertEq(address(fundMe).balance, 0);
    }

    function test_RevertWhen_PriceFeedIsZeroAddress() public {
        vm.expectRevert(FundMe.FundMe__ZeroAddress.selector);
        new FundMe(address(0));
    }

    /*//////////////////////////////////////////////////////////////
                                FUNDING
    //////////////////////////////////////////////////////////////*/

    function test_Fund_SingleContribution() public {
        uint256 expectedUsd = 30e18; // 0.01 ETH * $3,000

        vm.expectEmit(true, false, false, true, address(fundMe));
        emit Funded(ALICE, FUND_AMOUNT, expectedUsd);

        vm.prank(ALICE);
        fundMe.fund{ value: FUND_AMOUNT }();

        assertEq(fundMe.getBalance(), FUND_AMOUNT);
        assertEq(address(fundMe).balance, FUND_AMOUNT);
        assertEq(fundMe.getFundersCount(), 1);
        assertEq(fundMe.getFunder(0), ALICE);
        assertEq(fundMe.getAddressToAmountFunded(ALICE), FUND_AMOUNT);
        assertEq(fundMe.getEthUsdValue(FUND_AMOUNT), expectedUsd);
    }

    function test_RevertWhen_ContributionBelowMinimum() public {
        uint256 tooSmallUsd = 4.8e18;

        vm.expectRevert(abi.encodeWithSelector(FundMe.FundMe__InsufficientFunds.selector, tooSmallUsd, MIN_USD));
        vm.prank(ALICE);
        fundMe.fund{ value: BELOW_MIN_AMOUNT }();
    }

    function test_RevertWhen_ZeroValueSent() public {
        vm.expectRevert(abi.encodeWithSelector(FundMe.FundMe__InsufficientFunds.selector, 0, MIN_USD));
        vm.prank(ALICE);
        fundMe.fund{ value: 0 }();
    }

    function test_Fund_ExactlyMinimumUsdIsAccepted() public {
        // 5 USD at $3,000 => 0.001666666666666666 ETH (rounded up by 1 wei)
        uint256 minEth = (MIN_USD * 1e18) / 3_000e18 + 1;
        assertGe(fundMe.getEthUsdValue(minEth), MIN_USD);

        vm.prank(ALICE);
        fundMe.fund{ value: minEth }();

        assertEq(fundMe.getFundersCount(), 1);
        assertGe(fundMe.getEthUsdValue(fundMe.getAddressToAmountFunded(ALICE)), MIN_USD);
    }

    function test_MultipleFundersAreTracked() public {
        vm.prank(ALICE);
        fundMe.fund{ value: FUND_AMOUNT }();
        vm.prank(BOB);
        fundMe.fund{ value: 0.02 ether }();

        assertEq(fundMe.getFundersCount(), 2);
        assertEq(fundMe.getFunder(0), ALICE);
        assertEq(fundMe.getFunder(1), BOB);
        assertEq(fundMe.getBalance(), 0.03 ether);

        address[] memory funders = fundMe.getFunders();
        assertEq(funders.length, 2);
        assertEq(funders[1], BOB);
    }

    function test_RepeatFunderIsRecordedOnce() public {
        vm.startPrank(ALICE);
        fundMe.fund{ value: FUND_AMOUNT }();
        fundMe.fund{ value: FUND_AMOUNT }();
        vm.stopPrank();

        assertEq(fundMe.getFundersCount(), 1);
        assertEq(fundMe.getAddressToAmountFunded(ALICE), 0.02 ether);
        assertEq(fundMe.getBalance(), 0.02 ether);
    }

    function test_GetFundersWithAmounts() public {
        vm.prank(ALICE);
        fundMe.fund{ value: FUND_AMOUNT }();
        vm.prank(BOB);
        fundMe.fund{ value: 0.02 ether }();

        FundMe.Funder[] memory funders = fundMe.getFundersWithAmounts();
        assertEq(funders.length, 2);
        assertEq(funders[0].account, ALICE);
        assertEq(funders[0].amount, FUND_AMOUNT);
        assertEq(funders[1].account, BOB);
        assertEq(funders[1].amount, 0.02 ether);
    }

    /*//////////////////////////////////////////////////////////////
                                PRICING
    //////////////////////////////////////////////////////////////*/

    function test_UsdConversionFollowsPriceFeed() public {
        priceFeed.updateAnswer(2_000e8);

        assertEq(fundMe.getEthUsdPrice(), 2_000e18);
        assertEq(fundMe.getEthUsdValue(1 ether), 2_000e18);
        assertEq(fundMe.getMinimumEthAmount(), 0.0025 ether);
    }

    function test_RevertWhen_PriceFeedAnswerIsZeroOrNegative() public {
        priceFeed.updateAnswer(0);
        vm.expectRevert(FundMe.FundMe__InvalidPriceFeed.selector);
        fundMe.getEthUsdPrice();

        priceFeed.updateAnswer(-1);
        vm.expectRevert(FundMe.FundMe__InvalidPriceFeed.selector);
        fundMe.getEthUsdPrice();
    }

    function test_RevertWhen_PriceFeedIsStale() public {
        vm.warp(block.timestamp + 2 hours + 1);

        vm.expectRevert(FundMe.FundMe__InvalidPriceFeed.selector);
        vm.prank(ALICE);
        fundMe.fund{ value: FUND_AMOUNT }();
    }

    function test_Fund_SucceedsWithFreshPriceAfterStalenessBoundary() public {
        vm.warp(block.timestamp + 2 hours - 1);
        priceFeed.updateAnswer(3_000e8);

        vm.prank(ALICE);
        fundMe.fund{ value: FUND_AMOUNT }();
        assertEq(fundMe.getFundersCount(), 1);
    }

    /*//////////////////////////////////////////////////////////////
                               WITHDRAW
    //////////////////////////////////////////////////////////////*/

    function test_RevertWhen_NonOwnerWithdraws() public {
        vm.prank(ALICE);
        fundMe.fund{ value: FUND_AMOUNT }();

        vm.expectRevert(FundMe.FundMe__NotOwner.selector);
        vm.prank(ALICE);
        fundMe.withdraw();
    }

    function test_RevertWhen_WithdrawingEmptyBalance() public {
        vm.expectRevert(FundMe.FundMe__NothingToWithdraw.selector);
        vm.prank(OWNER);
        fundMe.withdraw();
    }

    function test_OwnerWithdrawTransfersBalanceAndResetsState() public {
        vm.prank(ALICE);
        fundMe.fund{ value: FUND_AMOUNT }();
        vm.prank(BOB);
        fundMe.fund{ value: 0.02 ether }();

        uint256 contractBalance = fundMe.getBalance();
        uint256 ownerBalanceBefore = OWNER.balance;

        vm.expectEmit(true, false, false, true, address(fundMe));
        emit Withdrawn(OWNER, contractBalance);

        vm.prank(OWNER);
        fundMe.withdraw();

        assertEq(OWNER.balance, ownerBalanceBefore + contractBalance);
        assertEq(fundMe.getBalance(), 0);
        assertEq(fundMe.getFundersCount(), 0);
        assertEq(fundMe.getAddressToAmountFunded(ALICE), 0);
        assertEq(fundMe.getAddressToAmountFunded(BOB), 0);
    }

    function test_FundingAfterWithdrawStartsFreshRoster() public {
        vm.prank(ALICE);
        fundMe.fund{ value: FUND_AMOUNT }();

        vm.prank(OWNER);
        fundMe.withdraw();

        vm.prank(ALICE);
        fundMe.fund{ value: FUND_AMOUNT }();

        assertEq(fundMe.getFundersCount(), 1);
        assertEq(fundMe.getFunder(0), ALICE);
        assertEq(fundMe.getAddressToAmountFunded(ALICE), FUND_AMOUNT);
    }

    function test_RevertWhen_EthIsSentDirectly() public {
        vm.deal(address(this), 1 ether);
        (bool success,) = address(fundMe).call{ value: 1 ether }("");
        assertFalse(success);
        assertEq(fundMe.getBalance(), 0);
    }

    function test_WithdrawRestoresFullBalanceWithManyFunders() public {
        for (uint256 i = 0; i < 10; i++) {
            address funder = address(uint160(1000 + i));
            vm.deal(funder, 1 ether);
            vm.prank(funder);
            fundMe.fund{ value: FUND_AMOUNT }();
        }
        assertEq(fundMe.getFundersCount(), 10);

        uint256 balance = fundMe.getBalance();
        vm.prank(OWNER);
        fundMe.withdraw();

        assertEq(fundMe.getBalance(), 0);
        assertEq(OWNER.balance, balance);
    }

    receive() external payable { }
}
