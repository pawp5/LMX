"use client";
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, PlusCircle, Briefcase, Settings, ShieldCheck, LogOut, Wallet } from 'lucide-react';
import clsx from 'clsx';
import { useWallet } from '@/app/context/WalletContext'; // Import the hook

export default function Sidebar() {
  const pathname = usePathname();
  const { account, connectWallet, disconnectWallet } = useWallet(); // Use global state

  const links = [
    { name: 'Marketplace', href: '/', icon: LayoutDashboard },
    { name: 'Originate Loan', href: '/originate', icon: PlusCircle },
    { name: 'My Portfolio', href: '/portfolio', icon: Briefcase },
    { name: 'Admin / KYC', href: '/admin', icon: Settings },
  ];

  return (
    <div className="w-64 bg-slate-900 text-slate-300 flex flex-col h-screen fixed left-0 top-0 border-r border-slate-800 z-50">
      
      {/* HEADER */}
      <div className="p-6 border-b border-slate-800">
        <h1 className="text-2xl font-bold text-white tracking-tight">LM<span className="text-blue-500">X</span></h1>
        <p className="text-xs text-slate-500 mt-1">Institutional Exchange</p>
      </div>

      {/* NAVIGATION */}
      <nav className="flex-1 p-4 space-y-1">
        {links.map((link) => {
          const Icon = link.icon;
          const isActive = pathname === link.href;
          return (
            <Link 
              key={link.name} 
              href={link.href}
              className={clsx(
                "flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors",
                isActive ? "bg-blue-600 text-white shadow-md" : "hover:bg-slate-800 hover:text-white"
              )}
            >
              <Icon size={18} />
              {link.name}
            </Link>
          );
        })}
      </nav>

      {/* WALLET SECTION (CONSTANT) */}
      <div className="p-4 bg-slate-950 border-t border-slate-800">
        {!account ? (
          <button 
            onClick={connectWallet}
            className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 text-white py-3 rounded-lg font-bold transition shadow-lg shadow-blue-900/20"
          >
            <Wallet size={18} /> Connect
          </button>
        ) : (
          <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-400 to-purple-500 flex items-center justify-center text-white font-bold text-xs">
                {account.slice(2,4)}
              </div>
              <div className="overflow-hidden">
                <p className="text-xs text-slate-400">Connected As</p>
                <p className="text-sm font-mono text-white font-semibold truncate w-24">
                  {account.slice(0,6)}...{account.slice(-4)}
                </p>
              </div>
            </div>
            
            <button 
              onClick={disconnectWallet}
              className="w-full flex items-center justify-center gap-2 text-xs text-red-400 hover:text-red-300 hover:bg-red-900/20 py-2 rounded-lg transition"
            >
              <LogOut size={14} /> Disconnect
            </button>
          </div>
        )}

        {/* COMPLIANCE BADGE */}
        <div className="mt-4 flex items-center gap-2 justify-center opacity-60">
            <ShieldCheck size={14} className="text-green-500" />
            <span className="text-[10px] uppercase tracking-wider font-semibold">Verified Network</span>
        </div>
      </div>
    </div>
  );
}