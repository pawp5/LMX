"use client";
import { useState } from 'react';
import { ethers } from 'ethers';
import Sidebar from '@/components/Sidebar';
import { USDC_ADDRESS, SWAP_ADDRESS, ERC20_ABI } from '../config';
import { ShieldCheck, UserPlus, Ban, Coins, Banknote, Loader2 } from 'lucide-react';

// You need to export the REGISTRY address in your config.ts file too!
// If you haven't, add: export const REGISTRY_ADDRESS = "0x...";
import { REGISTRY_ADDRESS } from '../config'; 

export default function AdminPanel() {
  const [loading, setLoading] = useState<string | null>(null);

  // Form States
  const [kycAddress, setKycAddress] = useState('');
  const [mintAddress, setMintAddress] = useState('');
  const [mintAmount, setMintAmount] = useState('1000000');
  const [dividendLoanAddr, setDividendLoanAddr] = useState('');
  const [dividendAmount, setDividendAmount] = useState('5000');

  // 1. KYC FUNCTION (Whitelist Participants)
  const handleKYC = async (status: boolean) => {
    setLoading('kyc');
    try {
        const provider = new ethers.BrowserProvider(window.ethereum);
        const signer = await provider.getSigner();
        
        // Minimal ABI for Registry
        const registry = new ethers.Contract(REGISTRY_ADDRESS, [
            "function setVerification(address, bool) external"
        ], signer);

        const tx = await registry.setVerification(kycAddress, status);
        await tx.wait();
        alert(`User ${status ? 'Verified' : 'Revoked'} Successfully!`);
    } catch (err: any) {
        console.error(err);
        alert("KYC Failed: " + (err.reason || err.message));
    }
    setLoading(null);
  };

  // 2. MINT USDC (The "Central Bank" Feature for Demos)
  const handleMint = async () => {
    setLoading('mint');
    try {
        const provider = new ethers.BrowserProvider(window.ethereum);
        const signer = await provider.getSigner();

        // Minimal ABI for MockUSDC
        const usdc = new ethers.Contract(USDC_ADDRESS, [
            "function mint(address, uint256) external"
        ], signer);

        const amountWei = ethers.parseUnits(mintAmount, 18);
        const tx = await usdc.mint(mintAddress, amountWei);
        await tx.wait();
        
        alert(`Minted ${mintAmount} USDC to ${mintAddress.slice(0,6)}...`);
    } catch (err: any) {
        console.error(err);
        alert("Mint Failed: " + (err.reason || err.message));
    }
    setLoading(null);
  };

  // 3. DISTRIBUTE DIVIDENDS (Agent Bank Feature)
  const handleDistribute = async () => {
    setLoading('div');
    try {
        const provider = new ethers.BrowserProvider(window.ethereum);
        const signer = await provider.getSigner();
        
        const amountWei = ethers.parseUnits(dividendAmount, 18);

        // A. Approve Loan Contract to pull USDC
        const usdc = new ethers.Contract(USDC_ADDRESS, ERC20_ABI, signer);
        const txApprove = await usdc.approve(dividendLoanAddr, amountWei);
        await txApprove.wait();

        // B. Call distributePayment
        const loan = new ethers.Contract(dividendLoanAddr, [
            "function distributePayment(uint256) external"
        ], signer);
        
        const txDist = await loan.distributePayment(amountWei);
        await txDist.wait();

        alert("Interest Payment Distributed to All Token Holders!");
    } catch (err: any) {
        console.error(err);
        alert("Distribution Failed: " + (err.reason || err.message));
    }
    setLoading(null);
  };

  return (
    <div className="flex bg-slate-50 min-h-screen text-slate-900 font-sans">
      <Sidebar />
      
      <main className="ml-64 flex-1 p-10">
        <h2 className="text-3xl font-bold text-slate-900 mb-2">Admin Console</h2>
        <p className="text-slate-500 mb-10">Manage compliance, liquidity, and loan servicing.</p>

        <div className="grid grid-cols-2 gap-8">
            
            {/* PANEL 1: KYC / COMPLIANCE */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                <div className="flex items-center gap-3 mb-6">
                    <div className="bg-blue-100 p-2 rounded-lg text-blue-600"><ShieldCheck size={24} /></div>
                    <h3 className="text-xl font-bold text-slate-800">Identity Registry</h3>
                </div>
                
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-1">Target Wallet Address</label>
                        <input 
                            value={kycAddress}
                            onChange={(e) => setKycAddress(e.target.value)}
                            placeholder="0x..."
                            className="w-full p-3 border border-slate-300 rounded-lg font-mono text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                        />
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                        <button 
                            onClick={() => handleKYC(true)}
                            disabled={loading === 'kyc'}
                            className="bg-green-600 text-white p-3 rounded-lg font-medium hover:bg-green-700 transition flex justify-center items-center gap-2"
                        >
                            {loading === 'kyc' ? <Loader2 className="animate-spin" /> : <><UserPlus size={18} /> Grant Access</>}
                        </button>
                        <button 
                            onClick={() => handleKYC(false)}
                            disabled={loading === 'kyc'}
                            className="bg-red-50 text-red-600 border border-red-200 p-3 rounded-lg font-medium hover:bg-red-100 transition flex justify-center items-center gap-2"
                        >
                             <Ban size={18} /> Revoke
                        </button>
                    </div>
                    <p className="text-xs text-slate-400 mt-2">
                        *Note: Ensure you Whitelist the <span className="font-mono text-slate-600">AtomicSwap ({SWAP_ADDRESS.slice(0,6)}...)</span> address or trades will fail.
                    </p>
                </div>
            </div>

            {/* PANEL 2: LIQUIDITY (MINT MOCK USDC) */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                <div className="flex items-center gap-3 mb-6">
                    <div className="bg-purple-100 p-2 rounded-lg text-purple-600"><Coins size={24} /></div>
                    <h3 className="text-xl font-bold text-slate-800">Liquidity Injection</h3>
                </div>

                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-1">Recipient Address</label>
                        <input 
                            value={mintAddress}
                            onChange={(e) => setMintAddress(e.target.value)}
                            placeholder="0x..."
                            className="w-full p-3 border border-slate-300 rounded-lg font-mono text-sm"
                        />
                    </div>
                    <div className="flex gap-4">
                        <div className="flex-1">
                            <label className="block text-sm font-semibold text-slate-700 mb-1">Amount (USDC)</label>
                            <input 
                                value={mintAmount}
                                onChange={(e) => setMintAmount(e.target.value)}
                                className="w-full p-3 border border-slate-300 rounded-lg"
                            />
                        </div>
                        <div className="flex items-end">
                            <button 
                                onClick={handleMint}
                                disabled={loading === 'mint'}
                                className="bg-purple-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-purple-700 transition h-[50px] w-[120px] flex justify-center items-center"
                            >
                                {loading === 'mint' ? <Loader2 className="animate-spin" /> : "Mint"}
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* PANEL 3: LOAN SERVICING (PAY INTEREST) */}
            <div className="col-span-2 bg-white p-6 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-orange-500">
                <div className="flex items-center gap-3 mb-6">
                    <div className="bg-orange-100 p-2 rounded-lg text-orange-600"><Banknote size={24} /></div>
                    <div>
                        <h3 className="text-xl font-bold text-slate-800">Servicing Agent Tool</h3>
                        <p className="text-sm text-slate-500">Distribute fiat interest payments to token holders.</p>
                    </div>
                </div>

                <div className="flex gap-6 items-end">
                    <div className="flex-1">
                        <label className="block text-sm font-semibold text-slate-700 mb-1">Loan Contract Address</label>
                        <input 
                            value={dividendLoanAddr}
                            onChange={(e) => setDividendLoanAddr(e.target.value)}
                            placeholder="Paste Loan Token Address here..."
                            className="w-full p-3 border border-slate-300 rounded-lg font-mono text-sm"
                        />
                    </div>
                    <div className="w-48">
                        <label className="block text-sm font-semibold text-slate-700 mb-1">Payment (USDC)</label>
                        <input 
                            value={dividendAmount}
                            onChange={(e) => setDividendAmount(e.target.value)}
                            className="w-full p-3 border border-slate-300 rounded-lg"
                        />
                    </div>
                    <button 
                        onClick={handleDistribute}
                        disabled={loading === 'div'}
                        className="bg-slate-900 text-white px-8 py-3 rounded-lg font-bold hover:bg-slate-800 transition h-[50px] flex items-center gap-2"
                    >
                         {loading === 'div' ? <Loader2 className="animate-spin" /> : "Distribute Payment"}
                    </button>
                </div>
            </div>

        </div>
      </main>
    </div>
  );
}