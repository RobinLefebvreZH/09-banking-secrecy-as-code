// SPDX-License-Identifier: Apache-2.0
pragma solidity 0.8.34;

import {Script, console} from "forge-std/Script.sol";
import {HashAnchor} from "../contracts/HashAnchor.sol";

/// @notice Sepolia deployment of HashAnchor. The broadcaster becomes the owner (the institution).
///   forge script script/Deploy.s.sol --rpc-url sepolia --account <name> --broadcast --slow \
///     --skip-simulation --with-gas-price 100000 --priority-gas-price 10000
contract Deploy is Script {
    function run() external {
        require(block.chainid == 11155111, "Sepolia only");
        vm.startBroadcast();
        HashAnchor anchor = new HashAnchor(msg.sender);
        vm.stopBroadcast();
        console.log("HashAnchor", address(anchor));
    }
}
