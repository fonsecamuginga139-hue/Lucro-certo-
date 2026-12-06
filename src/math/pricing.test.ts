import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateTotalCost,
  calculateRecommendedPrice,
  analyzeExistingPrice,
  calculateDiscount,
  validateCosts,
  parseMonetaryInput,
  formatCurrency,
} from './pricing';

test('mandatory Angola merchant pricing example matches exact expected values', () => {
  const costs = {
    purchaseCost: 6000,
    transport: 500,
    packaging: 300,
    commissions: 0,
    otherVariable: 200,
    fixedPerUnit: 0,
  };
  const costValidation = validateCosts(costs);
  assert.equal(costValidation.valid, true);

  const totalCost = calculateTotalCost(costs);
  assert.equal(totalCost, 7000);

  const result = calculateRecommendedPrice(totalCost, 30);
  assert.equal(result.valid, true);
  assert.equal(result.totalCost, 7000);
  assert.equal(result.recommendedPrice, 10000);
  assert.equal(result.estimatedProfit, 3000);
  assert.equal(result.marginPercent, 30);
  assert.equal(result.markupPercent, 42.86);
  assert.equal(result.status, 'profit');
});

test('analyzeExistingPrice detects profit, breakeven, and loss accurately', () => {
  const profitCase = analyzeExistingPrice(7000, 8500);
  assert.equal(profitCase.valid, true);
  assert.equal(profitCase.estimatedProfit, 1500);
  assert.equal(profitCase.marginPercent, 17.65);
  assert.equal(profitCase.markupPercent, 21.43);
  assert.equal(profitCase.status, 'profit');

  const breakevenCase = analyzeExistingPrice(7000, 7000);
  assert.equal(breakevenCase.valid, true);
  assert.equal(breakevenCase.estimatedProfit, 0);
  assert.equal(breakevenCase.marginPercent, 0);
  assert.equal(breakevenCase.markupPercent, 0);
  assert.equal(breakevenCase.status, 'breakeven');

  const lossCase = analyzeExistingPrice(7000, 6200);
  assert.equal(lossCase.valid, true);
  assert.equal(lossCase.estimatedProfit, -800);
  assert.equal(lossCase.status, 'loss');
});

test('validation prevents negative costs, >=100% margin, zero selling price, and NaN/Infinity', () => {
  const negCost = validateCosts({
    purchaseCost: -100,
    transport: 0,
    packaging: 0,
    commissions: 0,
    otherVariable: 0,
    fixedPerUnit: 0,
  });
  assert.equal(negCost.valid, false);

  const margin100 = calculateRecommendedPrice(5000, 100);
  assert.equal(margin100.valid, false);

  const marginOver = calculateRecommendedPrice(5000, 120);
  assert.equal(marginOver.valid, false);

  const zeroSell = analyzeExistingPrice(5000, 0);
  assert.equal(zeroSell.valid, false);

  const zeroCostMarkup = analyzeExistingPrice(0, 1000);
  assert.equal(zeroCostMarkup.valid, true);
  assert.equal(zeroCostMarkup.markupPercent, 0);
  assert.equal(Number.isFinite(zeroCostMarkup.markupPercent), true);
});

test('calculateDiscount handles percentage and fixed Kz discounts and flags loss below cost', () => {
  const green = calculateDiscount({
    originalPrice: 10000,
    totalCost: 7000,
    discountMode: 'percent',
    discountValue: 20,
  });
  assert.equal(green.valid, true);
  assert.equal(green.newPrice, 8000);
  assert.equal(green.discountAmount, 2000);
  assert.equal(green.profitAfterDiscount, 1000);
  assert.equal(green.marginAfterDiscount, 12.5);
  assert.equal(green.status, 'profit');

  const breakeven = calculateDiscount({
    originalPrice: 10000,
    totalCost: 7000,
    discountMode: 'percent',
    discountValue: 30,
  });
  assert.equal(breakeven.valid, true);
  assert.equal(breakeven.newPrice, 7000);
  assert.equal(breakeven.profitAfterDiscount, 0);
  assert.equal(breakeven.status, 'breakeven');

  const red = calculateDiscount({
    originalPrice: 10000,
    totalCost: 7000,
    discountMode: 'amount',
    discountValue: 4000,
  });
  assert.equal(red.valid, true);
  assert.equal(red.newPrice, 6000);
  assert.equal(red.discountPercent, 40);
  assert.equal(red.profitAfterDiscount, -1000);
  assert.equal(red.belowCostDifference, 1000);
  assert.equal(red.status, 'loss');
});

test('parseMonetaryInput and formatCurrency handle high values and Portuguese formatting', () => {
  assert.equal(parseMonetaryInput('6000'), 6000);
  assert.equal(parseMonetaryInput('6.000,50'), 6000.5);
  assert.equal(parseMonetaryInput('1500000'), 1500000);
  assert.equal(parseMonetaryInput(''), 0);
  assert.ok(formatCurrency(10000, 'AOA').includes('Kz'));
  assert.ok(formatCurrency(10000, 'USD').startsWith('$'));
});

test('customExpenses are summed into totalCost and validated against negatives', () => {
  const validCosts = {
    purchaseCost: 6000,
    transport: 500,
    packaging: 300,
    customExpenses: [
      { id: 'e1', name: 'Comissão', amount: 150 },
      { id: 'e2', name: 'Saco', amount: 50 },
    ],
  };
  assert.equal(validateCosts(validCosts).valid, true);
  assert.equal(calculateTotalCost(validCosts), 7000);

  const negExpense = {
    purchaseCost: 6000,
    transport: 0,
    packaging: 0,
    customExpenses: [{ id: 'e1', name: 'Taxa', amount: -20 }],
  };
  assert.equal(validateCosts(negExpense).valid, false);
});
