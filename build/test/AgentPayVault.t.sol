// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import "forge-std/Test.sol";
import {AgentPayVault} from "../src/AgentPayVault.sol";
import {MockUSD8} from "./MockUSD8.sol";

/// @notice Unit tests for AgentPayVault (local anvil, MockUSD8).
contract AgentPayVaultTest is Test {
    MockUSD8 token;
    AgentPayVault vault;
    address owner = makeAddr("owner");
    address agent = makeAddr("agent");
    address agent2 = makeAddr("agent2");
    address merchant = makeAddr("merchant");
    address other = makeAddr("other");

    uint256 constant DAY = 1 days;

    function setUp() public {
        token = new MockUSD8();
        vault = new AgentPayVault(address(token), owner);
        token.mint(owner, 1_000_000e6);
        vm.prank(owner);
        token.approve(address(vault), type(uint256).max);
    }

    function _fundAndGrant(uint256 depositAmt, uint256 cap, uint256 maxPer, address[] memory payees)
        internal
        returns (bytes32 sid)
    {
        vm.prank(owner);
        vault.deposit(depositAmt);
        vm.prank(owner);
        sid = vault.grantSession(agent, cap, block.timestamp + DAY, maxPer, payees);
    }

    function _payees(address a) internal pure returns (address[] memory p) {
        p = new address[](1);
        p[0] = a;
    }

    function testDepositGrantPay() public {
        bytes32 sid = _fundAndGrant(100e6, 10e6, 5e6, _payees(merchant));
        vm.prank(agent);
        vault.pay(sid, merchant, 3e6, "api-call #1");
        assertEq(token.balanceOf(merchant), 3e6);
        assertEq(vault.remainingOf(sid), 7e6);
        assertEq(vault.vaultBalance(), 97e6);
        AgentPayVault.Session memory s = vault.sessionOf(sid);
        assertEq(s.spent, 3e6);
        assertEq(s.agent, agent);
        assertFalse(s.revoked);
    }

    function testPayOverCapReverts() public {
        bytes32 sid = _fundAndGrant(100e6, 10e6, 10e6, _payees(merchant));
        vm.prank(agent);
        vault.pay(sid, merchant, 6e6, "first");
        vm.prank(agent);
        vm.expectRevert(AgentPayVault.AmountExceedsCap.selector);
        vault.pay(sid, merchant, 5e6, "over cap");
    }

    function testPayAfterExpiryReverts() public {
        bytes32 sid = _fundAndGrant(100e6, 10e6, 5e6, _payees(merchant));
        vm.warp(block.timestamp + DAY + 1);
        vm.prank(agent);
        vm.expectRevert(AgentPayVault.SessionExpired.selector);
        vault.pay(sid, merchant, 1e6, "too late");
    }

    function testPayOverMaxPerPaymentReverts() public {
        bytes32 sid = _fundAndGrant(100e6, 10e6, 5e6, _payees(merchant));
        vm.prank(agent);
        vm.expectRevert(AgentPayVault.AmountExceedsMaxPerPayment.selector);
        vault.pay(sid, merchant, 6e6, "too big");
    }

    function testPayByNonAgentReverts() public {
        bytes32 sid = _fundAndGrant(100e6, 10e6, 5e6, _payees(merchant));
        vm.prank(other);
        vm.expectRevert(AgentPayVault.NotAgent.selector);
        vault.pay(sid, merchant, 1e6, "intruder");
    }

    function testPayToNonAllowlistedReverts() public {
        bytes32 sid = _fundAndGrant(100e6, 10e6, 5e6, _payees(merchant));
        vm.prank(agent);
        vm.expectRevert(AgentPayVault.PayeeNotAllowed.selector);
        vault.pay(sid, other, 1e6, "not allowed");
    }

    function testPayWithoutAllowlistAllowsAnyPayee() public {
        address[] memory noList = new address[](0);
        bytes32 sid = _fundAndGrant(100e6, 10e6, 5e6, noList);
        vm.prank(agent);
        vault.pay(sid, other, 2e6, "open session");
        assertEq(token.balanceOf(other), 2e6);
    }

    function testRevokeBlocksPay() public {
        bytes32 sid = _fundAndGrant(100e6, 10e6, 5e6, _payees(merchant));
        vm.prank(owner);
        vault.revokeSession(sid);
        vm.prank(agent);
        vm.expectRevert(AgentPayVault.SessionIsRevoked.selector);
        vault.pay(sid, merchant, 1e6, "after revoke");
    }

    function testTopUp() public {
        bytes32 sid = _fundAndGrant(100e6, 10e6, 10e6, _payees(merchant));
        vm.prank(agent);
        vault.pay(sid, merchant, 9e6, "almost all");
        vm.prank(owner);
        vault.topUpSession(sid, 5e6);
        assertEq(vault.remainingOf(sid), 6e6);
        vm.prank(agent);
        vault.pay(sid, merchant, 5e6, "after topup");
        assertEq(vault.remainingOf(sid), 1e6);
    }

    function testWithdraw() public {
        _fundAndGrant(100e6, 10e6, 5e6, _payees(merchant));
        uint256 ownerBefore = token.balanceOf(owner);
        vm.prank(owner);
        vault.withdraw(40e6);
        assertEq(token.balanceOf(owner), ownerBefore + 40e6);
        assertEq(vault.vaultBalance(), 60e6);
    }

    function testDepositWithoutApprovalReverts() public {
        MockUSD8 fresh = new MockUSD8();
        AgentPayVault freshVault = new AgentPayVault(address(fresh), owner);
        fresh.mint(owner, 10e6);
        // no approve on purpose
        vm.prank(owner);
        vm.expectRevert(bytes("NO_ALLOWANCE"));
        freshVault.deposit(10e6);
    }

    function testGrantInvalidParams() public {
        vm.prank(owner);
        vm.expectRevert(AgentPayVault.InvalidCap.selector);
        vault.grantSession(agent, 0, block.timestamp + DAY, 1e6, _payees(merchant));
        vm.prank(owner);
        vm.expectRevert(AgentPayVault.InvalidExpiry.selector);
        vault.grantSession(agent, 10e6, block.timestamp - 1, 1e6, _payees(merchant));
        vm.prank(owner);
        vm.expectRevert(AgentPayVault.InvalidMaxPerPayment.selector);
        vault.grantSession(agent, 10e6, block.timestamp + DAY, 0, _payees(merchant));
        vm.prank(owner);
        vm.expectRevert(AgentPayVault.InvalidMaxPerPayment.selector);
        vault.grantSession(agent, 10e6, block.timestamp + DAY, 11e6, _payees(merchant));
    }

    function testSessionsIndependent() public {
        vm.prank(owner);
        vault.deposit(100e6);
        vm.prank(owner);
        bytes32 sid1 = vault.grantSession(agent, 10e6, block.timestamp + DAY, 10e6, _payees(merchant));
        vm.prank(owner);
        bytes32 sid2 = vault.grantSession(agent2, 10e6, block.timestamp + DAY, 10e6, _payees(merchant));
        assertTrue(sid1 != sid2);
        vm.prank(agent);
        vault.pay(sid1, merchant, 10e6, "drain session 1");
        assertEq(vault.remainingOf(sid1), 0);
        assertEq(vault.remainingOf(sid2), 10e6);
        vm.prank(agent2);
        vault.pay(sid2, merchant, 4e6, "session 2 still works");
        assertEq(token.balanceOf(merchant), 14e6);
    }
}
