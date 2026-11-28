import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  CheckCircle2,
  MinusCircle,
  Percent,
  RotateCcw,
  Save,
} from 'lucide-react';
import { generateId } from '../lib/utils';
import {
  CURRENCIES,
  analyzeExistingPrice,
  calculateRecommendedPrice,
  calculateTotalCost,
  formatCurrency,
  formatPercent,
  parseMonetaryInput,
  validateCosts,
} from '../math/pricing';
import type {
  CalculationMode,
  CalculatorSubView,
  CurrencyCode,
  Product,
  ProductCosts,
  SimulationRecord,
} from '../types';
import { DiscountSimulator, type DiscountPrefill } from '../components/calculator/DiscountSimulator';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { SegmentedTabs } from '../components/ui/tabs';

export interface CalculatorDraft {
  editingProductId?: string;
  productName: string;
  category: string;
  costs: ProductCosts;
  mode: CalculationMode;
  desiredMargin: number;
  sellingPrice: number;
}

interface CalculatorPageProps {
  currency: CurrencyCode;
  products: Product[];
  subView: CalculatorSubView;
  onSubViewChange: (view: CalculatorSubView) => void;
  draft: CalculatorDraft | null;
  onClearDraft: () => void;
  onSaveProduct: (product: Product) => Promise<void>;
  onSaveSimulation: (sim: SimulationRecord) => Promise<void>;
  onFeedback: (type: 'success' | 'error', text: string) => void;
}

interface CostStrings {
  purchaseCost: string;
  transport: string;
  packaging: string;
  commissions: string;
  otherVariable: string;
  fixedPerUnit: string;
}

const EMPTY_COST_STRINGS: CostStrings = {
  purchaseCost: '',
  transport: '0',
  packaging: '0',
  commissions: '0',
  otherVariable: '0',
  fixedPerUnit: '0',
};

export function CalculatorPage({
  currency,
  products,
  subView,
  onSubViewChange,
  draft,
  onClearDraft,
  onSaveProduct,
  onSaveSimulation,
  onFeedback,
}: CalculatorPageProps) {
  const [editingProductId, setEditingProductId] = useState<string | undefined>(undefined);
  const [productName, setProductName] = useState('');
  const [category, setCategory] = useState('');
  const [costStrings, setCostStrings] = useState<CostStrings>(EMPTY_COST_STRINGS);
  const [mode, setMode] = useState<CalculationMode>('recommended');
  const [desiredMarginInput, setDesiredMarginInput] = useState('30');
  const [sellingPriceInput, setSellingPriceInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [discountPrefill, setDiscountPrefill] = useState<DiscountPrefill | null>(null);

  useEffect(() => {
    if (!draft) return;
    setEditingProductId(draft.editingProductId);
    setProductName(draft.productName);
    setCategory(draft.category);
    setCostStrings({
      purchaseCost: String(draft.costs.purchaseCost),
      transport: String(draft.costs.transport),
      packaging: String(draft.costs.packaging),
      commissions: String(draft.costs.commissions),
      otherVariable: String(draft.costs.otherVariable),
      fixedPerUnit: String(draft.costs.fixedPerUnit),
    });
    setMode(draft.mode);
    setDesiredMarginInput(String(draft.desiredMargin));
    setSellingPriceInput(String(draft.sellingPrice || ''));
    setFormError(null);
  }, [draft]);

  const currencySymbol = CURRENCIES[currency]?.symbol ?? 'Kz';

  const parsedCosts: ProductCosts = useMemo(
    () => ({
      purchaseCost: parseMonetaryInput(costStrings.purchaseCost || '0'),
      transport: parseMonetaryInput(costStrings.transport || '0'),
      packaging: parseMonetaryInput(costStrings.packaging || '0'),
      commissions: parseMonetaryInput(costStrings.commissions || '0'),
      otherVariable: parseMonetaryInput(costStrings.otherVariable || '0'),
      fixedPerUnit: parseMonetaryInput(costStrings.fixedPerUnit || '0'),
    }),
    [costStrings]
  );

  const costValidation = useMemo(() => validateCosts(parsedCosts), [parsedCosts]);
  const totalCost = useMemo(
    () => (costValidation.valid ? calculateTotalCost(parsedCosts) : 0),
    [costValidation.valid, parsedCosts]
  );

  const calculationResult = useMemo(() => {
    if (!costValidation.valid) {
      return {
        valid: false,
        error: costValidation.error,
        totalCost: 0,
        recommendedPrice: 0,
        sellingPrice: 0,
        estimatedProfit: 0,
        marginPercent: 0,
        markupPercent: 0,
        status: 'breakeven' as const,
      };
    }

    if (mode === 'recommended') {
      const marginVal = parseMonetaryInput(desiredMarginInput);
      return calculateRecommendedPrice(totalCost, marginVal);
    }
    const priceVal = parseMonetaryInput(sellingPriceInput);
    return analyzeExistingPrice(totalCost, priceVal);
  }, [costValidation, mode, totalCost, desiredMarginInput, sellingPriceInput]);

  const handleCostChange = (field: keyof CostStrings, value: string) => {
    setFormError(null);
    setCostStrings((prev) => ({ ...prev, [field]: value }));
  };

  const handleReset = () => {
    setEditingProductId(undefined);
    setProductName('');
    setCategory('');
    setCostStrings(EMPTY_COST_STRINGS);
    setDesiredMarginInput('30');
    setSellingPriceInput('');
    setFormError(null);
    onClearDraft();
  };

  const validateForSave = (requireProductName: boolean): string | null => {
    if (requireProductName && !productName.trim()) {
      return 'Indica o nome do produto antes de guardar.';
    }
    if (!costValidation.valid) {
      return costValidation.error ?? 'Verifica os valores de custos.';
    }
    if (!costStrings.purchaseCost.trim() && totalCost === 0) {
      return 'Insere pelo menos o custo de compra ou produção.';
    }
    if (!calculationResult.valid) {
      return calculationResult.error ?? 'Verifica os valores de preço e margem.';
    }
    return null;
  };

  const handleSaveProduct = async () => {
    const err = validateForSave(true);
    if (err) {
      setFormError(err);
      onFeedback('error', err);
      return;
    }

    const now = new Date().toISOString();
    const existing = editingProductId
      ? products.find((p) => p.id === editingProductId)
      : undefined;

    const productId = existing?.id ?? generateId('prod');
    const marginToStore =
      mode === 'recommended'
        ? parseMonetaryInput(desiredMarginInput)
        : Math.max(0, Math.min(99.99, calculationResult.marginPercent));

    const product: Product = {
      id: productId,
      name: productName.trim(),
      category: category.trim(),
      costs: parsedCosts,
      totalCost: calculationResult.totalCost,
      desiredMargin: marginToStore,
      recommendedPrice: calculationResult.sellingPrice,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };

    const sim: SimulationRecord = {
      id: generateId('sim'),
      productId,
      productName: product.name,
      category: product.category,
      type: mode,
      totalCost: calculationResult.totalCost,
      analyzedPrice: calculationResult.sellingPrice,
      recommendedPrice: calculationResult.recommendedPrice,
      estimatedProfit: calculationResult.estimatedProfit,
      marginPercent: calculationResult.marginPercent,
      markupPercent: calculationResult.markupPercent,
      status: calculationResult.status,
      createdAt: now,
    };

    try {
      setIsSaving(true);
      setFormError(null);
      await onSaveProduct(product);
      await onSaveSimulation(sim);
      setEditingProductId(productId);
      onFeedback(
        'success',
        existing ? 'Produto atualizado e simulação registada.' : 'Produto guardado com sucesso.'
      );
    } catch {
      onFeedback('error', 'Erro ao guardar o produto localmente.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveSimulationOnly = async () => {
    const err = validateForSave(false);
    if (err) {
      setFormError(err);
      onFeedback('error', err);
      return;
    }

    const now = new Date().toISOString();
    const sim: SimulationRecord = {
      id: generateId('sim'),
      productId: editingProductId,
      productName: productName.trim() || 'Simulação rápida',
      category: category.trim(),
      type: mode,
      totalCost: calculationResult.totalCost,
      analyzedPrice: calculationResult.sellingPrice,
      recommendedPrice: calculationResult.recommendedPrice,
      estimatedProfit: calculationResult.estimatedProfit,
      marginPercent: calculationResult.marginPercent,
      markupPercent: calculationResult.markupPercent,
      status: calculationResult.status,
      createdAt: now,
    };

    try {
      setIsSaving(true);
      setFormError(null);
      await onSaveSimulation(sim);
      onFeedback('success', 'Simulação guardada no histórico.');
    } catch {
      onFeedback('error', 'Erro ao guardar a simulação.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleOpenInDiscountSimulator = () => {
    if (!calculationResult.valid) return;
    setDiscountPrefill({
      productId: editingProductId,
      productName: productName.trim() || 'Produto em simulação',
      originalPrice: calculationResult.sellingPrice,
      totalCost: calculationResult.totalCost,
    });
    onSubViewChange('discount');
  };

  const statusMeta = {
    profit: {
      label: 'Lucro positivo',
      color: 'text-[#45D99D]',
      bg: 'bg-[#45D99D]/10 border-[#45D99D]/30',
      Icon: CheckCircle2,
    },
    breakeven: {
      label: 'Ponto de equilíbrio',
      color: 'text-[#F1F5F2]',
      bg: 'bg-[#121A17] border-[#26332D]',
      Icon: MinusCircle,
    },
    loss: {
      label: 'Prejuízo estimado',
      color: 'text-[#F06D70]',
      bg: 'bg-[#F06D70]/10 border-[#F06D70]/40',
      Icon: AlertTriangle,
    },
  }[calculationResult.status];

  const StatusIcon = statusMeta.Icon;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#F1F5F2]">
            Calculadora
          </h1>
          <p className="text-sm text-[#8D9A92]">
            Define os teus custos, calcula o preço de venda e testa descontos com precisão.
          </p>
        </div>

        <SegmentedTabs
          value={subView}
          onChange={onSubViewChange}
          className="w-full sm:w-80"
          options={[
            { value: 'pricing', label: 'Precificação' },
            { value: 'discount', label: 'Descontos' },
          ]}
        />
      </div>

      {subView === 'discount' ? (
        <DiscountSimulator
          currency={currency}
          products={products}
          prefill={discountPrefill}
          onSaveSimulation={onSaveSimulation}
          onFeedback={onFeedback}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Form Column */}
          <div className="lg:col-span-7 space-y-5">
            {editingProductId && (
              <div className="flex items-center justify-between gap-3 rounded-xl bg-[#18221E] border border-[#28C98A]/40 px-4 py-3 text-sm">
                <span className="text-[#F1F5F2] truncate">
                  A editar produto: <strong>{productName || 'Sem nome'}</strong>
                </span>
                <button
                  type="button"
                  onClick={handleReset}
                  className="text-xs font-medium text-[#28C98A] hover:underline whitespace-nowrap cursor-pointer"
                >
                  Criar novo
                </button>
              </div>
            )}

            {/* 1. Identificação */}
            <Card>
              <CardHeader>
                <CardTitle>1. Identificação do produto</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="calc-product-name">Nome do produto</Label>
                  <Input
                    id="calc-product-name"
                    placeholder="Ex: Perfume Árabe 100ml"
                    value={productName}
                    onChange={(e) => {
                      setFormError(null);
                      setProductName(e.target.value);
                    }}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="calc-product-category">Categoria (opcional)</Label>
                  <Input
                    id="calc-product-category"
                    placeholder="Ex: Perfumes, Roupa, Eletrónicos"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  />
                </div>
              </CardContent>
            </Card>

            {/* 2. Custos */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <CardTitle>2. Custos por unidade ({currencySymbol})</CardTitle>
                <span className="text-sm font-semibold text-[#28C98A] tabular-nums">
                  Total: {formatCurrency(totalCost, currency)}
                </span>
              </CardHeader>
              <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="cost-purchase">Custo de compra ou produção</Label>
                  <Input
                    id="cost-purchase"
                    inputMode="decimal"
                    placeholder="0"
                    value={costStrings.purchaseCost}
                    onChange={(e) => handleCostChange('purchaseCost', e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cost-transport">Transporte</Label>
                  <Input
                    id="cost-transport"
                    inputMode="decimal"
                    placeholder="0"
                    value={costStrings.transport}
                    onChange={(e) => handleCostChange('transport', e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cost-packaging">Embalagem</Label>
                  <Input
                    id="cost-packaging"
                    inputMode="decimal"
                    placeholder="0"
                    value={costStrings.packaging}
                    onChange={(e) => handleCostChange('packaging', e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cost-commissions">Comissões</Label>
                  <Input
                    id="cost-commissions"
                    inputMode="decimal"
                    placeholder="0"
                    value={costStrings.commissions}
                    onChange={(e) => handleCostChange('commissions', e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cost-other">Outras despesas variáveis</Label>
                  <Input
                    id="cost-other"
                    inputMode="decimal"
                    placeholder="0"
                    value={costStrings.otherVariable}
                    onChange={(e) => handleCostChange('otherVariable', e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cost-fixed">Despesas fixas por unidade</Label>
                  <Input
                    id="cost-fixed"
                    inputMode="decimal"
                    placeholder="0"
                    value={costStrings.fixedPerUnit}
                    onChange={(e) => handleCostChange('fixedPerUnit', e.target.value)}
                  />
                </div>
              </CardContent>
            </Card>

            {/* 3. Definição de preço */}
            <Card>
              <CardHeader>
                <CardTitle>3. Definição de preço</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <SegmentedTabs
                  value={mode}
                  onChange={(nextMode) => {
                    setFormError(null);
                    setMode(nextMode);
                  }}
                  options={[
                    { value: 'recommended', label: 'Calcular preço' },
                    { value: 'analyze', label: 'Analisar preço' },
                  ]}
                />

                {mode === 'recommended' ? (
                  <div className="space-y-2">
                    <Label htmlFor="desired-margin">Margem desejada (%)</Label>
                    <Input
                      id="desired-margin"
                      inputMode="decimal"
                      placeholder="Ex: 30"
                      value={desiredMarginInput}
                      onChange={(e) => {
                        setFormError(null);
                        setDesiredMarginInput(e.target.value);
                      }}
                    />
                    <p className="text-xs text-[#8D9A92]">
                      Fórmula: Preço = Custo total ÷ (1 − Margem / 100). Valores permitidos: 0% a
                      99,9%.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Label htmlFor="selling-price">
                      Preço de venda pretendido ({currencySymbol})
                    </Label>
                    <Input
                      id="selling-price"
                      inputMode="decimal"
                      placeholder="Ex: 10000"
                      value={sellingPriceInput}
                      onChange={(e) => {
                        setFormError(null);
                        setSellingPriceInput(e.target.value);
                      }}
                    />
                    <p className="text-xs text-[#8D9A92]">
                      Analisa o lucro real, a margem sobre a venda e o markup sobre o custo.
                    </p>
                  </div>
                )}

                {formError && (
                  <div
                    role="alert"
                    className="rounded-xl bg-[#F06D70]/10 border border-[#F06D70]/40 px-4 py-3 text-sm text-[#F06D70]"
                  >
                    {formError}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Results Column */}
          <div className="lg:col-span-5 lg:sticky lg:top-6 space-y-4">
            <Card className="bg-[#121A17]">
              <CardHeader className="pb-4">
                <CardTitle>Resultado da simulação</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {!calculationResult.valid ? (
                  <div className="rounded-xl bg-[#18221E] border border-[#26332D] p-4 text-sm text-[#8D9A92]">
                    {calculationResult.error ??
                      'Preenche os custos e a margem ou preço para ver os resultados.'}
                  </div>
                ) : (
                  <>
                    <div
                      className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-3 text-sm font-medium ${statusMeta.bg} ${statusMeta.color}`}
                    >
                      <StatusIcon className="h-5 w-5 shrink-0" />
                      <span>{statusMeta.label}</span>
                    </div>

                    <div className="rounded-xl bg-[#18221E] border border-[#26332D] p-4">
                      <span className="text-xs text-[#8D9A92]">
                        {mode === 'recommended' ? 'Preço recomendado de venda' : 'Preço analisado'}
                      </span>
                      <p className="mt-1 text-3xl font-bold text-[#28C98A] tabular-nums">
                        {formatCurrency(calculationResult.sellingPrice, currency)}
                      </p>
                      <p className="mt-1 text-xs text-[#8D9A92] tabular-nums">
                        Lucro estimado por unidade:{' '}
                        <strong
                          className={
                            calculationResult.status === 'loss'
                              ? 'text-[#F06D70]'
                              : calculationResult.status === 'profit'
                                ? 'text-[#45D99D]'
                                : 'text-[#F1F5F2]'
                          }
                        >
                          {formatCurrency(calculationResult.estimatedProfit, currency)}
                        </strong>
                      </p>
                    </div>

                    <dl className="grid grid-cols-2 gap-3 text-sm">
                      <div className="rounded-xl bg-[#18221E] border border-[#26332D] p-3">
                        <dt className="text-xs text-[#8D9A92]">Custo total unitário</dt>
                        <dd className="mt-1 font-semibold text-[#F1F5F2] tabular-nums">
                          {formatCurrency(calculationResult.totalCost, currency)}
                        </dd>
                      </div>
                      <div className="rounded-xl bg-[#18221E] border border-[#26332D] p-3">
                        <dt className="text-xs text-[#8D9A92]">Preço recomendado</dt>
                        <dd className="mt-1 font-semibold text-[#F1F5F2] tabular-nums">
                          {formatCurrency(calculationResult.recommendedPrice, currency)}
                        </dd>
                      </div>
                      <div className="rounded-xl bg-[#18221E] border border-[#26332D] p-3">
                        <dt className="text-xs text-[#8D9A92]">Preço de venda</dt>
                        <dd className="mt-1 font-semibold text-[#F1F5F2] tabular-nums">
                          {formatCurrency(calculationResult.sellingPrice, currency)}
                        </dd>
                      </div>
                      <div className="rounded-xl bg-[#18221E] border border-[#26332D] p-3">
                        <dt className="text-xs text-[#8D9A92]">Lucro estimado</dt>
                        <dd
                          className={`mt-1 font-semibold tabular-nums ${
                            calculationResult.status === 'profit'
                              ? 'text-[#45D99D]'
                              : calculationResult.status === 'loss'
                                ? 'text-[#F06D70]'
                                : 'text-[#F1F5F2]'
                          }`}
                        >
                          {formatCurrency(calculationResult.estimatedProfit, currency)}
                        </dd>
                      </div>
                      <div className="rounded-xl bg-[#18221E] border border-[#26332D] p-3">
                        <dt className="text-xs text-[#8D9A92]">Margem percentual</dt>
                        <dd className="mt-1 font-semibold text-[#F1F5F2] tabular-nums">
                          {formatPercent(calculationResult.marginPercent)}
                        </dd>
                      </div>
                      <div className="rounded-xl bg-[#18221E] border border-[#26332D] p-3">
                        <dt className="text-xs text-[#8D9A92]">Markup percentual</dt>
                        <dd className="mt-1 font-semibold text-[#F1F5F2] tabular-nums">
                          {formatPercent(calculationResult.markupPercent)}
                        </dd>
                      </div>
                    </dl>
                  </>
                )}

                <div className="space-y-2.5 pt-2">
                  <Button
                    onClick={() => void handleSaveProduct()}
                    disabled={isSaving}
                    className="w-full"
                  >
                    <Save className="h-4 w-4" />
                    {editingProductId ? 'Atualizar produto' : 'Guardar produto'}
                  </Button>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <Button
                      variant="secondary"
                      onClick={() => void handleSaveSimulationOnly()}
                      disabled={!calculationResult.valid || isSaving}
                    >
                      <BookmarkPlus className="h-4 w-4" />
                      Guardar simulação
                    </Button>
                    <Button
                      variant="outline"
                      onClick={handleOpenInDiscountSimulator}
                      disabled={!calculationResult.valid}
                    >
                      <Percent className="h-4 w-4" />
                      Testar desconto
                    </Button>
                  </div>

                  <Button variant="ghost" onClick={handleReset} className="w-full">
                    <RotateCcw className="h-4 w-4" />
                    Nova simulação
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
