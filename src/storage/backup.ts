import type {
  AppSettings,
  BackupPayload,
  CurrencyCode,
  Product,
  SimulationRecord,
} from '../types';

const VALID_CURRENCIES: CurrencyCode[] = ['AOA', 'USD', 'EUR', 'BRL', 'ZAR'];

function isFiniteNonNegative(val: unknown): val is number {
  return typeof val === 'number' && Number.isFinite(val) && val >= 0;
}

function isFiniteNumber(val: unknown): val is number {
  return typeof val === 'number' && Number.isFinite(val);
}

export interface BackupValidationResult {
  valid: boolean;
  error?: string;
  payload?: BackupPayload;
}

export function validateBackupPayload(raw: unknown): BackupValidationResult {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'O ficheiro não contém um objeto JSON válido.' };
  }

  const obj = raw as Record<string, unknown>;
  if (obj.app !== 'LUCRO CERTO') {
    return { valid: false, error: 'Este ficheiro não pertence ao LUCRO CERTO.' };
  }

  if (!Array.isArray(obj.products)) {
    return { valid: false, error: 'Lista de produtos em falta ou inválida no backup.' };
  }

  if (!Array.isArray(obj.simulations)) {
    return { valid: false, error: 'Lista de histórico em falta ou inválida no backup.' };
  }

  const validProducts: Product[] = [];
  for (const item of obj.products) {
    if (!item || typeof item !== 'object') {
      return { valid: false, error: 'Um dos produtos no backup está corrompido.' };
    }
    const p = item as Record<string, unknown>;
    if (
      typeof p.id !== 'string' ||
      !p.id.trim() ||
      typeof p.name !== 'string' ||
      !p.name.trim() ||
      !p.costs ||
      typeof p.costs !== 'object'
    ) {
      return { valid: false, error: 'Produto com campos obrigatórios inválidos no backup.' };
    }
    const c = p.costs as Record<string, unknown>;
    const commissions = c.commissions ?? 0;
    const otherVariable = c.otherVariable ?? 0;
    const fixedPerUnit = c.fixedPerUnit ?? 0;

    if (
      !isFiniteNonNegative(c.purchaseCost) ||
      !isFiniteNonNegative(c.transport) ||
      !isFiniteNonNegative(c.packaging) ||
      !isFiniteNonNegative(commissions) ||
      !isFiniteNonNegative(otherVariable) ||
      !isFiniteNonNegative(fixedPerUnit) ||
      !isFiniteNonNegative(p.totalCost) ||
      !isFiniteNonNegative(p.desiredMargin) ||
      p.desiredMargin >= 100 ||
      !isFiniteNonNegative(p.recommendedPrice)
    ) {
      return { valid: false, error: `Valores numéricos inválidos no produto "${String(p.name)}".` };
    }

    const customExpenses = Array.isArray(c.customExpenses)
      ? c.customExpenses
          .filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')
          .map((item, idx) => ({
            id: typeof item.id === 'string' && item.id.trim() ? item.id : `exp_${idx}`,
            name: typeof item.name === 'string' ? item.name.trim() : '',
            amount: isFiniteNonNegative(item.amount) ? item.amount : 0,
          }))
      : undefined;

    validProducts.push({
      id: p.id,
      name: p.name.trim(),
      category: typeof p.category === 'string' ? p.category.trim() : '',
      costs: {
        purchaseCost: c.purchaseCost,
        transport: c.transport,
        packaging: c.packaging,
        ...(customExpenses ? { customExpenses } : {}),
        ...(commissions > 0 ? { commissions } : {}),
        ...(otherVariable > 0 ? { otherVariable } : {}),
        ...(fixedPerUnit > 0 ? { fixedPerUnit } : {}),
      },
      totalCost: p.totalCost,
      desiredMargin: p.desiredMargin,
      recommendedPrice: p.recommendedPrice,
      createdAt: typeof p.createdAt === 'string' ? p.createdAt : new Date().toISOString(),
      updatedAt: typeof p.updatedAt === 'string' ? p.updatedAt : new Date().toISOString(),
    });
  }

  const validSimulations: SimulationRecord[] = [];
  for (const item of obj.simulations) {
    if (!item || typeof item !== 'object') {
      return { valid: false, error: 'Um dos registos de histórico no backup está corrompido.' };
    }
    const s = item as Record<string, unknown>;
    if (
      typeof s.id !== 'string' ||
      !s.id.trim() ||
      typeof s.productName !== 'string' ||
      !s.productName.trim() ||
      (s.type !== 'recommended' && s.type !== 'analyze' && s.type !== 'discount') ||
      !isFiniteNonNegative(s.totalCost) ||
      !isFiniteNonNegative(s.analyzedPrice) ||
      !isFiniteNonNegative(s.recommendedPrice) ||
      !isFiniteNumber(s.estimatedProfit) ||
      !isFiniteNumber(s.marginPercent) ||
      !isFiniteNumber(s.markupPercent)
    ) {
      return { valid: false, error: 'Registo de histórico inválido encontrado no backup.' };
    }

    const status =
      s.status === 'profit' || s.status === 'breakeven' || s.status === 'loss'
        ? s.status
        : s.estimatedProfit > 0.005
          ? 'profit'
          : s.estimatedProfit < -0.005
            ? 'loss'
            : 'breakeven';

    validSimulations.push({
      id: s.id,
      productId: typeof s.productId === 'string' ? s.productId : undefined,
      productName: s.productName.trim(),
      category: typeof s.category === 'string' ? s.category.trim() : '',
      type: s.type,
      totalCost: s.totalCost,
      analyzedPrice: s.analyzedPrice,
      recommendedPrice: s.recommendedPrice,
      estimatedProfit: s.estimatedProfit,
      marginPercent: s.marginPercent,
      markupPercent: s.markupPercent,
      discountApplied: isFiniteNonNegative(s.discountApplied) ? s.discountApplied : undefined,
      discountMode:
        s.discountMode === 'percent' || s.discountMode === 'amount' ? s.discountMode : undefined,
      originalPrice: isFiniteNonNegative(s.originalPrice) ? s.originalPrice : undefined,
      status,
      createdAt: typeof s.createdAt === 'string' ? s.createdAt : new Date().toISOString(),
    });
  }

  let settings: AppSettings = {
    id: 'preferences',
    currency: 'AOA',
    updatedAt: new Date().toISOString(),
  };

  if (obj.settings && typeof obj.settings === 'object') {
    const st = obj.settings as Record<string, unknown>;
    const currency = VALID_CURRENCIES.includes(st.currency as CurrencyCode)
      ? (st.currency as CurrencyCode)
      : 'AOA';
    settings = {
      id: 'preferences',
      currency,
      updatedAt: typeof st.updatedAt === 'string' ? st.updatedAt : new Date().toISOString(),
    };
  }

  return {
    valid: true,
    payload: {
      app: 'LUCRO CERTO',
      version: typeof obj.version === 'string' ? obj.version : '1.0.0',
      exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
      settings,
      products: validProducts,
      simulations: validSimulations,
    },
  };
}

export function mergeBackupData(
  existing: { products: Product[]; simulations: SimulationRecord[] },
  incoming: BackupPayload
): { products: Product[]; simulations: SimulationRecord[] } {
  const productMap = new Map<string, Product>();
  for (const p of existing.products) {
    productMap.set(p.id, p);
  }
  for (const p of incoming.products) {
    const prev = productMap.get(p.id);
    if (!prev || new Date(p.updatedAt).getTime() >= new Date(prev.updatedAt).getTime()) {
      productMap.set(p.id, p);
    }
  }

  const simMap = new Map<string, SimulationRecord>();
  for (const s of existing.simulations) {
    simMap.set(s.id, s);
  }
  for (const s of incoming.simulations) {
    if (!simMap.has(s.id)) {
      simMap.set(s.id, s);
    }
  }

  return {
    products: Array.from(productMap.values()).sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    ),
    simulations: Array.from(simMap.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    ),
  };
}
