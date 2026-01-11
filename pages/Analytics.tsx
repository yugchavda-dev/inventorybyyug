
import React, { useMemo, useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { TrendingUp, TrendingDown, Package, AlertCircle, Clock, Calendar } from 'lucide-react';
import { User, Transaction, TransactionType, Item } from '../types';
import { DB } from '../services/db';

type TimeRange = '1W' | '1M' | '1Y' | '5Y';

interface AnalyticsProps {
  user: User;
}

const Analytics: React.FC<AnalyticsProps> = ({ user }) => {
  const [range, setRange] = useState<TimeRange>('1W');
  const [txs, setTxs] = useState<Transaction[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [lastPurchasePriceMap, setLastPurchasePriceMap] = useState<Record<string, number>>({});
  const [stockLevels, setStockLevels] = useState<Record<string, number>>({});

  useEffect(() => {
    // Fix: Made logic async to correctly await DB results
    const fetchData = async () => {
      const allTxs = await DB.getTransactions(user.id);
      const allItems = await DB.getItems(user.id);
      
      setTxs(allTxs);
      setItems(allItems);

      // Pre-calculate last purchase prices and stock levels locally to avoid nested async calls in calculations
      const prices: Record<string, number> = {};
      const stocks: Record<string, number> = {};

      // Calculate last purchase prices from txs array
      allTxs
        .filter(t => t.type === TransactionType.IN)
        .sort((a, b) => a.timestamp - b.timestamp)
        .forEach(t => {
          prices[t.itemId] = t.unitPrice;
        });
      
      // Calculate stock levels from txs array
      allItems.forEach(item => {
        const itemTxs = allTxs.filter(t => t.itemId === item.id);
        stocks[item.id] = itemTxs.reduce((acc, t) => {
          return t.type === TransactionType.IN ? acc + t.quantity : acc - t.quantity;
        }, 0);
      });

      setLastPurchasePriceMap(prices);
      setStockLevels(stocks);
    };
    fetchData();
  }, [user.id]);

  const chartData = useMemo(() => {
    const data: { name: string, sales: number, purchases: number, profit: number }[] = [];
    const now = new Date();

    if (range === '1W' || range === '1M') {
      const days = range === '1W' ? 7 : 30;
      for (let i = days - 1; i >= 0; i--) {
        const d = new Date();
        d.setDate(now.getDate() - i);
        const dateStr = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        
        let sales = 0, purchases = 0, profit = 0;
        txs.forEach(tx => {
          const txDate = new Date(tx.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          if (txDate === dateStr) {
            if (tx.type === TransactionType.OUT) {
              sales += tx.totalAmount;
              // Fix: Used pre-calculated local map
              const lastCost = lastPurchasePriceMap[tx.itemId] || 0;
              profit += (tx.unitPrice - lastCost) * tx.quantity;
            } else {
              purchases += tx.totalAmount;
            }
          }
        });
        data.push({ name: dateStr, sales, purchases, profit });
      }
    } else {
      const months = range === '1Y' ? 12 : 60;
      for (let i = months - 1; i >= 0; i--) {
        const d = new Date();
        d.setMonth(now.getMonth() - i);
        const monthStr = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
        
        let sales = 0, purchases = 0, profit = 0;
        txs.forEach(tx => {
          const txDate = new Date(tx.timestamp).toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
          if (txDate === monthStr) {
            if (tx.type === TransactionType.OUT) {
              sales += tx.totalAmount;
              // Fix: Used pre-calculated local map
              const lastCost = lastPurchasePriceMap[tx.itemId] || 0;
              profit += (tx.unitPrice - lastCost) * tx.quantity;
            } else {
              purchases += tx.totalAmount;
            }
          }
        });
        data.push({ name: monthStr, sales, purchases, profit });
      }
    }

    return data;
  }, [txs, range, lastPurchasePriceMap]);

  const topItems = useMemo(() => {
    const salesMap: Record<string, { name: string, qty: number, revenue: number }> = {};
    txs.filter(t => t.type === TransactionType.OUT).forEach(tx => {
      if (!salesMap[tx.itemId]) {
        const item = items.find(i => i.id === tx.itemId);
        salesMap[tx.itemId] = { name: item?.name || 'Unknown', qty: 0, revenue: 0 };
      }
      salesMap[tx.itemId].qty += tx.quantity;
      salesMap[tx.itemId].revenue += tx.totalAmount;
    });
    return Object.values(salesMap).sort((a, b) => b.revenue - a.revenue).slice(0, 5);
  }, [items, txs]);

  const totals = useMemo(() => {
    let totalSales = 0, totalPurchases = 0, totalProfit = 0;
    txs.forEach(tx => {
      if (tx.type === TransactionType.OUT) {
        totalSales += tx.totalAmount;
        // Fix: Used pre-calculated local map
        const lastCost = lastPurchasePriceMap[tx.itemId] || 0;
        totalProfit += (tx.unitPrice - lastCost) * tx.quantity;
      } else {
        totalPurchases += tx.totalAmount;
      }
    });
    return { totalSales, totalPurchases, totalProfit };
  }, [txs, lastPurchasePriceMap]);

  const deadStock = useMemo(() => {
    const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
    return items.filter(item => {
      const itemSales = txs.filter(t => t.itemId === item.id && t.type === TransactionType.OUT);
      if (itemSales.length === 0) return true;
      const lastSale = Math.max(...itemSales.map(s => s.timestamp));
      return lastSale < thirtyDaysAgo;
    }).slice(0, 5);
  }, [items, txs]);

  return (
    <div className="space-y-10 animate-in fade-in duration-500 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">Business Intelligence</h2>
          <p className="text-slate-500 dark:text-slate-400 font-medium mt-1 tracking-wide">Data-driven performance insights</p>
        </div>
        
        <div className="flex p-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm">
          {(['1W', '1M', '1Y', '5Y'] as TimeRange[]).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-5 py-2 text-[10px] font-black uppercase tracking-[0.2em] rounded-xl transition-all ${
                range === r 
                  ? 'bg-blue-600 dark:bg-blue-500 text-white shadow-lg shadow-blue-500/20' 
                  : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-900/50 p-7 rounded-[36px] border border-slate-200 dark:border-slate-800 shadow-sm group hover:border-blue-500/30 transition-all">
          <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2">Revenue Generated</p>
          <div className="flex items-center justify-between">
            <p className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">₹{totals.totalSales.toLocaleString()}</p>
            <div className="p-3 bg-green-50 dark:bg-green-500/10 text-green-600 dark:text-green-400 rounded-2xl group-hover:scale-110 transition-transform"><TrendingUp size={24} /></div>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900/50 p-7 rounded-[36px] border border-slate-200 dark:border-slate-800 shadow-sm group hover:border-orange-500/30 transition-all">
          <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2">Cost of Goods</p>
          <div className="flex items-center justify-between">
            <p className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">₹{totals.totalPurchases.toLocaleString()}</p>
            <div className="p-3 bg-orange-50 dark:bg-orange-500/10 text-orange-600 dark:text-orange-400 rounded-2xl group-hover:scale-110 transition-transform"><TrendingDown size={24} /></div>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900/50 p-7 rounded-[36px] border-b-8 border-b-blue-600 border border-slate-200 dark:border-slate-800 shadow-sm group hover:border-blue-500 transition-all">
          <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2">Operating Profit</p>
          <div className="flex items-center justify-between">
            <p className="text-3xl font-black text-blue-600 dark:text-blue-400 tracking-tight">₹{totals.totalProfit.toLocaleString()}</p>
            <div className="p-3 bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-2xl group-hover:scale-110 transition-transform"><TrendingUp size={24} /></div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white dark:bg-slate-900 p-8 rounded-[48px] border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <h3 className="font-black text-slate-800 dark:text-white tracking-tight">Sales Distribution</h3>
            <div className="flex space-x-4">
              <div className="flex items-center space-x-1.5"><div className="w-2.5 h-2.5 rounded-full bg-blue-500" /><span className="text-[9px] text-slate-400 dark:text-slate-500 font-black uppercase tracking-widest">Revenue</span></div>
              <div className="flex items-center space-x-1.5"><div className="w-2.5 h-2.5 rounded-full bg-slate-200 dark:bg-slate-700" /><span className="text-[9px] text-slate-400 dark:text-slate-500 font-black uppercase tracking-widest">Cost</span></div>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="6 6" vertical={false} stroke="#e2e8f033" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: '#64748b', fontWeight: 800 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: '#64748b', fontWeight: 800 }} />
                <Tooltip 
                  cursor={{ fill: '#3b82f60a' }} 
                  contentStyle={{ borderRadius: '24px', border: 'none', backgroundColor: '#0f172a', color: '#fff', fontSize: '10px', padding: '12px' }} 
                />
                <Bar dataKey="sales" fill="#3b82f6" radius={[6, 6, 0, 0]} barSize={range === '1W' ? 30 : 15} />
                <Bar dataKey="purchases" fill="#94a3b833" radius={[6, 6, 0, 0]} barSize={range === '1W' ? 30 : 15} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-8 rounded-[48px] border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <h3 className="font-black text-slate-800 dark:text-white tracking-tight">Profit Accumulation</h3>
            <div className="flex items-center space-x-1.5"><div className="w-2.5 h-2.5 rounded-full bg-emerald-500" /><span className="text-[9px] text-slate-400 dark:text-slate-500 font-black uppercase tracking-widest">INR Value</span></div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="6 6" vertical={false} stroke="#e2e8f033" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: '#64748b', fontWeight: 800 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: '#64748b', fontWeight: 800 }} />
                <Tooltip contentStyle={{ borderRadius: '24px', border: 'none', backgroundColor: '#0f172a', color: '#fff', fontSize: '10px', padding: '12px' }} />
                <Area type="monotone" dataKey="profit" stroke="#10b981" strokeWidth={4} fillOpacity={1} fill="url(#colorProfit)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white dark:bg-slate-900 p-8 rounded-[48px] border border-slate-200 dark:border-slate-800 shadow-sm">
          <h3 className="font-black text-xl text-slate-800 dark:text-white mb-8 flex items-center space-x-3">
            <div className="p-2.5 bg-blue-500/10 text-blue-500 rounded-xl"><Package size={22} strokeWidth={2.5} /></div>
            <span>Top Performing SKUs</span>
          </h3>
          <div className="space-y-4">
            {topItems.map((item, i) => (
              <div key={i} className="flex items-center justify-between p-5 bg-slate-50 dark:bg-slate-800/50 rounded-3xl border border-slate-100 dark:border-slate-800 hover:scale-[1.02] transition-transform">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 flex items-center justify-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 rounded-2xl font-black text-sm shadow-sm">#{i+1}</div>
                  <div>
                    <p className="text-sm font-black text-slate-900 dark:text-white">{item.name}</p>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 font-black uppercase tracking-tight mt-0.5">{item.qty} units moved</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-lg font-black text-slate-900 dark:text-white">₹{item.revenue.toLocaleString()}</p>
                  <div className="flex items-center justify-end space-x-1 mt-0.5">
                    <TrendingUp size={12} className="text-green-500" />
                    <span className="text-[9px] text-green-500 font-black uppercase">Top Contribution</span>
                  </div>
                </div>
              </div>
            ))}
            {topItems.length === 0 && <div className="py-20 text-center text-slate-400 font-bold text-sm italic">No sales activity recorded.</div>}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-8 rounded-[48px] border border-slate-200 dark:border-slate-800 shadow-sm">
          <h3 className="font-black text-xl text-slate-800 dark:text-white mb-2 flex items-center space-x-3">
            <div className="p-2.5 bg-orange-500/10 text-orange-500 rounded-xl"><Clock size={22} strokeWidth={2.5} /></div>
            <span>Stock Retention Check</span>
          </h3>
          <p className="text-xs text-slate-400 dark:text-slate-500 mb-8 font-bold italic ml-12">Items with zero sales in the last 30 days</p>
          <div className="space-y-4">
            {deadStock.map((item, i) => {
               const stock = stockLevels[item.id] || 0;
               return (
                <div key={i} className="flex items-center justify-between p-5 bg-orange-50/50 dark:bg-orange-500/5 border border-orange-100/50 dark:border-orange-500/20 rounded-3xl">
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 flex items-center justify-center bg-white dark:bg-slate-900 border border-orange-100 dark:border-orange-900/50 text-orange-500 rounded-2xl shadow-sm">
                      <AlertCircle size={22} strokeWidth={2.5} />
                    </div>
                    <div>
                      <p className="text-sm font-black text-slate-900 dark:text-white">{item.name}</p>
                      <p className="text-[10px] text-orange-400 font-black uppercase mt-0.5">{stock} units aging in shelf</p>
                    </div>
                  </div>
                  <button className="px-4 py-2 bg-white dark:bg-slate-900 border border-orange-200 dark:border-orange-900/50 text-[10px] font-black uppercase text-orange-600 dark:text-orange-400 rounded-xl shadow-sm hover:bg-orange-600 hover:text-white transition-all">Action</button>
                </div>
               );
            })}
            {deadStock.length === 0 && <div className="py-20 text-center text-slate-400 font-bold text-sm italic">Excellent! Your inventory is highly liquid.</div>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;
