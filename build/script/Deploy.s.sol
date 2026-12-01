// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import "forge-std/Script.sol";
import {AgentPayVault} from "../src/AgentPayVault.sol";

/// @notice Deploy AgentPayVault to Aevum testnet (chain 44005).
/// @dev NOT RUN in phase 1 — deployment needs Eki's explicit approval plus
/// a dedicated TESTNET deployer wallet (fresh MetaMask, never a main wallet).
/// Usage (only after approval):
///   export DEPLOY_OWNER=<owner address>
///   forge script build/script/Deploy.s.sol --rpc-url https://rpc-test.qday.info \
///     --account aevum-deployer --broadcast --legacy
contract Deploy is Script {
    address constant TUSD8 = 0x456569838f1d43009A91ebA4263147Afd7233483;

    function run() external {
        address owner = vm.envAddress("DEPLOY_OWNER");
        vm.startBroadcast();
        AgentPayVault vault = new AgentPayVault(TUSD8, owner);
        vm.stopBroadcast();
        console.log("AgentPayVault deployed at:", address(vault));
        console.log("token (tUSD8):", TUSD8);
        console.log("owner:", owner);
    }
}
