import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, MinusCircle, RotateCcw, Save } from 'lucide-react';
import { generateId } from '../../lib/utils';
import {
  CURRENCIES,
  calculateDiscount,
  formatCurrency,
  formatPercent,
  parseMonetaryInput,
} from '../../math/pricing';
import type { CurrencyCode, Product, SimulationRecord } from '../../types';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { SegmentedTabs } from '../ui/tabs';

export interface DiscountPrefill {
  productId?: string;
  productName?: string;
  originalPrice: number;
  totalCost: number;
}

interface DiscountSimulatorProps {
  currency: CurrencyCode;
  products: Product[];
  prefill?: DiscountPrefill | null;
  onSaveSimulation: (sim: SimulationRecord) => Promise<void>;
  onFeedback: (type: 'success' | 'error', text: string) => void;
}

export function DiscountSimulator({
  currency,
  products,
  prefill,
  onSaveSimulation,
  onFeedback,
}: DiscountSimulatorProps) {
  const [selectedProductId, setSelectedProductId] = useState<string>('manual');
  const [customName, setCustomName] = useState<string>('');
  const [originalPriceInput, setOriginalPriceInput] = useState<string>('10000');
  const [totalCostInput, setTotalCostInput] = useState<string>('7000');
  const [discountMode, setDiscountMode] = useState<'percent' | 'amount'>('percent');
  const [discountInput, setDiscountInput] = useState<string>('15');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!prefill) return;
    setSelectedProductId(prefill.productId ?? 'manual');
    setCustomName(prefill.productName ?? '');
    setOriginalPriceInput(String(prefill.originalPrice));
    setTotalCostInput(String(prefill.totalCost));
    setDiscountMode('percent');
    setDiscountInput('10');
  }, [prefill]);

  const handleSelectProduct = (productId: string) => {
    setSelectedProductId(productId);
    if (productId === 'manual') return;
    const found = products.find((p) => p.id === productId);
    if (found) {
      setCustomName(found.name);
      setOriginalPriceInput(String(found.recommendedPrice));
      setTotalCostInput(String(found.totalCost));
    }
  };

  const originalPrice = parseMonetaryInput(originalPriceInput);
  const totalCost = parseMonetaryInput(totalCostInput);
  const discountValue = parseMonetaryInput(discountInput);

  const result = useMemo(
    () =>
      calculateDiscount({
        originalPrice,
        totalCost,
        discountMode,
        discountValue,
      }),
    [originalPrice, totalCost, discountMode, discountValue]
  );

  const currencySymbol = CURRENCIES[currency]?.symbol ?? 'Kz';

  const handleReset = () => {
    setSelectedProductId('manual');
    setCustomName('');
    setOriginalPriceInput('');
    setTotalCostInput('');
    setDiscountInput('0');
  };

  const handleSave = async () => {
    if (!result.valid) {
      onFeedback('error', result.error ?? 'Corrige os valores antes de guardar.');
      return;
    }
    const selectedProduct = products.find((p) => p.id === selectedProductId);
    const labelName =
      selectedProduct?.name ?? (customName.trim() || 'Simulação de desconto');

    try {
      setIsSaving(true);
      await onSaveSimulation({
        id: generateId('sim'),
        productId: selectedProduct?.id,
        productName: labelName,
        category: selectedProduct?.category ?? '',
        type: 'discount',
        totalCost: result.totalCost,
        analyzedPrice: result.newPrice,
        recommendedPrice: result.originalPrice,
        estimatedProfit: result.profitAfterDiscount,
        marginPercent: result.marginAfterDiscount,
        markupPercent: result.markupAfterDiscount,
        discountApplied: discountMode === 'percent' ? result.discountPercent : result.discountAmount,
        discountMode,
        originalPrice: result.originalPrice,
        status: result.status,
        createdAt: new Date().toISOString(),
      });
      onFeedback('success', 'Simulação de desconto guardada no histórico.');
    } catch {
      onFeedback('error', 'Não foi possível guardar a simulação.');
    } finally {
      setIsSaving(false);
    }
  };

  const statusConfig = {
    profit: {
      label: 'Venda com lucro positivo',
      color: 'text-[#45D99D]',
      bg: 'bg-[#45D99D]/10 border-[#45D99D]/30',
      Icon: CheckCircle2,
    },
    breakeven: {
      label: 'Venda no ponto de equilíbrio',
      color: 'text-[#F1F5F2]',
      bg: 'bg-[#121A17] border-[#26332D]',
      Icon: MinusCircle,
    },
    loss: {
      label: 'Venda com prejuízo',
      color: 'text-[#F06D70]',
      bg: 'bg-[#F06D70]/10 border-[#F06D70]/40',
      Icon: AlertTriangle,
    },
  }[result.status];

  const StatusIcon = statusConfig.Icon;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Form */}
      <div className="lg:col-span-7 space-y-5">
        <Card>
          <CardHeader>
            <CardTitle>Dados para simulação de desconto</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="discount-product-select">Selecionar produto guardado</Label>
              <select
                id="discount-product-select"
                value={selectedProductId}
                onChange={(e) => handleSelectProduct(e.target.value)}
                className="flex min-h-[46px] w-full rounded-xl border border-[#26332D] bg-[#121A17] px-3.5 py-2.5 text-base text-[#F1F5F2] focus-visible:outline-none focus-visible:border-[#28C98A] focus-visible:ring-2 focus-visible:ring-[#28C98A]/30"
              >
                <option value="manual">Introduzir valores manualmente</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({formatCurrency(p.recommendedPrice, currency)})
                  </option>
                ))}
              </select>
            </div>

            {selectedProductId === 'manual' && (
              <div className="space-y-1.5">
                <Label htmlFor="discount-custom-name">Nome da simulação (opcional)</Label>
                <Input
                  id="discount-custom-name"
                  placeholder="Ex: Promoção fim de semana"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="discount-original-price">
                  Preço original ({currencySymbol})
                </Label>
                <Input
                  id="discount-original-price"
                  inputMode="decimal"
                  placeholder="0"
                  value={originalPriceInput}
                  onChange={(e) => setOriginalPriceInput(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="discount-total-cost">
                  Custo total unitário ({currencySymbol})
                </Label>
                <Input
                  id="discount-total-cost"
                  inputMode="decimal"
                  placeholder="0"
                  value={totalCostInput}
                  onChange={(e) => setTotalCostInput(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-[#26332D]">
              <Label>Tipo de desconto</Label>
              <SegmentedTabs
                value={discountMode}
                onChange={(mode) => {
                  setDiscountMode(mode);
                  setDiscountInput('0');
                }}
                options={[
                  { value: 'percent', label: 'Desconto (%)' },
                  { value: 'amount', label: `Desconto (${currencySymbol})` },
                ]}
              />

              <div className="space-y-1.5">
                <Label htmlFor="discount-value">
                  {discountMode === 'percent'
                    ? 'Percentagem de desconto (%)'
                    : `Valor do desconto (${currencySymbol})`}
                </Label>
                <Input
                  id="discount-value"
                  inputMode="decimal"
                  placeholder="0"
                  value={discountInput}
                  onChange={(e) => setDiscountInput(e.target.value)}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Right Result Panel */}
      <div className="lg:col-span-5 lg:sticky lg:top-6 space-y-4">
        <Card className="bg-[#121A17]">
          <CardHeader className="pb-4">
            <CardTitle>Impacto do desconto</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {!result.valid ? (
              <div className="rounded-xl bg-[#F06D70]/10 border border-[#F06D70]/40 p-4 text-sm text-[#F06D70]">
                {result.error}
              </div>
            ) : (
              <>
                <div
                  className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-3 text-sm font-medium ${statusConfig.bg} ${statusConfig.color}`}
                >
                  <StatusIcon className="h-5 w-5 shrink-0" />
                  <span>{statusConfig.label}</span>
                </div>

                {result.status === 'loss' && (
                  <div
                    role="alert"
                    className="rounded-xl bg-[#F06D70]/15 border border-[#F06D70]/50 p-3.5 text-sm text-[#F1F5F2] space-y-1"
                  >
                    <p className="font-semibold text-[#F06D70]">
                      Alerta: preço abaixo do custo
                    </p>
                    <p className="text-xs text-[#F1F5F2]/90 leading-relaxed">
                      Com este desconto, o preço final fica{' '}
                      <strong className="tabular-nums">
                        {formatCurrency(result.belowCostDifference, currency)}
                      </strong>{' '}
                      abaixo do custo total unitário. Vais perder dinheiro em cada unidade vendida.
                    </p>
                  </div>
                )}

                <div className="rounded-xl bg-[#18221E] border border-[#26332D] p-4">
                  <span className="text-xs text-[#8D9A92]">Novo preço com desconto</span>
                  <p className="mt-1 text-3xl font-bold text-[#F1F5F2] tabular-nums">
                    {formatCurrency(result.newPrice, currency)}
                  </p>
                  <p className="mt-1 text-xs text-[#8D9A92] tabular-nums">
                    Desconto de {formatCurrency(result.discountAmount, currency)} (
                    {formatPercent(result.discountPercent)})
                  </p>
                </div>

                <dl className="grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl bg-[#18221E] border border-[#26332D] p-3">
                    <dt className="text-xs text-[#8D9A92]">Preço original</dt>
                    <dd className="mt-1 font-semibold text-[#F1F5F2] tabular-nums">
                      {formatCurrency(result.originalPrice, currency)}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-[#18221E] border border-[#26332D] p-3">
                    <dt className="text-xs text-[#8D9A92]">Valor descontado</dt>
                    <dd className="mt-1 font-semibold text-[#F1F5F2] tabular-nums">
                      -{formatCurrency(result.discountAmount, currency)}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-[#18221E] border border-[#26332D] p-3">
                    <dt className="text-xs text-[#8D9A92]">Custo total</dt>
                    <dd className="mt-1 font-semibold text-[#F1F5F2] tabular-nums">
                      {formatCurrency(result.totalCost, currency)}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-[#18221E] border border-[#26332D] p-3">
                    <dt className="text-xs text-[#8D9A92]">Lucro após desconto</dt>
                    <dd
                      className={`mt-1 font-semibold tabular-nums ${
                        result.status === 'profit'
                          ? 'text-[#45D99D]'
                          : result.status === 'loss'
                            ? 'text-[#F06D70]'
                            : 'text-[#F1F5F2]'
                      }`}
                    >
                      {formatCurrency(result.profitAfterDiscount, currency)}
                    </dd>
                  </div>
                </dl>

                <div className="flex items-center justify-between rounded-xl bg-[#18221E] border border-[#26332D] px-3.5 py-3 text-sm">
                  <span className="text-[#8D9A92]">Margem após desconto</span>
                  <span
                    className={`font-semibold tabular-nums ${
                      result.status === 'profit'
                        ? 'text-[#45D99D]'
                        : result.status === 'loss'
                          ? 'text-[#F06D70]'
                          : 'text-[#F1F5F2]'
                    }`}
                  >
                    {formatPercent(result.marginAfterDiscount)}
                  </span>
                </div>
              </>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <Button
                onClick={() => void handleSave()}
                disabled={!result.valid || isSaving}
                className="flex-1"
              >
                <Save className="h-4 w-4" />
                Guardar no histórico
              </Button>
              <Button variant="outline" onClick={handleReset}>
                <RotateCcw className="h-4 w-4" />
                Limpar
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
