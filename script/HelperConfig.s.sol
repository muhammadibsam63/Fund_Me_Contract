// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import { Script } from "forge-std/Script.sol";
import { MockV3Aggregator } from "../contracts/mocks/MockV3Aggregator.sol";

/**
 * @title HelperConfig
 * @notice Resolves the network-specific Chainlink ETH/USD feed for deployments.
 * @dev Sepolia uses the live Chainlink aggregator; local chains (Anvil / Foundry) get a mock.
 */
contract HelperConfig is Script {
    /*//////////////////////////////////////////////////////////////
                               CONSTANTS
    //////////////////////////////////////////////////////////////*/

    uint256 public constant SEPOLIA_CHAIN_ID = 11_155_111;
    uint256 public constant LOCAL_CHAIN_ID = 31_337;

    /// @dev Chainlink ETH/USD aggregator on Sepolia.
    address public constant SEPOLIA_ETH_USD_FEED = 0x694AA1769357215DE4FAC081bf1f309aDC325306;

    uint8 public constant MOCK_DECIMALS = 8;
    int256 public constant MOCK_INITIAL_PRICE = 3_000e8; // $3,000.00

    /*//////////////////////////////////////////////////////////////
                                 ERRORS
    //////////////////////////////////////////////////////////////*/

    error HelperConfig__UnsupportedChain(uint256 chainId);

    struct NetworkConfig {
        address priceFeed;
        uint256 chainId;
        string networkName;
    }

    NetworkConfig private s_activeNetworkConfig;

    constructor() {
        if (block.chainid == SEPOLIA_CHAIN_ID) {
            s_activeNetworkConfig = getSepoliaConfig();
        } else if (block.chainid == LOCAL_CHAIN_ID) {
            s_activeNetworkConfig = getOrCreateLocalConfig();
        } else {
            revert HelperConfig__UnsupportedChain(block.chainid);
        }
    }

    function getActiveNetworkConfig() public view returns (NetworkConfig memory) {
        return s_activeNetworkConfig;
    }

    function getSepoliaConfig() public pure returns (NetworkConfig memory) {
        return NetworkConfig({ priceFeed: SEPOLIA_ETH_USD_FEED, chainId: SEPOLIA_CHAIN_ID, networkName: "sepolia" });
    }

    function getOrCreateLocalConfig() public returns (NetworkConfig memory) {
        if (s_activeNetworkConfig.priceFeed != address(0)) {
            return s_activeNetworkConfig;
        }

        vm.startBroadcast();
        MockV3Aggregator mock = new MockV3Aggregator(MOCK_DECIMALS, MOCK_INITIAL_PRICE);
        vm.stopBroadcast();

        return NetworkConfig({ priceFeed: address(mock), chainId: LOCAL_CHAIN_ID, networkName: "anvil" });
    }
}
