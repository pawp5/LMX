"use client";
import { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import Sidebar from '@/components/Sidebar';
import { useWallet } from '@/app/context/WalletContext'; 
import { SWAP_ADDRESS, USDC_ADDRESS, SWAP_ABI, LOAN_TOKEN_ABI, ERC20_ABI } from './config';
import { Wallet, Loader2, Building2, Info, X, FileText, ExternalLink } from 'lucide-react';

export default function Marketplace() {
  const { account, provider } = useWallet(); 
  
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [buyingId, setBuyingId] = useState<number | null>(null);
  
  // Details Modal State
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);

  useEffect(() => {
    if (provider) {
        fetchMarketData(provider);
    }
  }, [provider]);

  const fetchMarketData = async (currentProvider: any) => {
    setLoading(true);
    try {
      const swapContract = new ethers.Contract(SWAP_ADDRESS, SWAP_ABI, currentProvider);
      const nextId = await swapContract.nextOrderId();
      const loadedOrders = [];

      for (let i = 0; i < Number(nextId); i++) {
        const order = await swapContract.orders(i);
        
        if (order[5] === true) { 
            const loanContract = new ethers.Contract(order[2], LOAN_TOKEN_ABI, currentProvider);
            const terms = await loanContract.terms();
            const symbol = await loanContract.symbol();

            loadedOrders.push({
                id: i,
                seller: order[1],
                loanAddress: order[2],
                loanAmount: ethers.formatUnits(order[3], 18), 
                usdcAmount: ethers.formatUnits(order[4], 18),
                borrowerName: terms[0], 
                interestRate: terms[2],
                maturity: new Date(Number(terms[3]) * 1000).toLocaleDateString(),
                docHash: terms[4],
                symbol: symbol
            });
        }
      }
      setOrders(loadedOrders);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  const handleBuy = async (orderId: number, price: string) => {
    if (!provider) return;
    setBuyingId(orderId);
    try {
        const signer = await provider.getSigner();
        const usdc = new ethers.Contract(USDC_ADDRESS, ERC20_ABI, signer);
        const priceWei = ethers.parseUnits(price, 18);
        const txApprove = await usdc.approve(SWAP_ADDRESS, priceWei);
        await txApprove.wait();

        const swap = new ethers.Contract(SWAP_ADDRESS, SWAP_ABI, signer);
        const txSwap = await swap.executeOrder(orderId);
        await txSwap.wait();

        alert("Settlement Successful!");
        window.location.reload(); 
    } catch (err: any) {
        console.error(err);
        alert("Trade Failed: " + (err.reason || err.message));
    }
    setBuyingId(null);
  };

  const openDetails = (order: any) => {
      setSelectedOrder(order);
      setDetailsOpen(true);
  }

  return (
    <div className="flex bg-slate-50 min-h-screen text-slate-900 font-sans">
      <Sidebar />
      <main className="ml-64 flex-1 p-10 relative">
        <div className="flex justify-between items-center mb-10">
            <div>
                <h2 className="text-3xl font-bold text-slate-900">Secondary Market</h2>
                <p className="text-slate-500 mt-1">Live order book for syndicated loans.</p>
            </div>
            <div className="bg-white px-4 py-2 rounded-lg border border-slate-200 shadow-sm text-sm text-slate-500 flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${account ? 'bg-green-500' : 'bg-red-400'}`}></div>
                {account ? "System Online" : "Terminal Disconnected"}
            </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
                <h3 className="font-semibold text-slate-700 flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>Live Orders</h3>
                {loading && <Loader2 className="animate-spin text-slate-400" size={18} />}
            </div>

            <table className="w-full text-left">
                <thead className="text-xs uppercase text-slate-400 font-semibold bg-white border-b border-slate-100">
                    <tr>
                        <th className="px-6 py-4">Loan / Borrower</th>
                        <th className="px-6 py-4">Seller ID</th>
                        <th className="px-6 py-4 text-right">Par Amount</th>
                        <th className="px-6 py-4 text-right">Yield</th>
                        <th className="px-6 py-4 text-right">Ask Price (USDC)</th>
                        <th className="px-6 py-4 text-center">Action</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                    {!account ? (
                        <tr><td colSpan={6} className="px-6 py-12 text-center"><div className="flex flex-col items-center justify-center text-slate-400 gap-3"><Wallet size={32} className="text-slate-300"/><p>Please connect your wallet.</p></div></td></tr>
                    ) : loading && orders.length === 0 ? (
                        <tr><td colSpan={6} className="px-6 py-12 text-center text-slate-400">Loading order book...</td></tr>
                    ) : orders.length === 0 ? (
                        <tr><td colSpan={6} className="px-6 py-12 text-center text-slate-400">No active orders found.</td></tr>
                    ) : (
                        orders.map((order) => (
                            <tr key={order.id} className="hover:bg-blue-50/30 transition-colors group">
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-3">
                                        <div className="bg-slate-100 p-2 rounded-lg text-slate-600"><Building2 size={20} /></div>
                                        <div>
                                            <p className="font-bold text-slate-900">{order.borrowerName}</p>
                                            <button onClick={() => openDetails(order)} className="text-xs text-blue-500 hover:underline flex items-center gap-1"><Info size={12}/> View Terms</button>
                                        </div>
                                    </div>
                                </td>
                                <td className="px-6 py-4 font-mono text-xs text-slate-500">{order.seller.slice(0,8)}...</td>
                                <td className="px-6 py-4 text-right font-medium">{Number(order.loanAmount).toLocaleString()}</td>
                                <td className="px-6 py-4 text-right"><span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs font-bold">{(Number(order.interestRate)/100).toFixed(2)}%</span></td>
                                <td className="px-6 py-4 text-right font-bold text-slate-900">${Number(order.usdcAmount).toLocaleString()}</td>
                                <td className="px-6 py-4 text-center">
                                    <button onClick={() => handleBuy(order.id, order.usdcAmount)} disabled={buyingId !== null} className="bg-slate-900 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-slate-800 disabled:opacity-50 flex items-center gap-2 mx-auto">
                                        {buyingId === order.id ? <Loader2 className="animate-spin" size={16}/> : "Buy"}
                                    </button>
                                </td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>

        {/* DETAILS MODAL */}
        {detailsOpen && selectedOrder && (
            <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 rounded-xl" onClick={() => setDetailsOpen(false)}>
                <div className="bg-white p-6 rounded-xl shadow-xl w-[500px] border border-slate-200" onClick={(e) => e.stopPropagation()}>
                    <div className="flex justify-between items-start mb-4">
                        <h3 className="text-xl font-bold text-slate-900">Loan Details</h3>
                        <button onClick={() => setDetailsOpen(false)} className="text-slate-400 hover:text-slate-600"><X size={20}/></button>
                    </div>
                    
                    <div className="space-y-4">
                        <div className="p-4 bg-slate-50 rounded-lg border border-slate-100">
                            <h4 className="font-bold text-slate-800 text-lg">{selectedOrder.borrowerName}</h4>
                            <p className="text-sm text-slate-500">Maturity Date: {selectedOrder.maturity}</p>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4 text-sm">
                            <div className="flex flex-col"><span className="text-slate-400 text-xs uppercase">Contract</span><span className="font-mono text-slate-700 truncate">{selectedOrder.loanAddress}</span></div>
                            <div className="flex flex-col text-right"><span className="text-slate-400 text-xs uppercase">Type</span><span className="font-semibold text-slate-700">Assignment</span></div>
                        </div>

                        <div className="border-t border-slate-100 pt-4">
                            <a href={`https://ipfs.io/ipfs/${selectedOrder.docHash}`} target="_blank" className="flex items-center gap-3 p-3 border border-slate-200 rounded-lg hover:bg-slate-50 transition">
                                <FileText className="text-orange-500" size={20}/>
                                <div className="flex-1">
                                    <p className="text-sm font-semibold text-slate-700">Credit Agreement.pdf</p>
                                    <p className="text-xs text-slate-400">Verified On-Chain</p>
                                </div>
                                <ExternalLink size={16} className="text-slate-400"/>
                            </a>
                        </div>

                        <button onClick={() => { setDetailsOpen(false); handleBuy(selectedOrder.id, selectedOrder.usdcAmount); }} className="w-full bg-slate-900 text-white font-bold py-3 rounded-lg mt-2">
                            Proceed to Buy
                        </button>
                    </div>
                </div>
            </div>
        )}
      </main>
    </div>
  );
}