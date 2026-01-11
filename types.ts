
export enum UserRole {
  OWNER = 'OWNER',
  STAFF = 'STAFF'
}

export enum TransactionType {
  IN = 'IN',
  OUT = 'OUT'
}

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  shopName: string;
  role: UserRole;
}

export interface Category {
  id: string;
  name: string;
  userId: string;
}

export interface Item {
  id: string;
  barcode: string;
  name: string;
  description: string;
  categoryId?: string;
  userId: string;
  minStockLevel: number;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  itemId: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  marginPercent?: number; 
  userId: string; 
  performedBy: string; 
  timestamp: number;
}

export interface DashboardStats {
  totalItems: number;
  totalStock: number;
  todayPurchase: number;
  todaySales: number;
  todayProfit: number;
  lowStockCount: number;
}
