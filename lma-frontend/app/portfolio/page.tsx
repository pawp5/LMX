"use client";
import { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import Sidebar from '@/components/Sidebar';
import { useWallet } from '@/app/context/WalletContext';
import { FACTORY_ADDRESS, USDC_ADDRESS, SWAP_ADDRESS, FACTORY_ABI, LOAN_TOKEN_ABI, ERC20_ABI, SWAP_ABI } from '../config';
import { Wallet, PieChart, ArrowDownCircle, Loader2, Coins, ArrowUpRight, X, Copy, FileText, ExternalLink, Eye } from 'lucide-react';

export default function Portfolio() {
  const { account, provider } = useWallet();
  
  const [holdings, setHoldings] = useState<any[]>([]);
  const [usdcBalance, setUsdcBalance] = useState('0');
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  
  // Modals
  const [sellModalOpen, setSellModalOpen] = useState(false);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [selectedLoan, setSelectedLoan] = useState<any>(null);
  
  // Sell Form
  const [sellAmount, setSellAmount] = useState('');
  const [sellPrice, setSellPrice] = useState('');

  useEffect(() => {
    if (provider && account) {
        fetchPortfolio(provider, account);
    }
  }, [provider, account]);

  const fetchPortfolio = async (currentProvider: any, userAddress: string) => {
    setLoading(true);
    try {
        const usdc = new ethers.Contract(USDC_ADDRESS, ERC20_ABI, currentProvider);
        const bal = await usdc.balanceOf(userAddress);
        setUsdcBalance(ethers.formatUnits(bal, 18)); 

        const factory = new ethers.Contract(FACTORY_ADDRESS, FACTORY_ABI, currentProvider);
        const allLoanAddresses = await factory.getAllLoans();
        
        const myAssets = [];

        for (const loanAddr of allLoanAddresses) {
            const loan = new ethers.Contract(loanAddr, LOAN_TOKEN_ABI.concat([
                "function claimable(address) view returns (uint256)",
                "function claimPayment() external"
            ]), currentProvider);
            
            const balance = await loan.balanceOf(userAddress);

            if (balance > 0) {
                const terms = await loan.terms();
                const symbol = await loan.symbol();
                const claimable = await loan.claimable(userAddress);

                myAssets.push({
                    address: loanAddr,
                    name: terms[0], // borrowerName
                    totalAmount: ethers.formatUnits(terms[1], 18),
                    rate: terms[2],
                    maturity: new Date(Number(terms[3]) * 1000).toLocaleDateString(),
                    docHash: terms[4],
                    symbol: symbol,
                    balance: ethers.formatUnits(balance, 18),
                    claimable: ethers.formatUnits(claimable, 18)
                });
            }
        }
        setHoldings(myAssets);

    } catch (err) {
        console.error("Error fetching portfolio:", err);
    }
    setLoading(false);
  };

  const handleClaim = async (loanAddress: string) => {
    if(!provider) return;
    setActionLoading(true);
    try {
        const signer = await provider.getSigner();
        const loan = new ethers.Contract(loanAddress, ["function claimPayment() external"], signer);
        const tx = await loan.claimPayment();
        await tx.wait();
        alert("Dividends Claimed!");
        window.location.reload();
    } catch (err) {
        console.error(err);
        alert("Claim Failed");
    }
    setActionLoading(false);
  };

  const openSellModal = (asset: any) => {
    setSelectedLoan(asset);
    setSellModalOpen(true);
  };

  const openDetailsModal = (asset: any) => {
    setSelectedLoan(asset);
    setDetailsModalOpen(true);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert("Address Copied to Clipboard!");
  };

  const handleCreateOrder = async () => {
    if(!provider || !selectedLoan) return;
    setActionLoading(true);
    try {
        const signer = await provider.getSigner();
        const loan = new ethers.Contract(selectedLoan.address, LOAN_TOKEN_ABI, signer);
        const amountWei = ethers.parseUnits(sellAmount, 18);
        
        const txApprove = await loan.approve(SWAP_ADDRESS, amountWei);
        await txApprove.wait();

        const swap = new ethers.Contract(SWAP_ADDRESS, SWAP_ABI, signer);
        const priceWei = ethers.parseUnits(sellPrice, 18); 
        
        const txOrder = await swap.createOrder(selectedLoan.address, amountWei, priceWei);
        await txOrder.wait();

        alert("Order Listed Successfully!");
        setSellModalOpen(false);
        window.location.reload();

    } catch (err: any) {
        console.error(err);
        alert("Listing Failed: " + (err.reason || err.message));
    }
    setActionLoading(false);
  };

  return (
    <div className="flex bg-slate-50 min-h-screen text-slate-900 font-sans">
      <Sidebar />
      <main className="ml-64 flex-1 p-10 relative">
        <h2 className="text-3xl font-bold text-slate-900 mb-8">Asset Portfolio</h2>

        {/* SUMMARY CARDS (Same as before) */}
        <div className="grid grid-cols-3 gap-6 mb-10">
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
                <div>
                    <p className="text-sm text-slate-500 font-medium">Cash Balance (USDC)</p>
                    <p className="text-2xl font-bold text-slate-900 mt-1">${Number(usdcBalance).toLocaleString(undefined, {minimumFractionDigits: 2})}</p>
                </div>
                <div className="bg-blue-50 p-3 rounded-full text-blue-600"><Wallet size={24} /></div>
            </div>
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
                <div>
                    <p className="text-sm text-slate-500 font-medium">Active Positions</p>
                    <p className="text-2xl font-bold text-slate-900 mt-1">{holdings.length}</p>
                </div>
                <div className="bg-purple-50 p-3 rounded-full text-purple-600"><PieChart size={24} /></div>
            </div>
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between border-l-4 border-l-green-500">
                <div>
                    <p className="text-sm text-slate-500 font-medium">Unclaimed Interest</p>
                    <p className="text-2xl font-bold text-green-600 mt-1">${holdings.reduce((acc, curr) => acc + Number(curr.claimable), 0).toFixed(2)}</p>
                </div>
                <div className="bg-green-50 p-3 rounded-full text-green-600"><Coins size={24} /></div>
            </div>
        </div>

        {/* HOLDINGS TABLE */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50">
                <h3 className="font-semibold text-slate-700">Your Holdings</h3>
            </div>

            <table className="w-full text-left">
                <thead className="text-xs uppercase text-slate-400 font-semibold bg-white border-b border-slate-100">
                    <tr>
                        <th className="px-6 py-4">Asset Name</th>
                        <th className="px-6 py-4 text-right">Holdings (Par)</th>
                        <th className="px-6 py-4 text-right">Yield</th>
                        <th className="px-6 py-4 text-right">Claimable</th>
                        <th className="px-6 py-4 text-center">Actions</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                    {loading ? (
                        <tr><td colSpan={5} className="text-center py-10 text-slate-400">Loading assets...</td></tr>
                    ) : holdings.length === 0 ? (
                        <tr><td colSpan={5} className="text-center py-10 text-slate-400">You have no active loan positions.</td></tr>
                    ) : (
                        holdings.map((asset, idx) => (
                            <tr key={idx} className="hover:bg-slate-50 transition group">
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-2">
                                        <div>
                                            <p className="font-bold text-slate-900">{asset.name}</p>
                                            <button 
                                                onClick={() => openDetailsModal(asset)}
                                                className="text-xs text-blue-500 hover:underline flex items-center gap-1 mt-0.5"
                                            >
                                                <Eye size={12} /> View Details
                                            </button>
                                        </div>
                                    </div>
                                </td>
                                <td className="px-6 py-4 text-right font-mono font-medium">${Number(asset.balance).toLocaleString()}</td>
                                <td className="px-6 py-4 text-right"><span className="bg-slate-100 text-slate-600 px-2 py-1 rounded text-xs font-bold">{(Number(asset.rate)/100).toFixed(2)}%</span></td>
                                <td className="px-6 py-4 text-right font-bold text-green-600">${Number(asset.claimable).toFixed(4)}</td>
                                <td className="px-6 py-4 flex justify-center gap-2">
                                    <button onClick={() => openSellModal(asset)} className="bg-slate-900 text-white px-3 py-2 rounded-lg text-xs font-medium hover:bg-slate-700 transition flex items-center gap-1"><ArrowUpRight size={14} /> Sell</button>
                                    <button onClick={() => handleClaim(asset.address)} disabled={Number(asset.claimable) <= 0 || actionLoading} className="border border-slate-200 text-slate-700 hover:border-green-500 hover:text-green-600 px-3 py-2 rounded-lg text-xs font-medium transition disabled:opacity-50 flex items-center gap-1"><ArrowDownCircle size={14} /> Claim</button>
                                </td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>

        {/* DETAILS MODAL (NEW) */}
        {detailsModalOpen && selectedLoan && (
            <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 rounded-xl" onClick={() => setDetailsModalOpen(false)}>
                <div className="bg-white p-8 rounded-xl shadow-2xl w-[600px] border border-slate-200" onClick={(e) => e.stopPropagation()}>
                    <div className="flex justify-between items-start mb-6 border-b border-slate-100 pb-4">
                        <div>
                            <h3 className="text-2xl font-bold text-slate-900">{selectedLoan.name}</h3>
                            <p className="text-slate-500 text-sm">Token Symbol: <span className="font-mono text-slate-700 bg-slate-100 px-1 rounded">{selectedLoan.symbol}</span></p>
                        </div>
                        <button onClick={() => setDetailsModalOpen(false)} className="text-slate-400 hover:text-slate-600 bg-slate-50 p-2 rounded-full"><X size={20}/></button>
                    </div>

                    <div className="space-y-6">
                        {/* Contract Address Section */}
                        <div className="bg-blue-50 p-4 rounded-lg border border-blue-100">
                            <label className="text-xs font-bold text-blue-600 uppercase tracking-wide mb-1 block">Contract Address</label>
                            <div className="flex items-center gap-2">
                                <code className="font-mono text-sm text-slate-700 break-all">{selectedLoan.address}</code>
                                <button onClick={() => copyToClipboard(selectedLoan.address)} className="p-2 hover:bg-blue-200 rounded text-blue-600 transition" title="Copy Address">
                                    <Copy size={16} />
                                </button>
                            </div>
                            <p className="text-[10px] text-blue-400 mt-1">Use this address in Admin Console to distribute dividends.</p>
                        </div>

                        {/* Loan Terms Grid */}
                        <div className="grid grid-cols-2 gap-6">
                            <div>
                                <p className="text-xs text-slate-500 uppercase">Total Facility Size</p>
                                <p className="text-lg font-bold text-slate-900">${Number(selectedLoan.totalAmount).toLocaleString()}</p>
                            </div>
                            <div>
                                <p className="text-xs text-slate-500 uppercase">Interest Rate</p>
                                <p className="text-lg font-bold text-green-600">{(Number(selectedLoan.rate)/100).toFixed(2)}%</p>
                            </div>
                            <div>
                                <p className="text-xs text-slate-500 uppercase">Maturity Date</p>
                                <p className="text-lg font-bold text-slate-900">{selectedLoan.maturity}</p>
                            </div>
                            <div>
                                <p className="text-xs text-slate-500 uppercase">Loan Type</p>
                                <p className="text-lg font-bold text-slate-900">Assignment</p>
                            </div>
                        </div>

                        {/* IPFS Doc Link */}
                        <div className="border-t border-slate-100 pt-4">
                            <label className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2 block">Legal Documentation</label>
                            <a 
                                href={`https://ipfs.io/ipfs/${selectedLoan.docHash}`} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="flex items-center gap-3 p-3 border border-slate-200 rounded-lg hover:bg-slate-50 transition group"
                            >
                                <div className="bg-orange-100 p-2 rounded text-orange-600"><FileText size={20} /></div>
                                <div className="flex-1">
                                    <p className="text-sm font-semibold text-slate-700 group-hover:text-blue-600">Credit_Agreement_Signed.pdf</p>
                                    <p className="text-xs text-slate-400 font-mono">IPFS: {selectedLoan.docHash.slice(0, 12)}...</p>
                                </div>
                                <ExternalLink size={16} className="text-slate-400 group-hover:text-blue-600" />
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        )}

        {/* SELL MODAL (Same as before) */}
        {sellModalOpen && selectedLoan && (
            <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 rounded-xl">
                <div className="bg-white p-6 rounded-xl shadow-xl w-96 border border-slate-200">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="text-lg font-bold text-slate-900">List for Sale</h3>
                        <button onClick={() => setSellModalOpen(false)} className="text-slate-400 hover:text-slate-600"><X size={20}/></button>
                    </div>
                    <div className="space-y-4">
                        <div className="p-3 bg-slate-50 rounded-lg">
                            <p className="text-xs text-slate-500">Asset</p>
                            <p className="font-bold text-slate-800">{selectedLoan.name}</p>
                            <p className="text-xs text-slate-500 mt-1">Available: {Number(selectedLoan.balance).toLocaleString()}</p>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">Amount to Sell</label>
                            <input type="number" value={sellAmount} onChange={(e) => setSellAmount(e.target.value)} className="w-full p-2 border border-slate-300 rounded-lg text-sm" placeholder="e.g. 50000" />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">Asking Price (USDC)</label>
                            <input type="number" value={sellPrice} onChange={(e) => setSellPrice(e.target.value)} className="w-full p-2 border border-slate-300 rounded-lg text-sm" placeholder="e.g. 50000" />
                        </div>
                        <button onClick={handleCreateOrder} disabled={actionLoading} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg mt-2 transition flex justify-center">
                            {actionLoading ? <Loader2 className="animate-spin" /> : "List Order"}
                        </button>
                    </div>
                </div>
            </div>
        )}
      </main>
    </div>
  );
}