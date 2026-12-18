# LMA-X Terminal — Institutional Syndicated Loan Exchange

**LMA-X** is a full-stack decentralized application for **syndicated loan tokenization, compliant secondary market trading, and automated interest servicing**. It bridges traditional institutional credit markets with on-chain settlement by turning credit agreements into permissioned ERC-20 tokens that can be originated, traded atomically against USDC, and serviced with pro-rata dividend distributions.

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Architecture](#architecture)
- [Repository Structure](#repository-structure)
- [Smart Contracts (`lma-blockchain`)](#smart-contracts-lma-blockchain)
- [Frontend Application (`lma-frontend`)](#frontend-application-lma-frontend)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [1. Deploy Smart Contracts](#1-deploy-smart-contracts)
  - [2. Configure & Run the Frontend](#2-configure--run-the-frontend)
- [Usage Walkthrough](#usage-walkthrough)
- [License](#license)

---

## Overview

Traditional syndicated loan markets suffer from slow settlement times (T+7 to T+20), manual KYC/assignment checks, and fragmented interest servicing. **LMA-X** addresses these bottlenecks by:

1. **Enforcing KYC/Compliance at the Token Layer** — Every loan token transfer automatically verifies both sender and receiver against an on-chain `IdentityRegistry`.
2. **Enabling Atomic DvP Settlement** — Secondary market trades execute via an on-chain escrow (`AtomicSwap`) that swaps loan tokens for USDC in a single atomic transaction.
3. **Automating Interest Waterfalls** — Servicing agents distribute USDC interest payments directly to a loan contract, where holders claim their exact pro-rata share using a points-per-share accounting model.

---

## Key Features

- **Permissioned Loan Origination**: Verified institutional banks can digitize credit agreements on-chain with borrower metadata, principal amount, interest rate (basis points), maturity date, and IPFS legal documentation hash.
- **Compliance-Gated ERC-20 Transfers**: Built-in transfer hooks reject transfers involving unverified wallets.
- **Secondary Market Order Book**: Escrow-based OTC/exchange order book for listing, buying, and cancelling loan positions with atomic Delivery-versus-Payment (DvP) settlement in USDC.
- **Pro-Rata Dividend Servicing**: Accurate dividend tracking (`pointsPerShare` + `pointsCorrection`) ensures holders only claim interest accrued during the period they held the tokens.
- **Admin & Servicing Console**: Dedicated interface for managing KYC whitelists, injecting mock USDC liquidity for demos, and distributing interest payments.

---

## Architecture

```text
                    +------------------------+
                    |    IdentityRegistry    |
                    |  (KYC / Bank Whitelist)|
                    +-----------+------------+
                                |
           +--------------------+--------------------+
           | checks KYC         | checks KYC         | checks KYC
           v                    v                    v
+--------------------+  +---------------+   +------------------+
|    LoanFactory     |->|   LoanToken   |<->|    AtomicSwap    |
| (Deploys facilities)|  | (ERC-20 +     |   | (Escrow & DvP    |
+--------------------+  |  Dividends)   |   |  USDC Settlement)|
                        +-------+-------+   +--------+---------+
                                ^                    ^
                                |                    |
                    +-----------+--------------------+-----------+
                    |         LMA-X Terminal (Next.js)           |
                    |  Marketplace | Originate | Portfolio | Admin|
                    +--------------------------------------------+
```

---

## Repository Structure

```text
.
├── lma-blockchain/
│   └── contracts/
│       ├── IdentityRegistry.sol   # Ownable KYC whitelist registry
│       ├── LoanFactory.sol        # Factory for deploying & tracking LoanToken contracts
│       ├── LoanToken.sol          # Compliance-gated ERC-20 loan token with dividend waterfall
│       └── Swap.sol               # AtomicSwap escrow & DvP settlement contract
│
└── lma-frontend/
    ├── app/
    │   ├── page.tsx               # Secondary Market (live order book & atomic buy)
    │   ├── originate/page.tsx     # Loan Origination form
    │   ├── portfolio/page.tsx     # Holdings dashboard, dividend claims & sell listings
    │   ├── admin/page.tsx         # KYC management, mock USDC minting & interest distribution
    │   ├── context/
    │   │   └── WalletContext.tsx  # MetaMask / EIP-1193 wallet provider context
    │   ├── config.ts              # Deployed contract addresses & minimal ABIs
    │   └── layout.tsx             # Root layout with WalletProvider
    ├── components/
    │   └── Sidebar.tsx            # Persistent navigation & wallet connection panel
    └── package.json
```

---

## Smart Contracts (`lma-blockchain`)

All contracts target **Solidity `^0.8.20`** and use **OpenZeppelin Contracts**.

| Contract | File | Description |
| :--- | :--- | :--- |
| **`IdentityRegistry`** | `contracts/IdentityRegistry.sol` | `Ownable` whitelist mapping wallet addresses to verification status (`setVerification`, `checkVerification`). |
| **`LoanFactory`** | `contracts/LoanFactory.sol` | Allows verified banks to deploy new `LoanToken` contracts via `createLoan(...)`, minting 100% of the initial supply to the originator and tracking all loans in an `EnumerableSet`. |
| **`LoanToken`** | `contracts/LoanToken.sol` | ERC-20 representation of a syndicated loan storing `LoanTerms` (borrower name, total amount, interest rate in bps, maturity timestamp, IPFS document hash). Overrides `_update` to enforce `IdentityRegistry` checks on transfers and implements a points-per-share waterfall (`distributePayment`, `claimable`, `claimPayment`). |
| **`AtomicSwap`** | `contracts/Swap.sol` | `ReentrancyGuard`-protected escrow and settlement contract. Sellers list loan tokens (`createOrder`) or withdraw them (`cancelOrder`); verified buyers settle atomically in USDC (`executeOrder`). |

---

## Frontend Application (`lma-frontend`)

The frontend is a Next.js App Router terminal styled with Tailwind CSS and connected to the blockchain via `ethers.js v6`:

- **Marketplace (`/`)**: Displays active orders from `AtomicSwap`, loan yield, par amount, ask price, and a modal with contract details and IPFS credit agreement links. Buyers can approve USDC and execute atomic settlement directly.
- **Originate Loan (`/originate`)**: Form for verified institutions to deploy a new `LoanToken` via `LoanFactory`.
- **My Portfolio (`/portfolio`)**: Displays USDC balance, active loan holdings, and total unclaimed interest. Holders can inspect terms, claim USDC dividends, or list a portion of their holdings on the secondary market.
- **Admin / KYC (`/admin`)**:
  - **Identity Registry**: Grant or revoke KYC verification for institutional wallets (and the `AtomicSwap` contract).
  - **Liquidity Injection**: Mint mock USDC to test accounts.
  - **Servicing Agent Tool**: Approve and distribute USDC interest payments to any `LoanToken` contract.

---

## Tech Stack

- **Smart Contracts**: Solidity `^0.8.20`, OpenZeppelin Contracts (`ERC20`, `Ownable`, `EnumerableSet`, `ReentrancyGuard`)
- **Frontend**: Next.js 16 (App Router), React 19, TypeScript 5
- **Styling & Icons**: Tailwind CSS v4, Lucide React
- **Web3 Integration**: ethers.js v6, MetaMask (`window.ethereum`)

---

## Getting Started

### Prerequisites

- **Node.js** `v20+` and **npm**
- **MetaMask** (or another EIP-1193 compatible browser wallet)
- A Solidity deployment tool such as **Remix**, **Hardhat**, or **Foundry** (if deploying fresh contracts)

### 1. Deploy Smart Contracts

If you are deploying your own instance of the contracts to a testnet or local node:

1. Deploy a **Mock USDC** ERC-20 contract (18 decimals, with a `mint(address, uint256)` function if using the Admin Console's Liquidity Injection tool).
2. Deploy **`IdentityRegistry`**.
3. Deploy **`LoanFactory`** with `(identityRegistryAddress, usdcAddress)`.
4. Deploy **`AtomicSwap`** with `(usdcAddress)`.
5. **Important — Whitelist Contracts & Users**:
   - Call `IdentityRegistry.setVerification(<AtomicSwap_Address>, true)` so `AtomicSwap` can escrow and release `LoanToken`s.
   - Call `IdentityRegistry.setVerification(<Bank_Wallet_Address>, true)` for each participating bank/investor wallet.
6. Update the deployed addresses in `lma-frontend/app/config.ts`:
   ```ts
   export const REGISTRY_ADDRESS = "0x...";
   export const FACTORY_ADDRESS  = "0x...";
   export const SWAP_ADDRESS     = "0x...";
   export const USDC_ADDRESS     = "0x...";
   ```

### 2. Configure & Run the Frontend

```bash
cd lma-frontend
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser and connect your MetaMask wallet using the sidebar.

#### Available Scripts (`lma-frontend`)

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts the Next.js development server |
| `npm run build` | Builds the production bundle |
| `npm run start` | Runs the built production server |
| `npm run lint` | Runs ESLint |

---

## Usage Walkthrough

1. **Whitelist Participants**: Connect as the `IdentityRegistry` owner, open **Admin / KYC (`/admin`)**, and grant access to the `AtomicSwap` contract address as well as your originator and buyer wallet addresses.
2. **Fund Test Wallets**: Use **Liquidity Injection** in `/admin` to mint mock USDC to buyer and servicing agent wallets.
3. **Originate a Loan**: Navigate to **Originate Loan (`/originate`)** from a verified bank wallet, fill in the borrower terms and IPFS document hash, and deploy the `LoanToken`.
4. **List on the Secondary Market**: Go to **My Portfolio (`/portfolio`)**, click **Sell** on the originated loan, enter the par amount and USDC ask price, approve the transfer, and list the order.
5. **Execute Atomic Trade**: Switch to a verified buyer wallet, open **Marketplace (`/`)**, inspect the loan terms, and click **Buy** to atomically swap USDC for loan tokens.
6. **Distribute & Claim Interest**: From **Admin / KYC (`/admin`)**, enter the `LoanToken` address and USDC payment amount under **Servicing Agent Tool** to distribute interest. Token holders can then claim their pro-rata share from **My Portfolio (`/portfolio`)**.

---

## License

This project is licensed under the **MIT License** (see SPDX identifiers in `lma-blockchain/contracts/*.sol`).
