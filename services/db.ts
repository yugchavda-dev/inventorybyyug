
import { User, Item, Transaction, TransactionType, Category } from '../types';

/**
 * MONGODB ATLAS DATA API CONFIGURATION
 * 
 * Your Cluster: jayrajsinhinventorymana.6b1d47x.mongodb.net
 * Location: MongoDB Atlas -> [Your Project] -> Data API (Left Sidebar)
 */
const MONGODB_CONFIG = {
  // 1. Paste your App ID from the Data API URL (e.g., 'data-abcde')
  APP_ID: '',             
  
  // 2. Generate and paste an API Key from the "API Keys" tab in Data API
  API_KEY: '',            
  
  // 3. Usually 'us-east-1' or 'ap-south-1' (Check your Data API URL)
  REGION: 'us-east-1',    
  
  // 4. This matches your cluster name exactly
  DATA_SOURCE: 'jayrajsinhinventorymana', 
  
  DATABASE: 'ElectraStockDB',
  
  get IS_ENABLED() { return !!(this.APP_ID && this.API_KEY); }
};

const STORAGE_KEYS = {
  USERS: 'ims_users',
  ITEMS: 'ims_items',
  CATEGORIES: 'ims_categories',
  TRANSACTIONS: 'ims_transactions',
  SESSION: 'ims_session',
  THEME: 'ims_theme'
};

/**
 * Secure bridge to MongoDB Atlas
 */
async function mongoCall(action: string, collection: string, extraBody: any = {}) {
  if (!MONGODB_CONFIG.IS_ENABLED) return null;

  const url = `https://${MONGODB_CONFIG.REGION}.aws.data.mongodb-api.com/app/${MONGODB_CONFIG.APP_ID}/endpoint/data/v1/action/${action}`;
  
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': MONGODB_CONFIG.API_KEY,
      },
      body: JSON.stringify({
        collection,
        database: MONGODB_CONFIG.DATABASE,
        dataSource: MONGODB_CONFIG.DATA_SOURCE,
        ...extraBody
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error(`Atlas Error (${action}):`, errorData);
      return null;
    }
    return await response.json();
  } catch (error) {
    console.error("Critical: Database connection failed.", error);
    return null;
  }
}

export const DB = {
  isCloudMode: () => MONGODB_CONFIG.IS_ENABLED,

  // --- Theme ---
  getTheme: (): 'light' | 'dark' => (localStorage.getItem(STORAGE_KEYS.THEME) as any) || 'light',
  setTheme: (theme: 'light' | 'dark') => localStorage.setItem(STORAGE_KEYS.THEME, theme),

  // --- Auth ---
  getUsers: async (): Promise<User[]> => {
    if (MONGODB_CONFIG.IS_ENABLED) {
      const res = await mongoCall('find', 'users');
      if (res && res.documents) return res.documents;
    }
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || '[]');
  },
  saveUser: async (user: User): Promise<void> => {
    if (MONGODB_CONFIG.IS_ENABLED) {
      await mongoCall('insertOne', 'users', { document: user });
    }
    const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || '[]');
    users.push(user);
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
  },
  getCurrentUser: (): User | null => JSON.parse(localStorage.getItem(STORAGE_KEYS.SESSION) || 'null'),
  setSession: (user: User | null) => localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(user)),

  // --- Categories ---
  getCategories: async (userId: string): Promise<Category[]> => {
    if (MONGODB_CONFIG.IS_ENABLED) {
      const res = await mongoCall('find', 'categories', { filter: { userId } });
      if (res && res.documents) return res.documents;
    }
    const all: Category[] = JSON.parse(localStorage.getItem(STORAGE_KEYS.CATEGORIES) || '[]');
    return all.filter(c => c.userId === userId);
  },
  saveCategory: async (category: Category): Promise<void> => {
    if (MONGODB_CONFIG.IS_ENABLED) {
      await mongoCall('insertOne', 'categories', { document: category });
    }
    const all: Category[] = JSON.parse(localStorage.getItem(STORAGE_KEYS.CATEGORIES) || '[]');
    all.push(category);
    localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(all));
  },

  // --- Items ---
  getItems: async (userId: string): Promise<Item[]> => {
    if (MONGODB_CONFIG.IS_ENABLED) {
      const res = await mongoCall('find', 'items', { filter: { userId } });
      if (res && res.documents) return res.documents;
    }
    const items: Item[] = JSON.parse(localStorage.getItem(STORAGE_KEYS.ITEMS) || '[]');
    return items.filter(item => item.userId === userId);
  },
  saveItem: async (item: Item): Promise<void> => {
    if (MONGODB_CONFIG.IS_ENABLED) {
      await mongoCall('insertOne', 'items', { document: item });
    }
    const items: Item[] = JSON.parse(localStorage.getItem(STORAGE_KEYS.ITEMS) || '[]');
    items.push(item);
    localStorage.setItem(STORAGE_KEYS.ITEMS, JSON.stringify(items));
  },
  getItemByBarcode: async (userId: string, barcode: string): Promise<Item | undefined> => {
    if (MONGODB_CONFIG.IS_ENABLED) {
      const res = await mongoCall('findOne', 'items', { filter: { userId, barcode } });
      if (res && res.document) return res.document;
    }
    const items = await DB.getItems(userId);
    return items.find(i => i.barcode === barcode);
  },

  // --- Transactions ---
  getTransactions: async (userId: string): Promise<Transaction[]> => {
    if (MONGODB_CONFIG.IS_ENABLED) {
      const res = await mongoCall('find', 'transactions', { filter: { userId } });
      if (res && res.documents) return res.documents;
    }
    const all: Transaction[] = JSON.parse(localStorage.getItem(STORAGE_KEYS.TRANSACTIONS) || '[]');
    return all.filter(t => t.userId === userId);
  },
  saveTransaction: async (tx: Transaction): Promise<void> => {
    if (MONGODB_CONFIG.IS_ENABLED) {
      await mongoCall('insertOne', 'transactions', { document: tx });
    }
    const all: Transaction[] = JSON.parse(localStorage.getItem(STORAGE_KEYS.TRANSACTIONS) || '[]');
    all.push(tx);
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(all));
  },

  // --- Helpers ---
  getStockLevel: async (userId: string, itemId: string): Promise<number> => {
    const allTxs = await DB.getTransactions(userId);
    const txs = allTxs.filter(t => t.itemId === itemId);
    return txs.reduce((acc, t) => {
      return t.type === TransactionType.IN ? acc + t.quantity : acc - t.quantity;
    }, 0);
  },

  getLastPurchasePrice: async (userId: string, itemId: string): Promise<number> => {
    const allTxs = await DB.getTransactions(userId);
    const txs = allTxs
      .filter(t => t.itemId === itemId && t.type === TransactionType.IN)
      .sort((a, b) => b.timestamp - a.timestamp);
    return txs.length > 0 ? txs[0].unitPrice : 0;
  }
};
