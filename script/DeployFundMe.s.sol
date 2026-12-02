// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import { Script, console } from "forge-std/Script.sol";
import { FundMe } from "../contracts/FundMe.sol";
import { HelperConfig } from "./HelperConfig.s.sol";

/**
 * @title DeployFundMe
 * @notice Deploys FundMe with the correct ETH/USD feed for the target chain.
 *
 * Local:  forge script script/DeployFundMe.s.sol
 * Sepolia: forge script script/DeployFundMe.s.sol --rpc-url $SEPOLIA_RPC_URL \
 *            --account fundflow --broadcast --verify
 */
contract DeployFundMe is Script {
    function run() external returns (FundMe fundMe, HelperConfig.NetworkConfig memory config) {
        HelperConfig helperConfig = new HelperConfig();
        config = helperConfig.getActiveNetworkConfig();

        vm.startBroadcast();
        fundMe = new FundMe(config.priceFeed);
        vm.stopBroadcast();

        console.log("FundMe deployed at:", address(fundMe));
        console.log("Network:", config.networkName);
        console.log("Chain ID:", config.chainId);
        console.log("ETH/USD feed:", config.priceFeed);
        console.log("Owner:", fundMe.getOwner());
    }
}
