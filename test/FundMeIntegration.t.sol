// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import { Test } from "forge-std/Test.sol";
import { FundMe } from "../contracts/FundMe.sol";
import { MockV3Aggregator } from "../contracts/mocks/MockV3Aggregator.sol";
import { HelperConfig } from "../script/HelperConfig.s.sol";

/**
 * @title FundMeIntegrationTest
 * @notice End-to-end flow across deployment, multiple funding rounds, price movement and withdrawal.
 */
contract FundMeIntegrationTest is Test {
    FundMe private fundMe;
    MockV3Aggregator private priceFeed;

    address private constant OWNER = address(0xA11CE);
    address private constant ALICE = address(0xB0B);
    address private constant BOB = address(0xCAFE);
    address private constant CAROL = address(0xD00D);

    uint8 private constant DECIMALS = 8;
    int256 private constant INITIAL_PRICE = 3_000e8;

    function setUp() public {
        vm.prank(OWNER);
        priceFeed = new MockV3Aggregator(DECIMALS, INITIAL_PRICE);

        vm.prank(OWNER);
        fundMe = new FundMe(address(priceFeed));

        vm.deal(ALICE, 50 ether);
        vm.deal(BOB, 50 ether);
        vm.deal(CAROL, 50 ether);
    }

    function test_FullCrowdfundingLifecycle() public {
        // Round 1: three contributions at $3,000/ETH.
        vm.prank(ALICE);
        fundMe.fund{ value: 0.01 ether }();
        vm.prank(BOB);
        fundMe.fund{ value: 0.02 ether }();
        vm.prank(CAROL);
        fundMe.fund{ value: 0.005 ether }();

        assertEq(fundMe.getFundersCount(), 3);
        assertEq(fundMe.getBalance(), 0.035 ether);
        assertEq(fundMe.getEthUsdValue(0.035 ether), 105e18);

        // Round 2: price drops to $2,000. 0.002 ETH is now $4 and must be rejected.
        priceFeed.updateAnswer(2_000e8);
        vm.expectRevert(abi.encodeWithSelector(FundMe.FundMe__InsufficientFunds.selector, 4e18, 5e18));
        vm.prank(ALICE);
        fundMe.fund{ value: 0.002 ether }();

        // 0.003 ETH is $6 and must be accepted from an existing funder.
        vm.prank(ALICE);
        fundMe.fund{ value: 0.003 ether }();

        assertEq(fundMe.getFundersCount(), 3); // roster stays unique
        assertEq(fundMe.getAddressToAmountFunded(ALICE), 0.013 ether);
        assertEq(fundMe.getBalance(), 0.038 ether);

        // Every recorded funder has a non-zero contribution.
        address[] memory funders = fundMe.getFunders();
        for (uint256 i = 0; i < funders.length; i++) {
            assertGt(fundMe.getAddressToAmountFunded(funders[i]), 0);
        }

        // Withdraw: owner receives the exact contract balance, records are cleared.
        uint256 balance = fundMe.getBalance();
        uint256 ownerBalanceBefore = OWNER.balance;

        vm.prank(OWNER);
        fundMe.withdraw();

        assertEq(OWNER.balance, ownerBalanceBefore + balance);
        assertEq(fundMe.getBalance(), 0);
        assertEq(fundMe.getFundersCount(), 0);
        assertEq(fundMe.getAddressToAmountFunded(ALICE), 0);
        assertEq(fundMe.getAddressToAmountFunded(BOB), 0);
        assertEq(fundMe.getAddressToAmountFunded(CAROL), 0);

        // The campaign can be restarted cleanly.
        vm.prank(BOB);
        fundMe.fund{ value: 0.01 ether }();
        assertEq(fundMe.getFundersCount(), 1);
        assertEq(fundMe.getBalance(), 0.01 ether);
    }

    function test_HelperConfigProvidesSepoliaFeed() public {
        uint256 snapshot = vm.snapshotState();
        vm.chainId(11_155_111);

        HelperConfig config = new HelperConfig();
        HelperConfig.NetworkConfig memory network = config.getActiveNetworkConfig();

        assertEq(network.chainId, 11_155_111);
        assertEq(network.priceFeed, 0x694AA1769357215DE4FAC081bf1f309aDC325306);
        assertEq(config.getSepoliaConfig().priceFeed, network.priceFeed);

        vm.revertToState(snapshot);
    }

    function test_HelperConfigDeploysMockOnLocalChain() public {
        HelperConfig config = new HelperConfig();
        HelperConfig.NetworkConfig memory network = config.getActiveNetworkConfig();

        assertEq(network.chainId, 31_337);
        assertTrue(network.priceFeed != address(0));
        assertEq(MockV3Aggregator(network.priceFeed).decimals(), 8);

        FundMe localFundMe = new FundMe(network.priceFeed);
        vm.deal(ALICE, 1 ether);
        vm.prank(ALICE);
        localFundMe.fund{ value: 0.01 ether }();
        assertEq(localFundMe.getAddressToAmountFunded(ALICE), 0.01 ether);
    }
}
