import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeBackupData, validateBackupPayload } from './backup';
import type { BackupPayload, Product, SimulationRecord } from '../types';

const sampleProduct: Product = {
  id: 'prod_1',
  name: 'Perfume Árabe 100ml',
  category: 'Perfumes',
  costs: {
    purchaseCost: 6000,
    transport: 500,
    packaging: 300,
    commissions: 0,
    otherVariable: 200,
    fixedPerUnit: 0,
  },
  totalCost: 7000,
  desiredMargin: 30,
  recommendedPrice: 10000,
  createdAt: '2026-11-28T10:00:00.000Z',
  updatedAt: '2026-11-28T10:00:00.000Z',
};

const sampleSim: SimulationRecord = {
  id: 'sim_1',
  productId: 'prod_1',
  productName: 'Perfume Árabe 100ml',
  category: 'Perfumes',
  type: 'recommended',
  totalCost: 7000,
  analyzedPrice: 10000,
  recommendedPrice: 10000,
  estimatedProfit: 3000,
  marginPercent: 30,
  markupPercent: 42.86,
  status: 'profit',
  createdAt: '2026-11-28T10:00:00.000Z',
};

test('validateBackupPayload accepts valid LUCRO CERTO backups and rejects malformed ones', () => {
  const validPayload: BackupPayload = {
    app: 'LUCRO CERTO',
    version: '1.0.0',
    exportedAt: '2026-11-28T10:00:00.000Z',
    settings: { id: 'preferences', currency: 'AOA', updatedAt: '2026-11-28T10:00:00.000Z' },
    products: [sampleProduct],
    simulations: [sampleSim],
  };

  const ok = validateBackupPayload(validPayload);
  assert.equal(ok.valid, true);
  assert.equal(ok.payload?.products.length, 1);

  const wrongApp = validateBackupPayload({ ...validPayload, app: 'OUTRO' });
  assert.equal(wrongApp.valid, false);

  const negativeCost = validateBackupPayload({
    ...validPayload,
    products: [
      {
        ...sampleProduct,
        costs: { ...sampleProduct.costs, purchaseCost: -50 },
      },
    ],
  });
  assert.equal(negativeCost.valid, false);
});

test('mergeBackupData preserves existing products and simulations without silent deletion', () => {
  const existingProduct: Product = {
    ...sampleProduct,
    id: 'prod_existing',
    name: 'Camisola Algodão',
  };
  const incomingPayload: BackupPayload = {
    app: 'LUCRO CERTO',
    version: '1.0.0',
    exportedAt: '2026-11-28T10:00:00.000Z',
    settings: { id: 'preferences', currency: 'AOA', updatedAt: '2026-11-28T10:00:00.000Z' },
    products: [sampleProduct],
    simulations: [sampleSim],
  };

  const merged = mergeBackupData(
    { products: [existingProduct], simulations: [] },
    incomingPayload
  );

  assert.equal(merged.products.length, 2);
  assert.equal(merged.simulations.length, 1);
});
