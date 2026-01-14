// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {LoanToken} from "./LoanToken.sol";
import {IdentityRegistry} from "./IdentityRegistry.sol";
import {EnumerableSet} from "@openzeppelin/contracts/utils/structs/EnumerableSet.sol";

contract LoanFactory {
    using EnumerableSet for EnumerableSet.AddressSet;
    
    IdentityRegistry public registry;
    address public USDC; // The currency for all loans
    EnumerableSet.AddressSet internal loans;

    event LoanCreated(address indexed loanAddress, string borrowerName, address indexed creator);

    constructor(address _registry, address _usdc) {
        registry = IdentityRegistry(_registry);
        USDC = _usdc;
    }

    function createLoan(
        string memory _name,
        string memory _symbol,
        string memory _borrowerName,
        uint256 _amount,
        uint256 _rate,
        uint256 _maturity,
        string memory _docHash
        // LoanToken.LoanType _type
    ) external 
    returns (address) {
        // Only Verified Banks can create loans
        require(registry.checkVerification(msg.sender), "You are not a verified Bank");

        // Prepare Data
        LoanToken.LoanTerms memory newTerms = LoanToken.LoanTerms({
            borrowerName: _borrowerName,
            totalLoanAmount: _amount,
            interestRate: _rate,
            maturityDate: _maturity,
            legalDocHash: _docHash
            // loanType: _type
        });

        // Deploy new Loan Token
        LoanToken newLoan = new LoanToken(
            _name, 
            _symbol, 
            address(registry), 
            address(this),
            USDC,
            newTerms,
            msg.sender // The Bank becomes the Owner/Admin of this specific loan
        );

        // Mint 100% of the loan to the Bank
        newLoan.mint(msg.sender, _amount);

        loans.add(address(newLoan));

        emit LoanCreated(address(newLoan), _borrowerName, msg.sender);
        return address(newLoan);
    }

    function getLoanTerms(address _token) 
    external 
    view 
    returns (
        string memory,
        uint256,
        uint256,
        uint256,
        string memory
        ) 
    {
        require(loans.contains(_token), "Loan does not exist");
        return LoanToken(_token).terms();
    }

    // Helper to get raw array for Frontend
    function getAllLoans() external view returns (address[] memory) {
        return loans.values();
    }
}