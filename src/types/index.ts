export type TabId = 'home' | 'calculate' | 'products' | 'history' | 'settings';

export type CalculationMode = 'recommended' | 'analyze';

export type CurrencyCode = 'AOA' | 'USD' | 'EUR' | 'BRL' | 'ZAR';

export type ProfitabilityStatus = 'profit' | 'breakeven' | 'loss';

export interface CustomExpense {
  id: string;
  name: string;
  amount: number;
}

export interface ProductCosts {
  purchaseCost: number;
  transport: number;
  packaging: number;
  customExpenses?: CustomExpense[];
  // Optional legacy fields kept for backward compatibility with older saved records
  commissions?: number;
  otherVariable?: number;
  fixedPerUnit?: number;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  costs: ProductCosts;
  totalCost: number;
  desiredMargin: number;
  recommendedPrice: number;
  createdAt: string;
  updatedAt: string;
}

export type SimulationType = 'recommended' | 'analyze' | 'discount';

export interface SimulationRecord {
  id: string;
  productId?: string;
  productName: string;
  category: string;
  type: SimulationType;
  totalCost: number;
  analyzedPrice: number;
  recommendedPrice: number;
  estimatedProfit: number;
  marginPercent: number;
  markupPercent: number;
  discountApplied?: number;
  discountMode?: 'percent' | 'amount';
  originalPrice?: number;
  status: ProfitabilityStatus;
  createdAt: string;
}

export interface AppSettings {
  id: 'preferences';
  currency: CurrencyCode;
  updatedAt: string;
}

export interface BackupPayload {
  app: 'LUCRO CERTO';
  version: string;
  exportedAt: string;
  settings: AppSettings;
  products: Product[];
  simulations: SimulationRecord[];
}
