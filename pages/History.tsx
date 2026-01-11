
import React, { useState, useEffect } from 'react';
/* Added History as HistoryIcon to avoid naming collision with the component */
import { ArrowDownLeft, ArrowUpRight, Search, Calendar, User as UserIcon, Tag, History as HistoryIcon } from 'lucide-react';
import { User, Transaction, TransactionType, Item, Category } from '../types';
import { DB } from '../services/db';

interface HistoryProps {
  user: User;
}

const History: React.FC<HistoryProps> = ({ user }) => {
  const [txs, setTxs] = useState<Transaction[]>([]);
  const [items, setItems] = useState<Record<string, Item>>({});
  const [categories, setCategories] = useState<Record<string, Category>>({});
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    // Fix: Made logic async to correctly await DB results
    const fetchData = async () => {
      const allTxs = await DB.getTransactions(user.id);
      const sortedTxs = allTxs.sort((a,b) => b.timestamp - a.timestamp);
      const rawItems = await DB.getItems(user.id);
      const rawCats = await DB.getCategories(user.id);
      
      setItems(rawItems.reduce((acc, item) => ({ ...acc, [item.id]: item }), {}));
      setCategories(rawCats.reduce((acc, cat) => ({ ...acc, [cat.id]: cat }), {}));
      setTxs(sortedTxs);
    };
    fetchData();
  }, [user.id]);

  const filteredTxs = txs.filter(tx => {
    const item = items[tx.itemId];
    const cat = item ? categories[item.categoryId || ''] : null;
    const matchesSearch = 
      item?.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      item?.barcode.includes(searchTerm) ||
      cat?.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = typeFilter === 'all' || tx.type === typeFilter;
    return matchesSearch && matchesType;
  });

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black text-slate-900 dark:text-white">Transaction Register</h2>
          <p className="text-slate-500 dark:text-slate-400 font-medium">Audit log of every stock movement</p>
        </div>
        <div className="flex items-center space-x-2 bg-white dark:bg-slate-900 px-5 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <Calendar size={18} className="text-blue-500" />
          <span className="text-sm font-black text-slate-700 dark:text-slate-300 uppercase tracking-widest">Global Log</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="md:col-span-2 relative">
          <input
            type="text"
            placeholder="Search by product, barcode or category..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl focus:ring-4 focus:ring-blue-500/10 dark:focus:ring-blue-500/20 outline-none shadow-sm transition-all dark:text-white font-bold text-sm"
          />
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
        </div>
        <div className="flex bg-slate-100 dark:bg-slate-800/50 p-1.5 rounded-2xl shadow-inner md:col-span-2">
          <button 
            onClick={() => setTypeFilter('all')}
            className={`flex-1 py-2.5 text-xs font-black uppercase tracking-widest rounded-xl transition-all ${typeFilter === 'all' ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-white shadow-md' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
          >
            All Logs
          </button>
          <button 
            onClick={() => setTypeFilter(TransactionType.IN)}
            className={`flex-1 py-2.5 text-xs font-black uppercase tracking-widest rounded-xl transition-all ${typeFilter === TransactionType.IN ? 'bg-blue-600 text-white shadow-md' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
          >
            Stock In
          </button>
          <button 
            onClick={() => setTypeFilter(TransactionType.OUT)}
            className={`flex-1 py-2.5 text-xs font-black uppercase tracking-widest rounded-xl transition-all ${typeFilter === TransactionType.OUT ? 'bg-emerald-600 text-white shadow-md' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
          >
            Sales Out
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-[32px] border border-slate-200 dark:border-slate-800 shadow-xl shadow-slate-200/20 dark:shadow-none overflow-hidden overflow-x-auto">
        <table className="w-full text-left min-w-[900px]">
          <thead className="bg-slate-50/50 dark:bg-slate-800/30 border-b border-slate-100 dark:border-slate-800">
            <tr>
              <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Log Type</th>
              <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Product & Details</th>
              <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Qty</th>
              <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Unit Price</th>
              <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Total Sell/Purchase</th>
              <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Time</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
            {filteredTxs.map(tx => {
              const item = items[tx.itemId];
              const isIn = tx.type === TransactionType.IN;
              const cat = item ? categories[item.categoryId || ''] : null;
              return (
                <tr key={tx.id} className="hover:bg-slate-50/30 dark:hover:bg-slate-800/50 transition-colors">
                  <td className="px-8 py-6">
                    <div className={`inline-flex items-center space-x-2 px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${isIn ? 'text-blue-600 bg-blue-50 dark:bg-blue-500/10' : 'text-emerald-600 bg-emerald-50 dark:bg-emerald-500/10'}`}>
                      {isIn ? <ArrowDownLeft size={12} strokeWidth={3} /> : <ArrowUpRight size={12} strokeWidth={3} />}
                      <span>{isIn ? 'PURCHASE' : 'SALE'}</span>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <p className="text-sm font-black text-slate-900 dark:text-white">{item?.name || 'Unknown'}</p>
                    <div className="flex items-center space-x-2 mt-1">
                      <span className="text-[9px] font-mono text-slate-400">{item?.barcode}</span>
                      {cat && (
                        <span className="text-[9px] font-black text-slate-300 dark:text-slate-600 flex items-center">
                          <Tag size={8} className="mr-1" />
                          {cat.name.toUpperCase()}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-8 py-6 text-right">
                    <span className="text-sm font-black text-slate-900 dark:text-white bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-lg">{tx.quantity}</span>
                  </td>
                  <td className="px-8 py-6 text-right">
                    <span className="text-sm font-bold text-slate-500 dark:text-slate-400">₹{tx.unitPrice.toLocaleString()}</span>
                  </td>
                  <td className="px-8 py-6 text-right">
                    <span className={`text-lg font-black ${isIn ? 'text-slate-900 dark:text-white' : 'text-emerald-600 dark:text-emerald-400'}`}>
                      ₹{tx.totalAmount.toLocaleString()}
                    </span>
                  </td>
                  <td className="px-8 py-6 text-right whitespace-nowrap">
                    <p className="text-xs font-black text-slate-800 dark:text-slate-200">{new Date(tx.timestamp).toLocaleDateString()}</p>
                    <p className="text-[10px] text-slate-400 font-bold uppercase">{new Date(tx.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {filteredTxs.length === 0 && (
          <div className="py-24 text-center">
            <div className="inline-flex items-center justify-center p-6 bg-slate-50 dark:bg-slate-800/50 rounded-full mb-4">
              {/* Used HistoryIcon instead of History component */}
              <HistoryIcon size={48} className="text-slate-200 dark:text-slate-700" />
            </div>
            <p className="text-slate-400 font-medium">No transactions found matching your filters.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default History;
