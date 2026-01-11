
import React, { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, Package, AlertCircle, ShoppingCart, PlusCircle, Loader2, Database, Zap } from 'lucide-react';
import { User, DashboardStats, TransactionType } from '../types';
import { DB } from '../services/db';

interface DashboardProps {
  user: User;
  onNavigate: (tab: string) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ user, onNavigate }) => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<DashboardStats>({
    totalItems: 0,
    totalStock: 0,
    todayPurchase: 0,
    todaySales: 0,
    todayProfit: 0,
    lowStockCount: 0
  });

  useEffect(() => {
    const loadDashboardData = async () => {
      setLoading(true);
      try {
        const items = await DB.getItems(user.id);
        const txs = await DB.getTransactions(user.id);
        const today = new Date().setHours(0,0,0,0);

        let totalStock = 0;
        let lowStockCount = 0;
        let todayPurchase = 0;
        let todaySales = 0;
        let todayProfit = 0;

        const itemStockPromises = items.map(item => DB.getStockLevel(user.id, item.id));
        const stockLevels = await Promise.all(itemStockPromises);
        
        items.forEach((item, idx) => {
          const stock = stockLevels[idx];
          totalStock += stock;
          if (stock <= item.minStockLevel) lowStockCount++;
        });

        const purchasePriceMap: Record<string, number> = {};

        for (const tx of txs) {
          const txDate = new Date(tx.timestamp).setHours(0,0,0,0);
          if (txDate === today) {
            if (tx.type === TransactionType.IN) {
              todayPurchase += tx.totalAmount;
            } else {
              todaySales += tx.totalAmount;
              if (!purchasePriceMap[tx.itemId]) {
                purchasePriceMap[tx.itemId] = await DB.getLastPurchasePrice(user.id, tx.itemId);
              }
              const lastPurchasePrice = purchasePriceMap[tx.itemId];
              todayProfit += (tx.unitPrice - lastPurchasePrice) * tx.quantity;
            }
          }
        }

        setStats({
          totalItems: items.length,
          totalStock,
          todayPurchase,
          todaySales,
          todayProfit,
          lowStockCount
        });
      } finally {
        setLoading(false);
      }
    };

    loadDashboardData();
  }, [user.id]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-40 space-y-4">
        <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
        <p className="text-slate-400 font-black uppercase tracking-widest text-[10px]">Syncing with Cloud Ledger...</p>
      </div>
    );
  }

  const cards = [
    { label: "Unique SKUs", value: stats.totalItems, icon: Package, color: "text-blue-600 dark:text-blue-400", bg: "bg-blue-50 dark:bg-blue-900/20" },
    { label: "Inventory Vol.", value: stats.totalStock, icon: Package, color: "text-indigo-600 dark:text-indigo-400", bg: "bg-indigo-50 dark:bg-indigo-900/20" },
    { label: "Purchase (Today)", value: `₹${stats.todayPurchase.toLocaleString()}`, icon: TrendingDown, color: "text-orange-600 dark:text-orange-400", bg: "bg-orange-50 dark:bg-orange-900/20" },
    { label: "Sales (Today)", value: `₹${stats.todaySales.toLocaleString()}`, icon: TrendingUp, color: "text-green-600 dark:text-green-400", bg: "bg-green-50 dark:bg-green-900/20" },
    { label: "Profit (Today)", value: `₹${stats.todayProfit.toLocaleString()}`, icon: TrendingUp, color: "text-emerald-600 dark:text-emerald-400", bg: "bg-emerald-50 dark:bg-emerald-900/20", highlight: true },
    { label: "Low Stock Items", value: stats.lowStockCount, icon: AlertCircle, color: "text-red-600 dark:text-red-400", bg: "bg-red-50 dark:bg-red-900/20" },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-3 mb-1">
            <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">Store Pulse</h2>
            {DB.isCloudMode() ? (
              <div className="flex items-center space-x-1.5 px-3 py-1 bg-emerald-100 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-full text-[9px] font-black uppercase tracking-[0.15em] border border-emerald-200/50 shadow-sm">
                <Zap size={10} className="fill-current" />
                <span>Atlas Cloud Connected</span>
              </div>
            ) : (
              <div className="flex items-center space-x-1.5 px-3 py-1 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-full text-[9px] font-black uppercase tracking-[0.15em] border border-slate-200 dark:border-slate-700">
                <Database size={10} />
                <span>Offline Registry</span>
              </div>
            )}
          </div>
          <p className="text-slate-500 dark:text-slate-400 font-medium tracking-wide">Business Overview for {new Date().toLocaleDateString('en-IN', { dateStyle: 'long' })}</p>
        </div>
        <div className="flex gap-3">
          <button onClick={() => onNavigate('purchase')} className="flex-1 md:flex-none flex items-center justify-center space-x-2 px-6 py-3.5 bg-blue-600 dark:bg-blue-500 text-white rounded-2xl hover:bg-blue-700 dark:hover:bg-blue-600 transition-all shadow-lg shadow-blue-500/20 font-black text-xs uppercase tracking-widest active:scale-95">
            <PlusCircle size={18} />
            <span>Stock In</span>
          </button>
          <button onClick={() => onNavigate('sale')} className="flex-1 md:flex-none flex items-center justify-center space-x-2 px-6 py-3.5 bg-slate-900 dark:bg-slate-800 text-white rounded-2xl hover:bg-slate-800 dark:hover:bg-slate-700 transition-all shadow-lg shadow-slate-950/20 font-black text-xs uppercase tracking-widest active:scale-95 border border-slate-700 dark:border-slate-600">
            <ShoppingCart size={18} />
            <span>Stock Out</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
        {cards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div key={idx} className={`p-5 md:p-7 rounded-[32px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 shadow-sm hover:shadow-xl hover:translate-y-[-4px] transition-all duration-300 ${card.highlight ? 'ring-2 ring-emerald-500/50 ring-offset-4 dark:ring-offset-slate-950' : ''}`}>
              <div className="flex items-start justify-between">
                <div className={`p-3 rounded-2xl ${card.bg} ${card.color}`}>
                  <Icon size={24} strokeWidth={2.5} />
                </div>
              </div>
              <div className="mt-5">
                <p className="text-[10px] text-slate-400 dark:text-slate-500 font-black uppercase tracking-widest leading-none">{card.label}</p>
                <p className={`text-2xl md:text-3xl font-black mt-2 tracking-tight ${card.color}`}>
                  {card.value}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {stats.lowStockCount > 0 && (
        <div className="bg-gradient-to-r from-red-50 to-orange-50 dark:from-red-500/10 dark:to-orange-500/5 border border-red-100 dark:border-red-500/20 rounded-[32px] p-6 flex items-center space-x-5 animate-in slide-in-from-top-4 duration-500">
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl text-red-600 dark:text-red-400 shadow-sm">
            <AlertCircle size={28} strokeWidth={2.5} />
          </div>
          <div className="flex-1">
            <h4 className="font-black text-red-900 dark:text-red-200 text-lg">Inventory Warning</h4>
            <p className="text-sm text-red-700/70 dark:text-red-400/70 font-bold uppercase tracking-wide">{stats.lowStockCount} items require immediate restocking</p>
          </div>
          <button onClick={() => onNavigate('inventory')} className="hidden sm:block px-6 py-3 bg-red-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-red-700 shadow-lg shadow-red-600/20 transition-all active:scale-95">Manage Stock</button>
        </div>
      )}
      
      {!DB.isCloudMode() && (
        <div className="p-10 bg-blue-50/50 dark:bg-blue-500/5 border border-dashed border-blue-200 dark:border-blue-800 rounded-[48px] text-center">
          <h4 className="text-lg font-black text-slate-900 dark:text-white mb-2">Connect Your MongoDB Cluster</h4>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-6 max-w-md mx-auto">
            You are currently using Local Storage. To sync your store globally on the `jayrajsinhinventorymana` cluster, add your Atlas Data API keys in the code.
          </p>
          <div className="flex justify-center">
             <code className="bg-white dark:bg-slate-900 px-4 py-2 rounded-xl text-xs font-mono text-blue-600 border border-slate-200 dark:border-slate-800">
               services/db.ts -> MONGODB_CONFIG
             </code>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
