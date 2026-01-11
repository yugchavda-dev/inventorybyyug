
import React, { useState, useMemo, useEffect } from 'react';
import { ShoppingCart, ArrowRight, Package, Search, Tag, Smartphone, Laptop, Layers } from 'lucide-react';
import { User, Item, TransactionType, Transaction, Category } from '../types';
import { DB } from '../services/db';
import BarcodeScanner from '../components/BarcodeScanner';

interface SaleProps {
  user: User;
  onSuccess: () => void;
}

const Sale: React.FC<SaleProps> = ({ user, onSuccess }) => {
  const [item, setItem] = useState<Item | null>(null);
  const [sellingPrice, setSellingPrice] = useState<number>(0);
  const [quantity, setQuantity] = useState<number>(1);
  const [stock, setStock] = useState(0);

  const [categories, setCategories] = useState<Category[]>([]);
  const [allItems, setAllItems] = useState<Item[]>([]);
  const [itemSearch, setItemSearch] = useState('');
  
  // Maps to store pre-calculated stock levels and last purchase prices
  const [stockLevels, setStockLevels] = useState<Record<string, number>>({});
  const [lastPrices, setLastPrices] = useState<Record<string, number>>({});

  useEffect(() => {
    // Fix: Made initialization async to correctly await DB results
    const init = async () => {
      const cats = await DB.getCategories(user.id);
      const items = await DB.getItems(user.id);
      setCategories(cats);
      setAllItems(items);

      const stocks: Record<string, number> = {};
      const prices: Record<string, number> = {};

      await Promise.all(items.map(async (i) => {
        const [s, p] = await Promise.all([
          DB.getStockLevel(user.id, i.id),
          DB.getLastPurchasePrice(user.id, i.id)
        ]);
        stocks[i.id] = s;
        prices[i.id] = p;
      }));

      setStockLevels(stocks);
      setLastPrices(prices);
    };
    init();
  }, [user.id]);

  // Fix: Made handleScan async to correctly await DB results
  const handleScan = async (barcode: string) => {
    const found = await DB.getItemByBarcode(user.id, barcode);
    if (found) {
      const currentStock = await DB.getStockLevel(user.id, found.id);
      const allTxs = await DB.getTransactions(user.id);
      
      const lastTx = allTxs
        .filter(t => t.itemId === found.id && t.type === TransactionType.IN)
        .sort((a,b) => b.timestamp - a.timestamp)[0];
      
      const suggestedPrice = lastTx ? lastTx.unitPrice * (1 + (lastTx.marginPercent || 20) / 100) : 0;

      setItem(found);
      setSellingPrice(suggestedPrice);
      setStock(currentStock);
      setQuantity(1);
    } else {
      alert("Item not found. Register it via Stock In first.");
    }
  };

  const handleSale = async () => {
    if (!item) return;
    if (quantity > stock) {
      alert("Insufficient stock!");
      return;
    }
    if (sellingPrice <= 0) {
      alert("Invalid price.");
      return;
    }

    const tx: Transaction = {
      id: crypto.randomUUID(),
      type: TransactionType.OUT,
      itemId: item.id,
      quantity,
      unitPrice: sellingPrice,
      totalAmount: sellingPrice * quantity,
      userId: user.id,
      performedBy: user.id,
      timestamp: Date.now()
    };

    await DB.saveTransaction(tx);
    alert("Sold!");
    onSuccess();
  };

  const filteredItems = useMemo(() => {
    return allItems.filter(i => {
      const nameMatch = i.name.toLowerCase().includes(itemSearch.toLowerCase());
      const barcodeMatch = i.barcode.includes(itemSearch);
      const catMatch = categories.find(c => c.id === i.categoryId)?.name.toLowerCase().includes(itemSearch.toLowerCase());
      return nameMatch || barcodeMatch || catMatch;
    });
  }, [allItems, itemSearch, categories]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-in slide-in-from-bottom-4 duration-500">
      
      <div className="lg:col-span-5 space-y-6">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 rounded-2xl">
            <ShoppingCart size={24} strokeWidth={2.5} />
          </div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white">Checkout</h2>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-6">
          <div className="space-y-1.5">
            <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest ml-1">Quick Barcode Scan</label>
            <BarcodeScanner onScan={handleScan} />
          </div>

          {item && (
            <div className="space-y-6 p-5 bg-slate-50 dark:bg-slate-800/50 rounded-[28px] border border-slate-200 dark:border-slate-800 animate-in fade-in zoom-in duration-300">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[10px] font-black text-blue-600 dark:text-blue-400 uppercase tracking-widest">Selected Product</span>
                  <h3 className="font-black text-xl text-slate-900 dark:text-white leading-tight mt-1">{item.name}</h3>
                  <p className="text-xs font-mono text-slate-400 mt-1">{item.barcode}</p>
                </div>
                <div className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase ${stock > 0 ? 'bg-green-100 dark:bg-green-500/20 text-green-700 dark:text-green-400' : 'bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-400'}`}>
                  {stock} available
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Sale Price</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-900 dark:text-white font-black">₹</span>
                    <input
                      type="number"
                      value={sellingPrice || ''}
                      onChange={(e) => setSellingPrice(Number(e.target.value))}
                      className="w-full pl-9 pr-4 py-4 rounded-2xl border border-slate-400 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-black text-xl focus:ring-4 focus:ring-emerald-500/20 outline-none transition-all"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Qty to Sell</label>
                  <input
                    type="number"
                    value={quantity || ''}
                    max={stock}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="w-full px-4 py-4 rounded-2xl border border-slate-400 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-black text-xl focus:ring-4 focus:ring-emerald-500/20 outline-none transition-all"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-6 border-t border-slate-200 dark:border-slate-700">
                <div>
                  <p className="text-[9px] text-slate-400 dark:text-slate-500 uppercase font-black tracking-widest">Grand Total</p>
                  <p className="text-3xl font-black text-emerald-600 dark:text-emerald-400">₹{(sellingPrice * quantity).toLocaleString()}</p>
                </div>
                <button
                  onClick={handleSale}
                  className="px-8 py-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-black text-sm shadow-xl shadow-emerald-500/20 active:scale-95 transition-all flex items-center space-x-2"
                >
                  <span>Complete Sale</span>
                  <ArrowRight size={18} />
                </button>
              </div>
            </div>
          )}

          {!item && (
            <div className="py-20 flex flex-col items-center justify-center text-slate-300 dark:text-slate-700">
              <div className="p-6 rounded-full bg-slate-50 dark:bg-slate-800/50 mb-4">
                <Package size={48} strokeWidth={1.5} />
              </div>
              <p className="text-sm font-bold">Select an item from the list to begin checkout</p>
            </div>
          )}
        </div>
      </div>

      <div className="lg:col-span-7 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 rounded-2xl">
              <Layers size={24} strokeWidth={2.5} />
            </div>
            <h2 className="text-2xl font-black text-slate-900 dark:text-white">Pick Items</h2>
          </div>
          <div className="relative max-w-xs w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              placeholder="Search by name, price, category..." 
              value={itemSearch}
              onChange={e => setItemSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-bold dark:text-white outline-none focus:ring-4 focus:ring-blue-500/10"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {filteredItems.map(i => {
            // Fix: Use pre-calculated values
            const stockLevel = stockLevels[i.id] || 0;
            const price = (lastPrices[i.id] || 0) * 1.2; // Default 20% margin if no specific logic
            const cat = categories.find(c => c.id === i.categoryId);
            return (
              <button 
                key={i.id}
                onClick={() => handleScan(i.barcode)}
                className="group text-left bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-xl hover:border-blue-500 dark:hover:border-blue-500 transition-all duration-300 relative overflow-hidden"
              >
                <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-full -mr-12 -mt-12 group-hover:scale-150 transition-transform"></div>
                <div className="relative x-10 flex flex-col h-full justify-between">
                  <div>
                    <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">{cat?.name || 'ELECTRONICS'}</span>
                    <h4 className="text-sm font-black text-slate-900 dark:text-white mt-1 leading-tight group-hover:text-blue-600 transition-colors">{i.name}</h4>
                  </div>
                  <div className="mt-4 flex items-end justify-between">
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Approx Price</p>
                      <p className="text-lg font-black text-slate-900 dark:text-white">₹{price.toLocaleString(undefined, { maximumFractionDigits: 0 })}</p>
                    </div>
                    <div className={`text-[10px] font-black px-2 py-1 rounded-lg ${stockLevel > 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {stockLevel} Units
                    </div>
                  </div>
                </div>
              </button>
            )
          })}
        </div>

        {filteredItems.length === 0 && (
          <div className="p-20 text-center bg-white dark:bg-slate-900 rounded-[40px] border border-dashed border-slate-200 dark:border-slate-800 text-slate-400 font-medium">
            No products found matching your search.
          </div>
        )}
      </div>
    </div>
  );
};

export default Sale;
