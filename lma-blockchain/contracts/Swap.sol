// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

// We need to talk to the LoanToken to check if it is valid
interface ILoanToken {
    function registry() external view returns (address);
}

// We need to talk to the Registry to check if the Buyer is allowed
interface IIdentityRegistry {
    function checkVerification(address _user) external view returns (bool);
}

contract AtomicSwap is ReentrancyGuard {

    // order structure
    struct Order {
        uint256 id;
        address seller;          // Who is selling (Bank A)
        address loanToken;       // The Loan Contract Address (e.g., Tesla Loan)
        uint256 loanAmount;      // How many tokens to sell
        uint256 usdcAmount;   // How much cash they want (Price)
        bool isActive;           // Is this order still open?
    }

    IERC20 public USDC;
    uint256 public nextOrderId;
    mapping(uint256 => Order) public orders;

    // Events to help the Frontend update the Dashboard
    event OrderCreated(uint256 indexed orderId, address indexed seller, address loanToken, uint256 loanAmount, uint256 price);
    event OrderFilled(uint256 indexed orderId, address indexed buyer);
    event OrderCancelled(uint256 indexed orderId);

    constructor(address _usdc) {
        USDC = IERC20(_usdc);
    }

    // THE SELLER'S ACTION - Listing a Loan
    function createOrder(
        address _loanToken,
        uint256 _loanAmount,
        uint256 _usdcAmount
    ) external nonReentrant
    returns (uint256) {
        require(_loanAmount > 0, "Cannot sell 0 tokens");
        
        // 1. Transfer the Loan Tokens from Seller -> This Contract (Escrow)
        // Note: Seller must first call `approve()` on the LoanToken contract!
        bool success = IERC20(_loanToken).transferFrom(msg.sender, address(this), _loanAmount);
        require(success, "Transfer of Loan Failed");

        // 2. Create the Order in the "Book"
        uint256 orderId = nextOrderId;
        orders[orderId] = Order({
            id: orderId,
            seller: msg.sender,
            loanToken: _loanToken,
            loanAmount: _loanAmount,
            usdcAmount: _usdcAmount,
            isActive: true
        });

        nextOrderId++;

        emit OrderCreated(orderId, msg.sender, _loanToken, _loanAmount, _usdcAmount);
        return orderId;
    }

    // THE BUYER'S ACTION - Buying the Loan
    function executeOrder(uint256 _orderId) external nonReentrant {
        Order storage order = orders[_orderId];
        
        require(order.isActive, "Order is not active");
        require(msg.sender != order.seller, "Cannot buy your own order");

        // fetch the Registry from the Loan Token
        address registryAddress = ILoanToken(order.loanToken).registry();
        IIdentityRegistry registry = IIdentityRegistry(registryAddress);
        
        // We verify the BUYER (msg.sender) is whitelisted
        require(registry.checkVerification(msg.sender), "Compliance: Buyer not verified");

        // --- THE SETTLEMENT (Atomic Swap) ---
        
        // 1. Mark order as closed first (Reentrancy protection)
        order.isActive = false;

        // 2. Take Cash from Buyer -> Send to Seller
        // Note: Buyer must first call `approve()` on the USDC contract!
        bool paySuccess = USDC.transferFrom(msg.sender, order.seller, order.usdcAmount);
        require(paySuccess, "Payment Failed");

        // 3. Release Loan Tokens from Escrow -> Send to Buyer
        bool loanSuccess = IERC20(order.loanToken).transfer(msg.sender, order.loanAmount);
        require(loanSuccess, "Loan Transfer Failed");

        emit OrderFilled(_orderId, msg.sender);
    }

    // CANCEL ORDER - If Bank A changes their mind
    function cancelOrder(uint256 _orderId) external nonReentrant {
        Order storage order = orders[_orderId];
        require(msg.sender == order.seller, "Only seller can cancel");
        require(order.isActive, "Order already closed");

        order.isActive = false;

        // Return the tokens to the seller
        IERC20(order.loanToken).transfer(order.seller, order.loanAmount);
        
        emit OrderCancelled(_orderId);
    }
}