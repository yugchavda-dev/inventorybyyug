
import React, { useState, useEffect, useMemo } from 'react';
import { Save, Plus, Package, Tag, Search, PlusCircle, LayoutGrid, Layers } from 'lucide-react';
import { User, Item, TransactionType, Transaction, Category } from '../types';
import { DB } from '../services/db';
import BarcodeScanner from '../components/BarcodeScanner';

interface PurchaseProps {
  user: User;
  onSuccess: () => void;
}

const Purchase: React.FC<PurchaseProps> = ({ user, onSuccess }) => {
  const [barcode, setBarcode] = useState('');
  const [item, setItem] = useState<Partial<Item>>({ name: '', minStockLevel: 5, categoryId: '' });
  const [purchasePrice, setPurchasePrice] = useState<number>(0);
  const [quantity, setQuantity] = useState<number>(1);
  const [margin, setMargin] = useState<number>(20);
  const [isExisting, setIsExisting] = useState(false);
  const [currentStock, setCurrentStock] = useState(0);

  // Category State
  const [categories, setCategories] = useState<Category[]>([]);
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  // Item List / Search
  const [allItems, setAllItems] = useState<Item[]>([]);
  const [itemSearch, setItemSearch] = useState('');
  
  // Maps to store pre-calculated stock levels and last purchase prices
  const [stockLevels, setStockLevels] = useState<Record<string, number>>({});
  const [lastPrices, setLastPrices] = useState<Record<string, number>>({});

  useEffect(() => {
    refreshData();
  }, [user.id]);

  // Fix: Made refreshData async and added logic to pre-calculate stock and prices
  const refreshData = async () => {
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

  // Fix: Made handleBarcodeChange async to correctly await DB results
  const handleBarcodeChange = async (scannedBarcode: string) => {
    setBarcode(scannedBarcode);
    const existingItem = await DB.getItemByBarcode(user.id, scannedBarcode);
    if (existingItem) {
      setItem(existingItem);
      setIsExisting(true);
      const lastPrice = await DB.getLastPurchasePrice(user.id, existingItem.id);
      const stock = await DB.getStockLevel(user.id, existingItem.id);
      setPurchasePrice(lastPrice);
      setCurrentStock(stock);
    } else {
      setItem({ name: '', minStockLevel: 5, categoryId: item.categoryId });
      setIsExisting(false);
      setPurchasePrice(0);
      setCurrentStock(0);
    }
  };

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) return;
    const cat: Category = {
      id: crypto.randomUUID(),
      name: newCategoryName.trim(),
      userId: user.id
    };
    await DB.saveCategory(cat);
    setCategories(prev => [...prev, cat]);
    setNewCategoryName('');
    setIsAddingCategory(false);
    setItem(prev => ({ ...prev, categoryId: cat.id }));
  };

  const handleSave = async () => {
    if (!barcode || !item.name || purchasePrice <= 0 || quantity <= 0) {
      alert("Please fill all details correctly.");
      return;
    }

    let finalItem: Item;
    if (isExisting && item.id) {
      finalItem = { ...item } as Item;
    } else {
      finalItem = {
        id: crypto.randomUUID(),
        barcode,
        name: item.name!,
        description: '',
        categoryId: item.categoryId || '',
        userId: user.id,
        minStockLevel: item.minStockLevel || 5
      };
      await DB.saveItem(finalItem);
    }

    const tx: Transaction = {
      id: crypto.randomUUID(),
      type: TransactionType.IN,
      itemId: finalItem.id,
      quantity,
      unitPrice: purchasePrice,
      totalAmount: purchasePrice * quantity,
      marginPercent: margin,
      userId: user.id,
      performedBy: user.id,
      timestamp: Date.now()
    };

    await DB.saveTransaction(tx);
    alert("Stock added successfully!");
    onSuccess();
  };

  const filteredItems = useMemo(() => {
    return allItems.filter(i => 
      i.name.toLowerCase().includes(itemSearch.toLowerCase()) ||
      i.barcode.includes(itemSearch) ||
      categories.find(c => c.id === i.categoryId)?.name.toLowerCase().includes(itemSearch.toLowerCase())
    );
  }, [allItems, itemSearch, categories]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-in slide-in-from-bottom-4 duration-500">
      
      {/* FORM SECTION */}
      <div className="lg:col-span-5 space-y-6">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 rounded-2xl">
            <Plus size={24} strokeWidth={2.5} />
          </div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white">Stock In</h2>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl shadow-slate-200/40 dark:shadow-none space-y-6">
          <div className="space-y-1.5">
            <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest ml-1">Scan or Enter Barcode</label>
            <BarcodeScanner onScan={handleBarcodeChange} />
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest ml-1">Product Name</label>
              <input
                type="text"
                value={item.name}
                readOnly={isExisting}
                onChange={(e) => setItem({ ...item, name: e.target.value })}
                placeholder="e.g. Sony WH-1000XM5"
                className={`w-full px-4 py-3.5 rounded-2xl border ${isExisting ? 'bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-500 cursor-not-allowed border-slate-200 dark:border-slate-800' : 'border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:ring-4 focus:ring-blue-500/10 outline-none transition-all'}`}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest ml-1">Category</label>
              <div className="flex space-x-2">
                <select
                  disabled={isExisting}
                  value={item.categoryId || ''}
                  onChange={(e) => setItem({ ...item, categoryId: e.target.value })}
                  className="flex-1 px-4 py-3.5 rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-white outline-none focus:ring-4 focus:ring-blue-500/10 disabled:opacity-50"
                >
                  <option value="">Select Category</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                {!isExisting && (
                  <button 
                    onClick={() => setIsAddingCategory(true)}
                    className="p-3.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-2xl hover:bg-slate-200 transition-colors"
                  >
                    <Plus size={20} />
                  </button>
                )}
              </div>
            </div>

            {isAddingCategory && (
              <div className="p-4 bg-blue-50 dark:bg-blue-500/10 rounded-2xl border border-blue-100 dark:border-blue-500/20 space-y-3 animate-in fade-in zoom-in duration-200">
                <input 
                  autoFocus
                  placeholder="Category Name" 
                  value={newCategoryName}
                  onChange={e => setNewCategoryName(e.target.value)}
                  className="w-full px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-500/30 text-sm dark:text-white outline-none"
                />
                <div className="flex space-x-2">
                  <button onClick={handleAddCategory} className="flex-1 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold">Add</button>
                  <button onClick={() => setIsAddingCategory(false)} className="px-4 py-2 bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-xl text-xs font-bold">Cancel</button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest ml-1">Buy Price (Per Unit)</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-900 dark:text-white font-black">₹</span>
                  <input
                    type="number"
                    value={purchasePrice || ''}
                    onChange={(e) => setPurchasePrice(Number(e.target.value))}
                    className="w-full pl-9 pr-4 py-3.5 rounded-2xl border border-slate-400 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-black text-lg focus:ring-4 focus:ring-blue-500/10 outline-none transition-all"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest ml-1">Quantity</label>
                <input
                  type="number"
                  value={quantity || ''}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                  className="w-full px-4 py-3.5 rounded-2xl border border-slate-400 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-black text-lg focus:ring-4 focus:ring-blue-500/10 outline-none transition-all"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest ml-1">Profit Margin (%)</label>
              <input
                type="number"
                value={margin}
                onChange={(e) => setMargin(Number(e.target.value))}
                className="w-full px-4 py-3.5 rounded-2xl border border-slate-400 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-black text-lg focus:ring-4 focus:ring-blue-500/10 outline-none transition-all"
              />
            </div>
          </div>

          <div className="pt-6 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <div>
              <p className="text-[9px] text-slate-400 dark:text-slate-500 uppercase font-black tracking-widest">Total Invoice Amount</p>
              <p className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">₹{(purchasePrice * quantity).toLocaleString()}</p>
            </div>
            <button
              onClick={handleSave}
              className="px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-sm shadow-xl shadow-blue-500/20 active:scale-95 transition-all flex items-center space-x-2"
            >
              <Save size={18} />
              <span>Finalize</span>
            </button>
          </div>
        </div>
      </div>

      {/* SEARCH/LISTING SECTION */}
      <div className="lg:col-span-7 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-indigo-100 dark:bg-indigo-50/20 text-indigo-600 dark:text-indigo-400 rounded-2xl">
              <Layers size={24} strokeWidth={2.5} />
            </div>
            <h2 className="text-2xl font-black text-slate-900 dark:text-white">Existing Stock</h2>
          </div>
          <div className="relative max-w-xs w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              placeholder="Filter items..." 
              value={itemSearch}
              onChange={e => setItemSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-bold dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xl shadow-slate-200/20 dark:shadow-none">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800">
                <tr>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Product</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Category</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Last Buy</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Stock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredItems.map(i => {
                  // Use pre-calculated stock levels and last purchase prices
                  const stock = stockLevels[i.id] || 0;
                  const lastBuy = lastPrices[i.id] || 0;
                  const cat = categories.find(c => c.id === i.categoryId);
                  return (
                    <tr key={i.id} onClick={() => handleBarcodeChange(i.barcode)} className="hover:bg-blue-50/50 dark:hover:bg-blue-500/5 transition-colors cursor-pointer">
                      <td className="px-6 py-4">
                        <p className="text-sm font-black text-slate-800 dark:text-slate-200">{i.name}</p>
                        <p className="text-[10px] font-mono text-slate-400">{i.barcode}</p>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="text-[10px] font-black bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-2.5 py-1 rounded-lg uppercase">
                          {cat?.name || 'Uncategorized'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="text-sm font-bold text-slate-700 dark:text-slate-400">₹{lastBuy.toLocaleString()}</span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className={`text-sm font-black ${stock > i.minStockLevel ? 'text-green-600' : 'text-red-500'}`}>{stock}</span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            {filteredItems.length === 0 && (
              <div className="p-20 text-center text-slate-400">
                <p className="text-sm font-medium">No matches found.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Purchase;
