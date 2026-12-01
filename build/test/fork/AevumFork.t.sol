// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import "forge-std/Test.sol";
import {AgentPayVault} from "../../src/AgentPayVault.sol";

interface IERC20Like {
    function approve(address spender, uint256 amount) external returns (bool);
    function transfer(address to, uint256 amount) external returns (bool);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
    function balanceOf(address account) external view returns (uint256);
    function decimals() external view returns (uint8);
}

/// @notice Fork test against the REAL tUSD8 on Aevum testnet.
/// Run: forge test --fork-url https://rpc-test.qday.info --match-path test/fork/*
contract AevumForkTest is Test {
    address constant TUSD8 = 0x456569838f1d43009A91ebA4263147Afd7233483;
    address owner = makeAddr("owner");
    address agent = makeAddr("agent");
    address merchant = makeAddr("merchant");
    AgentPayVault vault;

    function setUp() public {
        vault = new AgentPayVault(TUSD8, owner);
        deal(TUSD8, owner, 1_000e6);
    }

    function testForkRealTokenFlow() public {
        assertEq(IERC20Like(TUSD8).decimals(), 6);
        vm.startPrank(owner);
        IERC20Like(TUSD8).approve(address(vault), 100e6);
        vault.deposit(100e6);
        bytes32 sid =
            vault.grantSession(agent, 10e6, block.timestamp + 1 days, 5e6, new address[](0));
        vm.stopPrank();
        vm.prank(agent);
        vault.pay(sid, merchant, 3e6, "fork-test payment");
        assertEq(IERC20Like(TUSD8).balanceOf(merchant), 3e6);
        assertEq(vault.remainingOf(sid), 7e6);
        assertEq(vault.vaultBalance(), 97e6);
    }
}
