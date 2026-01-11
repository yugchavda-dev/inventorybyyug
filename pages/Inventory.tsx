
import React, { useState, useEffect } from 'react';
import { Search, Filter, AlertTriangle, CheckCircle2, Package, Loader2 } from 'lucide-react';
import { User, Item } from '../types';
import { DB } from '../services/db';

interface InventoryProps {
  user: User;
}

interface ItemWithDetails extends Item {
  stock: number;
  lastBuy: number;
}

const Inventory: React.FC<InventoryProps> = ({ user }) => {
  const [items, setItems] = useState<ItemWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'low' | 'out'>('all');

  useEffect(() => {
    const fetchInventory = async () => {
      setLoading(true);
      try {
        const rawItems = await DB.getItems(user.id);
        const detailedItems = await Promise.all(rawItems.map(async (item) => {
          const [stock, lastBuy] = await Promise.all([
            DB.getStockLevel(user.id, item.id),
            DB.getLastPurchasePrice(user.id, item.id)
          ]);
          return { ...item, stock, lastBuy };
        }));
        setItems(detailedItems);
      } finally {
        setLoading(false);
      }
    };
    fetchInventory();
  }, [user.id]);

  const filteredItems = items.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          item.barcode.includes(searchTerm);
    if (filterStatus === 'low') return matchesSearch && item.stock > 0 && item.stock <= item.minStockLevel;
    if (filterStatus === 'out') return matchesSearch && item.stock <= 0;
    return matchesSearch;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Store Inventory</h2>
        <div className="text-sm text-slate-500 font-medium">
          {items.length} items total
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="relative md:col-span-2">
          <input
            type="text"
            placeholder="Search by name or barcode..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-4 focus:ring-blue-500/10 outline-none transition-all shadow-sm dark:text-white"
          />
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
        </div>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value as any)}
          className="w-full px-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-4 focus:ring-blue-500/10 outline-none shadow-sm font-bold text-slate-700 dark:text-slate-300"
        >
          <option value="all">All Items</option>
          <option value="low">Low Stock</option>
          <option value="out">Out of Stock</option>
        </select>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-40 space-y-4">
          <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
          <p className="text-slate-400 font-black uppercase tracking-widest text-[10px]">Refreshing Stocklist...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredItems.map(item => {
            const isLow = item.stock > 0 && item.stock <= item.minStockLevel;
            const isOut = item.stock <= 0;

            return (
              <div key={item.id} className="bg-white dark:bg-slate-900/50 p-5 rounded-[32px] border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-xl hover:border-blue-500/30 transition-all group">
                <div className="flex justify-between items-start mb-4">
                  <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded-xl text-slate-400 group-hover:bg-blue-50 group-hover:text-blue-500 dark:group-hover:bg-blue-500/10 transition-colors">
                    <Package size={24} />
                  </div>
                  {isOut ? (
                    <span className="flex items-center space-x-1 text-[10px] font-black uppercase text-red-600 bg-red-50 dark:bg-red-500/10 px-2 py-1 rounded-full">
                      <AlertTriangle size={12} />
                      <span>Out</span>
                    </span>
                  ) : isLow ? (
                    <span className="flex items-center space-x-1 text-[10px] font-black uppercase text-orange-600 bg-orange-50 dark:bg-orange-500/10 px-2 py-1 rounded-full">
                      <AlertTriangle size={12} />
                      <span>Low</span>
                    </span>
                  ) : (
                    <span className="flex items-center space-x-1 text-[10px] font-black uppercase text-green-600 bg-green-50 dark:bg-green-500/10 px-2 py-1 rounded-full">
                      <CheckCircle2 size={12} />
                      <span>Healthy</span>
                    </span>
                  )}
                </div>
                
                <h3 className="font-black text-slate-800 dark:text-white line-clamp-1">{item.name}</h3>
                <p className="text-xs font-mono text-slate-400 mb-4">{item.barcode}</p>
                
                <div className="grid grid-cols-2 gap-2 pt-4 border-t border-slate-50 dark:border-slate-800">
                  <div>
                    <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest">Stock</p>
                    <p className={`text-lg font-black ${isOut ? 'text-red-600' : isLow ? 'text-orange-600' : 'text-slate-700 dark:text-slate-300'}`}>
                      {item.stock}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest">Buy Price</p>
                    <p className="text-lg font-black text-slate-700 dark:text-slate-300">₹{item.lastBuy.toLocaleString()}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!loading && filteredItems.length === 0 && (
        <div className="text-center py-24 bg-white dark:bg-slate-900/50 rounded-[40px] border border-dashed border-slate-200 dark:border-slate-800">
          <Package size={48} className="mx-auto text-slate-200 dark:text-slate-700 mb-4" />
          <h3 className="text-slate-400 font-bold">No items found matching your filters</h3>
        </div>
      )}
    </div>
  );
};

export default Inventory;
