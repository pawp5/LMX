"use client";
import { useState } from 'react';
import { ethers } from 'ethers';
import Sidebar from '@/components/Sidebar';
import { FACTORY_ADDRESS, FACTORY_ABI } from '../config';
import { Loader2, FileText, CheckCircle, AlertCircle } from 'lucide-react';

export default function OriginateLoan() {
  const [loading, setLoading] = useState(false);
  const [successHash, setSuccessHash] = useState('');

  // Form State
  const [formData, setFormData] = useState({
    borrowerName: '',
    symbol: '',
    amount: '',
    rate: '', // In percentage (e.g. 5.5)
    maturityDays: '', // How many days from now
    docHash: 'Qm...' // Default IPFS hash for demo
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleOriginate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccessHash('');

    try {
        if (!window.ethereum) throw new Error("No Wallet Found");
        
        const provider = new ethers.BrowserProvider(window.ethereum);
        const signer = await provider.getSigner();
        const factory = new ethers.Contract(FACTORY_ADDRESS, FACTORY_ABI, signer);

        // 1. Format Data for Blockchain
        // Name = "Borrower Term Loan"
        const name = `${formData.borrowerName} Term Loan`;
        // Amount = Convert to Wei (18 decimals)
        const amountWei = ethers.parseUnits(formData.amount, 18);
        // Rate = Convert 5.5% to 550 basis points
        const rateBps = Math.floor(parseFloat(formData.rate) * 100);
        // Maturity = Current Time + Days
        const maturityTimestamp = Math.floor(Date.now() / 1000) + (parseInt(formData.maturityDays) * 86400);

        // 2. Send Transaction
        const tx = await factory.createLoan(
            name,
            formData.symbol.toUpperCase(),
            formData.borrowerName,
            amountWei,
            rateBps,
            maturityTimestamp,
            formData.docHash
        );

        await tx.wait();
        setSuccessHash(tx.hash);
        
        // Optional: Clear form
        // setFormData({...}); 
    } catch (err: any) {
        console.error(err);
        alert("Origination Failed: " + (err.reason || err.message));
    }
    setLoading(false);
  };

  return (
    <div className="flex bg-slate-50 min-h-screen text-slate-900 font-sans">
      <Sidebar />
      
      <main className="ml-64 flex-1 p-10 flex flex-col items-center justify-center">
        
        <div className="w-full max-w-2xl">
            <div className="mb-8">
                <h2 className="text-3xl font-bold text-slate-900">Originate New Loan</h2>
                <p className="text-slate-500 mt-1">Digitize and tokenize a credit agreement on-chain.</p>
            </div>

            <div className="bg-white p-8 rounded-xl shadow-sm border border-slate-200">
                <form onSubmit={handleOriginate} className="space-y-6">
                    
                    {/* Row 1 */}
                    <div className="grid grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-2">Borrower Name</label>
                            <input 
                                name="borrowerName" required
                                placeholder="e.g. Tesla Inc."
                                className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition"
                                onChange={handleInputChange}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-2">Token Symbol</label>
                            <input 
                                name="symbol" required
                                placeholder="e.g. TSLA-TLB"
                                className="w-full p-3 border border-slate-300 rounded-lg uppercase focus:ring-2 focus:ring-blue-500 outline-none transition"
                                onChange={handleInputChange}
                            />
                        </div>
                    </div>

                    {/* Row 2 */}
                    <div className="grid grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-2">Loan Amount (USDC)</label>
                            <input 
                                name="amount" type="number" required
                                placeholder="10000000"
                                className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition"
                                onChange={handleInputChange}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-2">Interest Rate (%)</label>
                            <input 
                                name="rate" type="number" step="0.01" required
                                placeholder="5.50"
                                className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition"
                                onChange={handleInputChange}
                            />
                        </div>
                    </div>

                    {/* Row 3 */}
                    <div className="grid grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-2">Maturity (Days)</label>
                            <input 
                                name="maturityDays" type="number" required
                                placeholder="365"
                                className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition"
                                onChange={handleInputChange}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-2">Legal Doc Hash (IPFS)</label>
                            <div className="relative">
                                <FileText size={18} className="absolute left-3 top-3.5 text-slate-400" />
                                <input 
                                    name="docHash"
                                    defaultValue="Qm..."
                                    className="w-full pl-10 p-3 border border-slate-300 rounded-lg bg-slate-50 text-slate-500 focus:ring-2 focus:ring-blue-500 outline-none transition"
                                    onChange={handleInputChange}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="pt-4">
                        <button 
                            type="submit" 
                            disabled={loading}
                            className="w-full bg-slate-900 text-white p-4 rounded-lg font-bold text-lg hover:bg-slate-800 disabled:opacity-70 transition flex justify-center items-center gap-2"
                        >
                            {loading ? <Loader2 className="animate-spin" /> : "Deploy Loan Contract"}
                        </button>
                    </div>

                </form>

                {/* Success Message */}
                {successHash && (
                    <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-start gap-3">
                        <CheckCircle className="text-green-600 shrink-0 mt-0.5" />
                        <div>
                            <h4 className="font-bold text-green-800">Origination Successful</h4>
                            <p className="text-sm text-green-700 mt-1">
                                The loan has been tokenized and 100% of the supply minted to your wallet.
                            </p>
                            <p className="text-xs text-green-600 font-mono mt-2 break-all">Tx: {successHash}</p>
                        </div>
                    </div>
                )}
            </div>
        </div>
      </main>
    </div>
  );
}