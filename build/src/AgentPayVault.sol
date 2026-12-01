// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

/// @title AgentPayVault — session-scoped tUSD8 spending for AI agents.
/// @notice A human owner deposits tUSD8, then grants time-bounded, capped
/// spending sessions to agent addresses. The agent can only pay within its
/// cap, before expiry, under a per-payment max, and (if set) only to
/// allowlisted payees. The owner can top up, revoke, and withdraw anytime.
/// Every action is an on-chain event — a full audit trail.
/// @dev Built for the Aevum Builder Challenge #1 (QDay), Native AI Assistants
/// track. All amounts are in the token's base units (tUSD8: 6 decimals).
/// No external dependencies; no delegatecall; no upgradeability.
interface IERC20 {
    function transfer(address to, uint256 amount) external returns (bool);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
    function balanceOf(address account) external view returns (uint256);
}

contract AgentPayVault {
    IERC20 public immutable token;
    address public immutable owner;
    uint256 public nonce;

    struct Session {
        address agent;
        uint256 cap;
        uint256 spent;
        uint256 expiresAt;
        uint256 maxPerPayment;
        bool revoked;
        bool hasAllowlist;
    }

    mapping(bytes32 => Session) public sessions;
    mapping(bytes32 => mapping(address => bool)) public allowedPayee;

    event Deposited(address indexed owner, uint256 amount);
    event SessionGranted(
        bytes32 indexed sessionId, address indexed agent, uint256 cap, uint256 expiresAt, uint256 maxPerPayment
    );
    event Payment(
        bytes32 indexed sessionId,
        address indexed agent,
        address indexed payee,
        uint256 amount,
        string memo,
        uint256 remaining
    );
    event SessionRevoked(bytes32 indexed sessionId);
    event SessionToppedUp(bytes32 indexed sessionId, uint256 additionalCap, uint256 newCap);
    event Withdrawn(address indexed owner, uint256 amount);

    error NotOwner();
    error NotAgent();
    error SessionIsRevoked();
    error SessionExpired();
    error AmountExceedsMaxPerPayment();
    error AmountExceedsCap();
    error PayeeNotAllowed();
    error InsufficientVaultBalance();
    error InvalidCap();
    error InvalidMaxPerPayment();
    error InvalidExpiry();
    error InvalidAmount();
    error TransferFailed();

    bool private locked;

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    modifier nonReentrant() {
        require(!locked, "REENTRANCY");
        locked = true;
        _;
        locked = false;
    }

    constructor(address token_, address owner_) {
        require(token_ != address(0), "ZERO_TOKEN");
        require(owner_ != address(0), "ZERO_OWNER");
        token = IERC20(token_);
        owner = owner_;
    }

    /// @notice Owner funds the vault. Requires a prior ERC-20 approval.
    function deposit(uint256 amount) external onlyOwner nonReentrant {
        if (amount == 0) revert InvalidAmount();
        if (!token.transferFrom(msg.sender, address(this), amount)) revert TransferFailed();
        emit Deposited(msg.sender, amount);
    }

    /// @notice Owner grants a spending session to an agent.
    /// @param payees Allowlist; empty array means any payee is allowed.
    function grantSession(
        address agent,
        uint256 cap,
        uint256 expiresAt,
        uint256 maxPerPayment,
        address[] calldata payees
    ) external onlyOwner returns (bytes32 sessionId) {
        if (agent == address(0)) revert NotAgent();
        if (cap == 0) revert InvalidCap();
        if (expiresAt <= block.timestamp) revert InvalidExpiry();
        if (maxPerPayment == 0 || maxPerPayment > cap) revert InvalidMaxPerPayment();
        sessionId = keccak256(abi.encodePacked(owner, agent, nonce));
        nonce++;
        sessions[sessionId] = Session({
            agent: agent,
            cap: cap,
            spent: 0,
            expiresAt: expiresAt,
            maxPerPayment: maxPerPayment,
            revoked: false,
            hasAllowlist: payees.length > 0
        });
        for (uint256 i = 0; i < payees.length; i++) {
            allowedPayee[sessionId][payees[i]] = true;
        }
        emit SessionGranted(sessionId, agent, cap, expiresAt, maxPerPayment);
    }

    /// @notice The session's agent pays a payee from the vault's funds.
    /// State is updated before the token transfer (checks-effects-interactions).
    function pay(bytes32 sessionId, address payee, uint256 amount, string calldata memo)
        external
        nonReentrant
    {
        Session storage s = sessions[sessionId];
        if (msg.sender != s.agent) revert NotAgent();
        if (s.revoked) revert SessionIsRevoked();
        if (block.timestamp >= s.expiresAt) revert SessionExpired();
        if (amount == 0 || amount > s.maxPerPayment) revert AmountExceedsMaxPerPayment();
        if (s.spent + amount > s.cap) revert AmountExceedsCap();
        if (s.hasAllowlist && !allowedPayee[sessionId][payee]) revert PayeeNotAllowed();
        if (token.balanceOf(address(this)) < amount) revert InsufficientVaultBalance();
        s.spent += amount;
        if (!token.transfer(payee, amount)) revert TransferFailed();
        emit Payment(sessionId, msg.sender, payee, amount, memo, s.cap - s.spent);
    }

    /// @notice Owner instantly revokes a session (e.g. compromised agent key).
    function revokeSession(bytes32 sessionId) external onlyOwner {
        sessions[sessionId].revoked = true;
        emit SessionRevoked(sessionId);
    }

    /// @notice Owner raises a session's cap.
    function topUpSession(bytes32 sessionId, uint256 additionalCap) external onlyOwner {
        if (additionalCap == 0) revert InvalidAmount();
        Session storage s = sessions[sessionId];
        if (s.revoked) revert SessionIsRevoked();
        s.cap += additionalCap;
        emit SessionToppedUp(sessionId, additionalCap, s.cap);
    }

    /// @notice Owner pulls funds back out of the vault.
    function withdraw(uint256 amount) external onlyOwner nonReentrant {
        if (amount == 0) revert InvalidAmount();
        if (token.balanceOf(address(this)) < amount) revert InsufficientVaultBalance();
        if (!token.transfer(owner, amount)) revert TransferFailed();
        emit Withdrawn(owner, amount);
    }

    function sessionOf(bytes32 sessionId) external view returns (Session memory) {
        return sessions[sessionId];
    }

    function remainingOf(bytes32 sessionId) external view returns (uint256) {
        Session storage s = sessions[sessionId];
        return s.cap - s.spent;
    }

    function vaultBalance() external view returns (uint256) {
        return token.balanceOf(address(this));
    }
}
