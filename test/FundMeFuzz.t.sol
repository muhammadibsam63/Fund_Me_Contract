// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import { Test } from "forge-std/Test.sol";
import { FundMe } from "../contracts/FundMe.sol";
import { MockV3Aggregator } from "../contracts/mocks/MockV3Aggregator.sol";

/**
 * @title FundMeFuzzTest
 * @notice Property-based tests over contribution size, price and funder count.
 */
contract FundMeFuzzTest is Test {
    FundMe private fundMe;
    MockV3Aggregator private priceFeed;

    address private constant OWNER = address(0xA11CE);
    address private constant ALICE = address(0xB0B);

    uint8 private constant DECIMALS = 8;
    int256 private constant INITIAL_PRICE = 3_000e8;
    uint256 private constant MIN_USD = 5e18;
    uint256 private constant PRICE_18 = uint256(INITIAL_PRICE) * 1e10; // 8-decimal feed -> 18 decimals

    function setUp() public {
        vm.prank(OWNER);
        priceFeed = new MockV3Aggregator(DECIMALS, INITIAL_PRICE);

        vm.prank(OWNER);
        fundMe = new FundMe(address(priceFeed));

        vm.deal(ALICE, 1_000_000 ether);
    }

    function testFuzz_FundAcceptsAnyValueAboveMinimum(uint96 rawAmount) public {
        uint256 minEth = (MIN_USD * 1e18) / PRICE_18 + 1;
        uint256 amount = bound(uint256(rawAmount), minEth, 1_000 ether);

        vm.prank(ALICE);
        fundMe.fund{ value: amount }();

        assertEq(fundMe.getAddressToAmountFunded(ALICE), amount);
        assertEq(fundMe.getBalance(), amount);
        assertEq(fundMe.getFundersCount(), 1);
        assertGe(fundMe.getEthUsdValue(amount), MIN_USD);
    }

    function testFuzz_AnyValueBelowMinimumReverts(uint96 rawAmount) public {
        uint256 minEth = (MIN_USD * 1e18) / PRICE_18;
        uint256 tooSmall = bound(uint256(rawAmount), 0, minEth - 1);
        vm.assume(fundMe.getEthUsdValue(tooSmall) < MIN_USD);

        vm.expectRevert(
            abi.encodeWithSelector(FundMe.FundMe__InsufficientFunds.selector, fundMe.getEthUsdValue(tooSmall), MIN_USD)
        );
        vm.prank(ALICE);
        fundMe.fund{ value: tooSmall }();
    }

    function testFuzz_UsdConversionIsLinear(uint96 rawAmount, uint64 rawPrice) public {
        uint256 price = bound(uint256(rawPrice), 1e6, 100_000e8); // $0.01 .. $100,000
        uint256 amount = bound(uint256(rawAmount), 0, 10_000 ether);
        priceFeed.updateAnswer(int256(price));

        uint256 expected = (amount * price * 1e18) / 1e8 / 1e18; // 8-decimal feed -> 18-decimal USD
        assertEq(fundMe.getEthUsdValue(amount), expected);
    }

    function testFuzz_WithdrawReturnsEveryWeiToOwner(uint96 rawAmount, uint8 funderCount) public {
        uint256 count = bound(uint256(funderCount), 1, 8);
        uint256 minEth = (MIN_USD * 1e18) / PRICE_18 + 1;
        uint256 amount = bound(uint256(rawAmount), minEth, 50 ether);
        uint256 total;

        for (uint256 i = 0; i < count; i++) {
            address funder = address(uint160(10_000 + i));
            vm.deal(funder, amount);
            vm.prank(funder);
            fundMe.fund{ value: amount }();
            total += amount;
        }

        uint256 balanceBefore = OWNER.balance;
        vm.prank(OWNER);
        fundMe.withdraw();

        assertEq(fundMe.getBalance(), 0);
        assertEq(OWNER.balance, balanceBefore + total);
        assertEq(fundMe.getFundersCount(), 0);
    }

    function testFuzz_NonOwnerCanNeverWithdraw(address caller) public {
        vm.assume(caller != OWNER);

        vm.prank(ALICE);
        fundMe.fund{ value: 0.01 ether }();

        vm.expectRevert(FundMe.FundMe__NotOwner.selector);
        vm.prank(caller);
        fundMe.withdraw();
    }
}
