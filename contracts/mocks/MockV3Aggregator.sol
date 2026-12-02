// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import { AggregatorV3Interface } from "../interfaces/AggregatorV3Interface.sol";

/**
 * @title MockV3Aggregator
 * @notice Chainlink aggregator test double for local (Anvil / Foundry) runs.
 */
contract MockV3Aggregator is AggregatorV3Interface {
    uint8 private immutable i_decimals;
    int256 private s_answer;
    uint256 private s_updatedAt;
    uint80 private s_roundId;

    constructor(uint8 decimals_, int256 initialAnswer) {
        i_decimals = decimals_;
        s_answer = initialAnswer;
        s_updatedAt = block.timestamp;
        s_roundId = 1;
    }

    function decimals() external view returns (uint8) {
        return i_decimals;
    }

    function description() external pure returns (string memory) {
        return "Mock ETH / USD";
    }

    function version() external pure returns (uint256) {
        return 4;
    }

    function latestRoundData()
        external
        view
        returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound)
    {
        return (s_roundId, s_answer, s_updatedAt, s_updatedAt, s_roundId);
    }

    function getRoundData(uint80 roundId) external view returns (uint80, int256, uint256, uint256, uint80) {
        return (roundId, s_answer, s_updatedAt, s_updatedAt, s_roundId);
    }

    function updateAnswer(int256 newAnswer) external {
        s_answer = newAnswer;
        s_updatedAt = block.timestamp;
        s_roundId += 1;
    }

    function updateRoundData(uint80 roundId, int256 newAnswer, uint256 timestamp) external {
        s_roundId = roundId;
        s_answer = newAnswer;
        s_updatedAt = timestamp;
    }
}
