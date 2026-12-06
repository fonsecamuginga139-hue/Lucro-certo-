import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  MinusCircle,
  Plus,
  RotateCcw,
  Save,
  Trash2,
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
  CurrencyCode,
  CustomExpense,
  Product,
  ProductCosts,
  SimulationRecord,
} from '../types';
import { MarginSlider } from '../components/calculator/MarginSlider';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { SegmentedTabs } from '../components/ui/tabs';

export interface CalculatorDraft {
  editingProductId?: string;
  productName: string;
  costs: ProductCosts;
  mode: CalculationMode;
  desiredMargin: number;
  sellingPrice: number;
}

interface CalculatorPageProps {
  currency: CurrencyCode;
  products: Product[];
  draft: CalculatorDraft | null;
  onClearDraft: () => void;
  onSaveProduct: (product: Product) => Promise<void>;
  onSaveSimulation: (sim: SimulationRecord) => Promise<void>;
  onFeedback: (type: 'success' | 'error', text: string) => void;
}

interface ExpenseDraftRow {
  id: string;
  name: string;
  amountInput: string;
}

function mapLegacyExpenses(costs: ProductCosts): ExpenseDraftRow[] {
  const rows: ExpenseDraftRow[] = [];
  if (Array.isArray(costs.customExpenses)) {
    for (const item of costs.customExpenses) {
      rows.push({
        id: item.id || generateId('exp'),
        name: item.name,
        amountInput: item.amount > 0 ? String(item.amount) : '',
      });
    }
  }
  if ((costs.commissions ?? 0) > 0) {
    rows.push({
      id: generateId('exp'),
      name: 'Comissões',
      amountInput: String(costs.commissions),
    });
  }
  if ((costs.otherVariable ?? 0) > 0) {
    rows.push({
      id: generateId('exp'),
      name: 'Outras despesas',
      amountInput: String(costs.otherVariable),
    });
  }
  if ((costs.fixedPerUnit ?? 0) > 0) {
    rows.push({
      id: generateId('exp'),
      name: 'Despesas fixas',
      amountInput: String(costs.fixedPerUnit),
    });
  }
  return rows;
}

export function CalculatorPage({
  currency,
  products,
  draft,
  onClearDraft,
  onSaveProduct,
  onSaveSimulation,
  onFeedback,
}: CalculatorPageProps) {
  const [editingProductId, setEditingProductId] = useState<string | undefined>(undefined);
  const [productName, setProductName] = useState('');
  const [purchaseCostInput, setPurchaseCostInput] = useState('');
  const [transportInput, setTransportInput] = useState('');
  const [packagingInput, setPackagingInput] = useState('');
  const [extraExpenses, setExtraExpenses] = useState<ExpenseDraftRow[]>([]);
  const [mode, setMode] = useState<CalculationMode>('recommended');
  const [desiredMargin, setDesiredMargin] = useState<number>(20);
  const [sellingPriceInput, setSellingPriceInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!draft) return;
    setEditingProductId(draft.editingProductId);
    setProductName(draft.productName);
    setPurchaseCostInput(
      draft.costs.purchaseCost > 0 ? String(draft.costs.purchaseCost) : ''
    );
    setTransportInput(draft.costs.transport > 0 ? String(draft.costs.transport) : '');
    setPackagingInput(draft.costs.packaging > 0 ? String(draft.costs.packaging) : '');
    setExtraExpenses(mapLegacyExpenses(draft.costs));
    setMode(draft.mode);
    setDesiredMargin(
      Number.isFinite(draft.desiredMargin)
        ? Math.min(90, Math.max(0, Math.round(draft.desiredMargin)))
        : 20
    );
    setSellingPriceInput(draft.sellingPrice > 0 ? String(draft.sellingPrice) : '');
    setFormError(null);
  }, [draft]);

  const currencySymbol = CURRENCIES[currency]?.symbol ?? 'Kz';

  const parsedCustomExpenses: CustomExpense[] = useMemo(
    () =>
      extraExpenses.map((row) => ({
        id: row.id,
        name: row.name.trim(),
        amount: parseMonetaryInput(row.amountInput || '0'),
      })),
    [extraExpenses]
  );

  const parsedCosts: ProductCosts = useMemo(
    () => ({
      purchaseCost: parseMonetaryInput(purchaseCostInput || '0'),
      transport: parseMonetaryInput(transportInput || '0'),
      packaging: parseMonetaryInput(packagingInput || '0'),
      customExpenses: parsedCustomExpenses,
    }),
    [purchaseCostInput, transportInput, packagingInput, parsedCustomExpenses]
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
      return calculateRecommendedPrice(totalCost, desiredMargin);
    }

    const priceVal = parseMonetaryInput(sellingPriceInput);
    return analyzeExistingPrice(totalCost, priceVal);
  }, [costValidation, mode, totalCost, desiredMargin, sellingPriceInput]);

  const handleAddExpense = () => {
    setFormError(null);
    setExtraExpenses((prev) => [
      ...prev,
      { id: generateId('exp'), name: '', amountInput: '' },
    ]);
  };

  const handleUpdateExpense = (
    id: string,
    field: 'name' | 'amountInput',
    value: string
  ) => {
    setFormError(null);
    setExtraExpenses((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [field]: value } : row))
    );
  };

  const handleRemoveExpense = (id: string) => {
    setFormError(null);
    setExtraExpenses((prev) => prev.filter((row) => row.id !== id));
  };

  const handleReset = () => {
    setEditingProductId(undefined);
    setProductName('');
    setPurchaseCostInput('');
    setTransportInput('');
    setPackagingInput('');
    setExtraExpenses([]);
    setDesiredMargin(20);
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
    if (!purchaseCostInput.trim() && totalCost === 0) {
      return 'Insere pelo menos o custo do produto ou produção.';
    }
    if (!calculationResult.valid) {
      return calculationResult.error ?? 'Verifica o preço ou a margem.';
    }
    return null;
  };

  const buildCleanedCosts = (): ProductCosts => ({
    purchaseCost: parsedCosts.purchaseCost,
    transport: parsedCosts.transport,
    packaging: parsedCosts.packaging,
    customExpenses: parsedCustomExpenses
      .filter((e) => e.name.length > 0 || e.amount > 0)
      .map((e) => ({
        id: e.id,
        name: e.name || 'Despesa extra',
        amount: e.amount,
      })),
  });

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
        ? desiredMargin
        : Math.max(0, Math.min(99.99, calculationResult.marginPercent));

    const product: Product = {
      id: productId,
      name: productName.trim(),
      category: '',
      costs: buildCleanedCosts(),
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
      category: '',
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
        existing ? 'Produto atualizado com sucesso.' : 'Produto guardado com sucesso.'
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
      category: '',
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
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#F1F5F2]">
          Calcular preço
        </h1>
        <p className="text-sm text-[#8D9A92]">
          Preenche os custos do produto, escolhe a margem ou testa o teu preço.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Column */}
        <div className="lg:col-span-7 space-y-4">
          {editingProductId && (
            <div className="flex items-center justify-between gap-3 rounded-xl bg-[#18221E] border border-[#28C98A]/40 px-4 py-3 text-sm">
              <span className="text-[#F1F5F2] truncate">
                A editar: <strong>{productName || 'Produto'}</strong>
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

          <Card>
            <CardContent className="p-5 sm:p-6 space-y-5">
              {/* Nome do produto */}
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

              {/* Custos essenciais */}
              <div className="space-y-3 pt-2 border-t border-[#26332D]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#F1F5F2]">
                    Custos ({currencySymbol})
                  </span>
                  <span className="text-sm font-semibold text-[#28C98A] tabular-nums">
                    Total: {formatCurrency(totalCost, currency)}
                  </span>
                </div>

                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="cost-purchase">Custo do produto / produção</Label>
                    <Input
                      id="cost-purchase"
                      inputMode="decimal"
                      placeholder="0"
                      value={purchaseCostInput}
                      onChange={(e) => {
                        setFormError(null);
                        setPurchaseCostInput(e.target.value);
                      }}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="cost-transport">Transporte</Label>
                      <Input
                        id="cost-transport"
                        inputMode="decimal"
                        placeholder="0"
                        value={transportInput}
                        onChange={(e) => {
                          setFormError(null);
                          setTransportInput(e.target.value);
                        }}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="cost-packaging">Embalagem</Label>
                      <Input
                        id="cost-packaging"
                        inputMode="decimal"
                        placeholder="0"
                        value={packagingInput}
                        onChange={(e) => {
                          setFormError(null);
                          setPackagingInput(e.target.value);
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Despesas extras dinâmicas */}
                {extraExpenses.length > 0 && (
                  <div className="space-y-2.5 pt-1">
                    {extraExpenses.map((row, idx) => (
                      <div
                        key={row.id}
                        className="flex items-end gap-2"
                      >
                        <div className="flex-1 min-w-0 space-y-1">
                          <Label htmlFor={`exp-name-${row.id}`} className="text-xs text-[#8D9A92]">
                            Nome da despesa {idx + 1}
                          </Label>
                          <Input
                            id={`exp-name-${row.id}`}
                            placeholder="Ex: Comissão, Saco, Entrega"
                            value={row.name}
                            onChange={(e) =>
                              handleUpdateExpense(row.id, 'name', e.target.value)
                            }
                          />
                        </div>
                        <div className="w-28 sm:w-32 shrink-0 space-y-1">
                          <Label htmlFor={`exp-val-${row.id}`} className="text-xs text-[#8D9A92]">
                            Valor ({currencySymbol})
                          </Label>
                          <Input
                            id={`exp-val-${row.id}`}
                            inputMode="decimal"
                            placeholder="0"
                            value={row.amountInput}
                            onChange={(e) =>
                              handleUpdateExpense(row.id, 'amountInput', e.target.value)
                            }
                          />
                        </div>
                        <Button
                          variant="danger"
                          size="icon"
                          onClick={() => handleRemoveExpense(row.id)}
                          aria-label={`Remover despesa ${row.name || idx + 1}`}
                          className="shrink-0"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                <Button
                  variant="outline"
                  onClick={handleAddExpense}
                  className="w-full border-dashed border-[#26332D] text-[#F1F5F2] hover:border-[#28C98A]"
                >
                  <Plus className="h-4 w-4 text-[#28C98A]" />
                  Adicionar despesa
                </Button>
              </div>

              {/* Modo: Barra gamificada de margem OU Colocar preço */}
              <div className="space-y-4 pt-2 border-t border-[#26332D]">
                <SegmentedTabs
                  value={mode}
                  onChange={(nextMode) => {
                    setFormError(null);
                    setMode(nextMode);
                  }}
                  options={[
                    { value: 'recommended', label: 'Definir margem' },
                    { value: 'analyze', label: 'Meu preço' },
                  ]}
                />

                {mode === 'recommended' ? (
                  <div className="rounded-xl bg-[#0B0F0E] border border-[#26332D] p-4">
                    <MarginSlider
                      value={desiredMargin}
                      onChange={(next) => {
                        setFormError(null);
                        setDesiredMargin(next);
                      }}
                    />
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <Label htmlFor="selling-price">
                      O teu preço de venda ({currencySymbol})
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
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Results Column */}
        <div className="lg:col-span-5 lg:sticky lg:top-6 space-y-4">
          <Card className="bg-[#121A17]">
            <CardContent className="p-5 sm:p-6 space-y-4">
              <h2 className="text-base sm:text-lg font-semibold text-[#F1F5F2]">
                Resultado
              </h2>

              {!calculationResult.valid ? (
                <div className="rounded-xl bg-[#18221E] border border-[#26332D] p-4 text-sm text-[#8D9A92]">
                  {mode === 'analyze' && !sellingPriceInput.trim()
                    ? 'Coloca o teu preço de venda para ver o lucro e a margem.'
                    : calculationResult.error ??
                      'Preenche os custos para ver o resultado.'}
                </div>
              ) : (
                <>
                  <div
                    className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-3 text-sm font-medium ${statusMeta.bg} ${statusMeta.color}`}
                  >
                    <StatusIcon className="h-5 w-5 shrink-0" />
                    <span>{statusMeta.label}</span>
                  </div>

                  {/* Destaque Principal */}
                  <div className="rounded-xl bg-[#18221E] border border-[#26332D] p-4">
                    {mode === 'recommended' ? (
                      <>
                        <span className="text-xs text-[#8D9A92]">
                          Preço de venda recomendado
                        </span>
                        <p className="mt-1 text-3xl font-bold text-[#28C98A] tabular-nums">
                          {formatCurrency(calculationResult.sellingPrice, currency)}
                        </p>
                      </>
                    ) : (
                      <>
                        <span className="text-xs text-[#8D9A92]">
                          Lucro estimado por unidade
                        </span>
                        <p
                          className={`mt-1 text-3xl font-bold tabular-nums ${
                            calculationResult.status === 'loss'
                              ? 'text-[#F06D70]'
                              : calculationResult.status === 'profit'
                                ? 'text-[#28C98A]'
                                : 'text-[#F1F5F2]'
                          }`}
                        >
                          {formatCurrency(calculationResult.estimatedProfit, currency)}
                        </p>
                      </>
                    )}
                  </div>

                  {/* 4 Métricas Claras */}
                  <dl className="grid grid-cols-2 gap-3 text-sm">
                    <div className="rounded-xl bg-[#18221E] border border-[#26332D] p-3">
                      <dt className="text-xs text-[#8D9A92]">Custo total</dt>
                      <dd className="mt-1 font-semibold text-[#F1F5F2] tabular-nums">
                        {formatCurrency(calculationResult.totalCost, currency)}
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
                      <dt className="text-xs text-[#8D9A92]">Margem</dt>
                      <dd
                        className={`mt-1 font-semibold tabular-nums ${
                          calculationResult.status === 'profit'
                            ? 'text-[#45D99D]'
                            : calculationResult.status === 'loss'
                              ? 'text-[#F06D70]'
                              : 'text-[#F1F5F2]'
                        }`}
                      >
                        {formatPercent(calculationResult.marginPercent)}
                      </dd>
                    </div>
                  </dl>
                </>
              )}

              <div className="space-y-2.5 pt-1">
                <Button
                  onClick={() => void handleSaveProduct()}
                  disabled={isSaving}
                  className="w-full"
                >
                  <Save className="h-4 w-4" />
                  {editingProductId ? 'Atualizar produto' : 'Guardar produto'}
                </Button>

                <div className="grid grid-cols-2 gap-2.5">
                  <Button
                    variant="secondary"
                    onClick={() => void handleSaveSimulationOnly()}
                    disabled={!calculationResult.valid || isSaving}
                  >
                    Guardar no histórico
                  </Button>
                  <Button variant="ghost" onClick={handleReset}>
                    <RotateCcw className="h-4 w-4" />
                    Limpar
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
