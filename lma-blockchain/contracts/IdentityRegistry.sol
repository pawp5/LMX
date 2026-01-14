// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";

contract IdentityRegistry is Ownable {
    
    // Mapping from Wallet Address -> Is Verified?
    mapping(address => bool) public isVerified;

    event IdentityUpdated(address indexed wallet, bool status);

    constructor() Ownable(msg.sender) {}

    // Only the Admin can add banks
    function setVerification(address _wallet, bool _status) external onlyOwner {
        isVerified[_wallet] = _status;
        emit IdentityUpdated(_wallet, _status);
    }


    // Helper to check if a user is allowed
    function checkVerification(address _wallet) external view returns (bool) {
        return isVerified[_wallet];
    }
}