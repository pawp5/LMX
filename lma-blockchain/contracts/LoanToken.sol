// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {ERC20, IERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {IdentityRegistry} from "./IdentityRegistry.sol";
import {LoanFactory} from "./LoanFactory.sol";

contract LoanToken is ERC20, Ownable {
    
    // Loan Metadata 
    // enum LoanType { PARTICIPATION, ASSIGNMENT }
    
    struct LoanTerms {
        string borrowerName;      // e.g., "Tesla Inc."
        uint256 totalLoanAmount;  // e.g., 100,000,000 USDC
        uint256 interestRate;     // Basis points: 500 = 5.00%
        uint256 maturityDate;     // Timestamp
        string legalDocHash;      // IPFS Hash of the Credit Agreement
        // LoanType loanType;        // Assignment vs Participation
    }

    LoanTerms public terms;
    IdentityRegistry public registry;
    LoanFactory public factory;
    IERC20 public USDC; // The Stablecoin used for repayment (USDC)

    // Repayment Logic (The Waterfall)
    uint256 public totalDividendsDistributed;
    mapping(address => uint256) public withdrawnDividends;
    // Simple "Points per Share" tracking for accurate dividend distribution
    uint256 private constant MAGNITUDE = 2**128;
    uint256 private pointsPerShare;
    mapping(address => int256) private pointsCorrection;

    event PaymentReceived(uint256 amount);
    event DividendClaimed(address indexed holder, uint256 amount);

    constructor(
        string memory _name, 
        string memory _symbol, 
        address _registry,
        address _factory,
        address _token,
        LoanTerms memory _terms,
        address _admin
    ) ERC20(_name, _symbol) Ownable(_admin) {
        registry = IdentityRegistry(_registry);
        USDC = IERC20(_token);
        terms = _terms;
        factory = LoanFactory(_factory);
    }

    // --- COMPLIANCE HOOK ---
    // This function runs BEFORE every transfer.
    // If the recipient is not in the Registry, it REVERTS.
    function _update(address from, address to, uint256 value) internal override {
        if (from != address(0) && to != address(0)) { // Skip checks for minting/burning
            require(registry.checkVerification(to), "Compliance: Buyer is not Verified");
            require(registry.checkVerification(from), "Compliance: Seller is not Verified");
        }
        
        // Update dividend corrections before moving tokens
        if (from != address(0)) {
            pointsCorrection[from] += int256(value * pointsPerShare);
        }
        if (to != address(0)) {
            pointsCorrection[to] -= int256(value * pointsPerShare);
        }

        super._update(from, to, value);
    }

    function mint(address owner, uint256 amount) external {
        require(msg.sender == address(factory));
        _mint(owner, amount);
    }

    // --- AGENT BRIDGE (REPAYMENT) ---
    
    // The Agent calls this when Tesla sends fiat.
    // They send USDC to this contract to distribute to token holders.
    function distributePayment(uint256 amount) external {
        require(totalSupply() > 0, "No tokens exist");
        require(USDC.transferFrom(msg.sender, address(this), amount), "Transfer failed");

        pointsPerShare += (amount * MAGNITUDE) / totalSupply();
        totalDividendsDistributed += amount;
        
        emit PaymentReceived(amount);
    }

    // View how much a bank can claim
    function claimable(address _user) public view returns (uint256) {
        int256 accumulated = int256(balanceOf(_user) * pointsPerShare);
        uint256 owed = uint256(accumulated + pointsCorrection[_user]) / MAGNITUDE;
        return owed - withdrawnDividends[_user];
    }

    // Bank calls this to get their cash
    function claimPayment() external {
        uint256 payout = claimable(msg.sender);
        require(payout > 0, "Nothing to claim");

        withdrawnDividends[msg.sender] += payout;
        require(USDC.transfer(msg.sender, payout), "Transfer failed");

        emit DividendClaimed(msg.sender, payout);
    }
}