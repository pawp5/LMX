import { ethers } from 'ethers';

// ==========================================
// 1. DEPLOYED ADDRESSES HERE
// ==========================================
export const REGISTRY_ADDRESS = "0x740FF2EEE07d69B2eB125Eed2f105BF56F41b391";
export const FACTORY_ADDRESS = "0xAB96709765874A08577793195875deF4D0F2c5f9"; 
export const SWAP_ADDRESS = "0xD6B07642EfEda8d7019C1e17604D61ADd32FE2fE"; 
export const USDC_ADDRESS = "0xF059d67EA5Df0E050252dd7652E1A9B9C8aD2C1E"; 

// ==========================================
// 2. MINIMAL ABIs (Lightweight for Frontend)
// ==========================================

export const FACTORY_ABI = [
  "function createLoan(string, string, string, uint256, uint256, uint256, string) external returns (address)",
  "function getAllLoans() external view returns (address[])",
  "event LoanCreated(address indexed, string, address indexed)"
];

export const LOAN_TOKEN_ABI = [
  "function terms() view returns (string, uint256, uint256, uint256, string)", // name, amount, rate, maturity, docHash
  "function symbol() view returns (string)",
  "function approve(address, uint256) external returns (bool)",
  "function balanceOf(address) view returns (uint256)",
  "function decimals() view returns (uint8)"
];

export const SWAP_ABI = [
  "function createOrder(address, uint256, uint256) external returns (uint256)",
  "function executeOrder(uint256) external",
  "function orders(uint256) view returns (uint256, address, address, uint256, uint256, bool)",
  "function nextOrderId() view returns (uint256)"
];

export const ERC20_ABI = [
  "function approve(address, uint256) external returns (bool)",
  "function balanceOf(address) view returns (uint256)",
  "function decimals() view returns (uint8)"
];