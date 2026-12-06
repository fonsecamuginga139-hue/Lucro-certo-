import type { CurrencyCode, ProductCosts, ProfitabilityStatus } from '../types';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  label: string;
  locale: string;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  AOA: { code: 'AOA', symbol: 'Kz', label: 'Kwanza Angolano (Kz)', locale: 'pt-AO' },
  USD: { code: 'USD', symbol: '$', label: 'Dólar Americano ($)', locale: 'en-US' },
  EUR: { code: 'EUR', symbol: '€', label: 'Euro (€)', locale: 'pt-PT' },
  BRL: { code: 'BRL', symbol: 'R$', label: 'Real Brasileiro (R$)', locale: 'pt-BR' },
  ZAR: { code: 'ZAR', symbol: 'R', label: 'Rand Sul-Africano (R)', locale: 'en-ZA' },
};

export interface PricingCalculationResult {
  valid: boolean;
  error?: string;
  totalCost: number;
  recommendedPrice: number;
  sellingPrice: number;
  estimatedProfit: number;
  marginPercent: number;
  markupPercent: number;
  status: ProfitabilityStatus;
}

export interface DiscountCalculationResult {
  valid: boolean;
  error?: string;
  originalPrice: number;
  discountAmount: number;
  discountPercent: number;
  newPrice: number;
  totalCost: number;
  profitAfterDiscount: number;
  marginAfterDiscount: number;
  markupAfterDiscount: number;
  status: ProfitabilityStatus;
  belowCostDifference: number;
}

export function roundCurrency(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const rounded = Math.round((value + Number.EPSILON) * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function roundPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const rounded = Math.round((value + Number.EPSILON) * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function getProfitabilityStatus(profit: number): ProfitabilityStatus {
  const cleanProfit = roundCurrency(profit);
  if (cleanProfit > 0.005) return 'profit';
  if (cleanProfit < -0.005) return 'loss';
  return 'breakeven';
}

export function parseMonetaryInput(raw: string): number {
  const trimmed = raw.trim();
  if (!trimmed) return 0;

  // Strip spaces and currency tokens
  let cleaned = trimmed.replace(/\s+/g, '').replace(/[a-zA-Z€$]/g, '');

  // Handle localized separators cleanly:
  // If both '.' and ',' exist, determine which is decimal separator by last index
  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');
  if (lastComma !== -1 && lastDot !== -1) {
    if (lastComma > lastDot) {
      cleaned = cleaned.replace(/\./g, '').replace(',', '.');
    } else {
      cleaned = cleaned.replace(/,/g, '');
    }
  } else if (lastComma !== -1) {
    // Only comma: if 3 digits after comma and multiple commas, or comma looks like thousands?
    // In PT/AO, comma is decimal separator (e.g. 42,86 or 1500,50)
    const parts = cleaned.split(',');
    if (parts.length > 2) {
      cleaned = cleaned.replace(/,/g, '');
    } else {
      cleaned = cleaned.replace(',', '.');
    }
  } else if (lastDot !== -1) {
    const parts = cleaned.split('.');
    if (parts.length > 2) {
      cleaned = cleaned.replace(/\./g, '');
    }
  }

  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

export function validateCosts(costs: ProductCosts): { valid: boolean; error?: string } {
  const fields: Array<[keyof Omit<ProductCosts, 'customExpenses'>, string]> = [
    ['purchaseCost', 'Custo do produto ou produção'],
    ['transport', 'Transporte'],
    ['packaging', 'Embalagem'],
    ['commissions', 'Comissões'],
    ['otherVariable', 'Outras despesas variáveis'],
    ['fixedPerUnit', 'Despesas fixas por unidade'],
  ];

  for (const [key, label] of fields) {
    const val = costs[key] ?? 0;
    if (!Number.isFinite(val)) {
      return { valid: false, error: `${label} contém um valor inválido.` };
    }
    if (val < 0) {
      return { valid: false, error: `${label} não pode ser negativo.` };
    }
  }

  if (Array.isArray(costs.customExpenses)) {
    for (const exp of costs.customExpenses) {
      if (!Number.isFinite(exp.amount)) {
        return {
          valid: false,
          error: `A despesa "${exp.name || 'extra'}" contém um valor inválido.`,
        };
      }
      if (exp.amount < 0) {
        return {
          valid: false,
          error: `A despesa "${exp.name || 'extra'}" não pode ser negativa.`,
        };
      }
    }
  }

  return { valid: true };
}

export function calculateTotalCost(costs: ProductCosts): number {
  const customSum = Array.isArray(costs.customExpenses)
    ? costs.customExpenses.reduce(
        (acc, item) => acc + (Number.isFinite(item.amount) ? item.amount : 0),
        0
      )
    : 0;

  const sum =
    (Number.isFinite(costs.purchaseCost) ? costs.purchaseCost : 0) +
    (Number.isFinite(costs.transport) ? costs.transport : 0) +
    (Number.isFinite(costs.packaging) ? costs.packaging : 0) +
    (Number.isFinite(costs.commissions) ? (costs.commissions ?? 0) : 0) +
    (Number.isFinite(costs.otherVariable) ? (costs.otherVariable ?? 0) : 0) +
    (Number.isFinite(costs.fixedPerUnit) ? (costs.fixedPerUnit ?? 0) : 0) +
    customSum;

  return roundCurrency(Math.max(0, sum));
}

export function calculateRecommendedPrice(
  totalCost: number,
  marginPercent: number
): PricingCalculationResult {
  if (!Number.isFinite(totalCost) || totalCost < 0) {
    return {
      valid: false,
      error: 'O custo total deve ser um número igual ou superior a zero.',
      totalCost: 0,
      recommendedPrice: 0,
      sellingPrice: 0,
      estimatedProfit: 0,
      marginPercent: 0,
      markupPercent: 0,
      status: 'breakeven',
    };
  }

  if (!Number.isFinite(marginPercent) || marginPercent < 0 || marginPercent >= 100) {
    return {
      valid: false,
      error: 'A margem desejada deve estar entre 0% e menos de 100%.',
      totalCost: roundCurrency(totalCost),
      recommendedPrice: 0,
      sellingPrice: 0,
      estimatedProfit: 0,
      marginPercent: 0,
      markupPercent: 0,
      status: 'breakeven',
    };
  }

  const cleanCost = roundCurrency(totalCost);
  const divisor = 1 - marginPercent / 100;
  if (divisor <= 0) {
    return {
      valid: false,
      error: 'A margem não pode ser igual ou superior a 100%.',
      totalCost: cleanCost,
      recommendedPrice: 0,
      sellingPrice: 0,
      estimatedProfit: 0,
      marginPercent: 0,
      markupPercent: 0,
      status: 'breakeven',
    };
  }

  const recommendedPrice = roundCurrency(cleanCost / divisor);
  const estimatedProfit = roundCurrency(recommendedPrice - cleanCost);
  const actualMargin =
    recommendedPrice > 0 ? roundPercent(((recommendedPrice - cleanCost) / recommendedPrice) * 100) : 0;
  const markupPercent =
    cleanCost > 0 ? roundPercent(((recommendedPrice - cleanCost) / cleanCost) * 100) : 0;

  return {
    valid: true,
    totalCost: cleanCost,
    recommendedPrice,
    sellingPrice: recommendedPrice,
    estimatedProfit,
    marginPercent: actualMargin,
    markupPercent,
    status: getProfitabilityStatus(estimatedProfit),
  };
}

export function analyzeExistingPrice(
  totalCost: number,
  sellingPrice: number
): PricingCalculationResult {
  if (!Number.isFinite(totalCost) || totalCost < 0) {
    return {
      valid: false,
      error: 'O custo total deve ser igual ou superior a zero.',
      totalCost: 0,
      recommendedPrice: 0,
      sellingPrice: 0,
      estimatedProfit: 0,
      marginPercent: 0,
      markupPercent: 0,
      status: 'breakeven',
    };
  }

  if (!Number.isFinite(sellingPrice) || sellingPrice <= 0) {
    return {
      valid: false,
      error: 'O preço de venda deve ser superior a zero.',
      totalCost: roundCurrency(totalCost),
      recommendedPrice: roundCurrency(totalCost),
      sellingPrice: 0,
      estimatedProfit: 0,
      marginPercent: 0,
      markupPercent: 0,
      status: 'breakeven',
    };
  }

  const cleanCost = roundCurrency(totalCost);
  const cleanPrice = roundCurrency(sellingPrice);
  const estimatedProfit = roundCurrency(cleanPrice - cleanCost);
  const marginPercent = roundPercent(((cleanPrice - cleanCost) / cleanPrice) * 100);
  const markupPercent = cleanCost > 0 ? roundPercent(((cleanPrice - cleanCost) / cleanCost) * 100) : 0;

  return {
    valid: true,
    totalCost: cleanCost,
    recommendedPrice: cleanPrice,
    sellingPrice: cleanPrice,
    estimatedProfit,
    marginPercent,
    markupPercent,
    status: getProfitabilityStatus(estimatedProfit),
  };
}

export function calculateDiscount(params: {
  originalPrice: number;
  totalCost: number;
  discountMode: 'percent' | 'amount';
  discountValue: number;
}): DiscountCalculationResult {
  const { originalPrice, totalCost, discountMode, discountValue } = params;

  if (!Number.isFinite(originalPrice) || originalPrice <= 0) {
    return {
      valid: false,
      error: 'O preço original deve ser superior a zero.',
      originalPrice: 0,
      discountAmount: 0,
      discountPercent: 0,
      newPrice: 0,
      totalCost: roundCurrency(Math.max(0, totalCost || 0)),
      profitAfterDiscount: 0,
      marginAfterDiscount: 0,
      markupAfterDiscount: 0,
      status: 'breakeven',
      belowCostDifference: 0,
    };
  }

  if (!Number.isFinite(totalCost) || totalCost < 0) {
    return {
      valid: false,
      error: 'O custo total não pode ser negativo.',
      originalPrice: roundCurrency(originalPrice),
      discountAmount: 0,
      discountPercent: 0,
      newPrice: roundCurrency(originalPrice),
      totalCost: 0,
      profitAfterDiscount: 0,
      marginAfterDiscount: 0,
      markupAfterDiscount: 0,
      status: 'breakeven',
      belowCostDifference: 0,
    };
  }

  if (!Number.isFinite(discountValue) || discountValue < 0) {
    return {
      valid: false,
      error: 'O desconto não pode ser negativo.',
      originalPrice: roundCurrency(originalPrice),
      discountAmount: 0,
      discountPercent: 0,
      newPrice: roundCurrency(originalPrice),
      totalCost: roundCurrency(totalCost),
      profitAfterDiscount: 0,
      marginAfterDiscount: 0,
      markupAfterDiscount: 0,
      status: 'breakeven',
      belowCostDifference: 0,
    };
  }

  const cleanOriginal = roundCurrency(originalPrice);
  const cleanCost = roundCurrency(totalCost);

  let newPrice = 0;
  let discountAmount = 0;
  let discountPercent = 0;

  if (discountMode === 'percent') {
    if (discountValue > 100) {
      return {
        valid: false,
        error: 'O desconto percentual não pode ultrapassar 100%.',
        originalPrice: cleanOriginal,
        discountAmount: 0,
        discountPercent: 0,
        newPrice: 0,
        totalCost: cleanCost,
        profitAfterDiscount: 0,
        marginAfterDiscount: 0,
        markupAfterDiscount: 0,
        status: 'loss',
        belowCostDifference: cleanCost,
      };
    }
    discountPercent = roundPercent(discountValue);
    newPrice = roundCurrency(cleanOriginal * (1 - discountValue / 100));
    discountAmount = roundCurrency(cleanOriginal - newPrice);
  } else {
    if (discountValue > cleanOriginal) {
      return {
        valid: false,
        error: 'O desconto não pode ser superior ao preço original.',
        originalPrice: cleanOriginal,
        discountAmount: 0,
        discountPercent: 0,
        newPrice: 0,
        totalCost: cleanCost,
        profitAfterDiscount: 0,
        marginAfterDiscount: 0,
        markupAfterDiscount: 0,
        status: 'loss',
        belowCostDifference: cleanCost,
      };
    }
    discountAmount = roundCurrency(discountValue);
    newPrice = roundCurrency(cleanOriginal - discountAmount);
    discountPercent = roundPercent((discountAmount / cleanOriginal) * 100);
  }

  const profitAfterDiscount = roundCurrency(newPrice - cleanCost);
  const marginAfterDiscount =
    newPrice > 0 ? roundPercent(((newPrice - cleanCost) / newPrice) * 100) : cleanCost > 0 ? -100 : 0;
  const markupAfterDiscount =
    cleanCost > 0 ? roundPercent(((newPrice - cleanCost) / cleanCost) * 100) : 0;
  const status = getProfitabilityStatus(profitAfterDiscount);
  const belowCostDifference = profitAfterDiscount < 0 ? roundCurrency(Math.abs(profitAfterDiscount)) : 0;

  return {
    valid: true,
    originalPrice: cleanOriginal,
    discountAmount,
    discountPercent,
    newPrice,
    totalCost: cleanCost,
    profitAfterDiscount,
    marginAfterDiscount,
    markupAfterDiscount,
    status,
    belowCostDifference,
  };
}

export function formatCurrency(value: number, currency: CurrencyCode = 'AOA'): string {
  const safeVal = Number.isFinite(value) ? roundCurrency(value) : 0;
  const config = CURRENCIES[currency] || CURRENCIES.AOA;

  const hasDecimals = Math.abs(safeVal % 1) > 0.001;
  const formattedNumber = new Intl.NumberFormat('pt-PT', {
    useGrouping: 'always',
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(Math.abs(safeVal));

  const sign = safeVal < 0 ? '-' : '';
  if (currency === 'AOA') {
    return `${sign}${formattedNumber} Kz`;
  }
  if (currency === 'USD') {
    return `${sign}$${formattedNumber}`;
  }
  if (currency === 'EUR') {
    return `${sign}${formattedNumber} €`;
  }
  return `${sign}${config.symbol} ${formattedNumber}`;
}

export function formatPercent(value: number): string {
  const safeVal = Number.isFinite(value) ? roundPercent(value) : 0;
  return `${new Intl.NumberFormat('pt-PT', {
    minimumFractionDigits: Math.abs(safeVal % 1) > 0.001 ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(safeVal)}%`;
}
