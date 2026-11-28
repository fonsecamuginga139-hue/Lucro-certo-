import { ArrowRight, Calculator, Clock, Package, Percent, TrendingUp } from 'lucide-react';
import { formatDateTimePT, getGreetingPT } from '../lib/utils';
import { formatCurrency, formatPercent } from '../math/pricing';
import type { CalculatorSubView, CurrencyCode, Product, SimulationRecord, TabId } from '../types';
import { BrandMark } from '../components/BrandMark';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';

interface HomePageProps {
  currency: CurrencyCode;
  products: Product[];
  simulations: SimulationRecord[];
  onNavigate: (tab: TabId, subView?: CalculatorSubView) => void;
  onOpenSimulationInCalculator: (sim: SimulationRecord) => void;
}

const SIMULATION_TYPE_LABEL: Record<SimulationRecord['type'], string> = {
  recommended: 'Preço recomendado',
  analyze: 'Análise de preço',
  discount: 'Simulação de desconto',
};

export function HomePage({
  currency,
  products,
  simulations,
  onNavigate,
  onOpenSimulationInCalculator,
}: HomePageProps) {
  const greeting = getGreetingPT();
  const recentSimulations = simulations.slice(0, 5);
  const avgMargin =
    products.length > 0
      ? products.reduce((acc, p) => acc + p.desiredMargin, 0) / products.length
      : 0;

  const isEmpty = products.length === 0 && simulations.length === 0;

  return (
    <div className="space-y-6">
      {/* Hero / Greeting Section */}
      <section className="rounded-2xl bg-[#121A17] border border-[#26332D] p-5 sm:p-7">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div className="space-y-2 max-w-xl">
            <div className="hidden lg:flex items-center gap-2.5 text-sm text-[#8D9A92]">
              <BrandMark size="sm" />
              <span className="font-semibold text-[#F1F5F2] tracking-tight">LUCRO CERTO</span>
              <span aria-hidden="true">·</span>
              <span>Estimativas de precificação</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F1F5F2] text-balance">
              {greeting}. Sabe quanto ganhas antes de vender.
            </h1>
            <p className="text-sm sm:text-base text-[#8D9A92] leading-relaxed">
              Calcula o preço ideal de venda, confirma a tua margem real e testa descontos sem
              arriscar prejuízo.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <Button
              size="lg"
              onClick={() => onNavigate('calculate', 'pricing')}
              className="w-full sm:w-auto"
            >
              <Calculator className="h-5 w-5" />
              Calcular preço
            </Button>
            <Button
              variant="secondary"
              size="lg"
              onClick={() => onNavigate('calculate', 'discount')}
              className="w-full sm:w-auto"
            >
              <Percent className="h-4 w-4 text-[#28C98A]" />
              Simular desconto
            </Button>
          </div>
        </div>
      </section>

      {/* Summary Estimates */}
      <section aria-label="Resumo de estimativas" className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
        <Card>
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs sm:text-sm text-[#8D9A92]">Produtos guardados</span>
              <Package className="h-4 w-4 text-[#28C98A] shrink-0" aria-hidden="true" />
            </div>
            <p className="mt-1.5 sm:mt-2 text-2xl sm:text-3xl font-bold text-[#F1F5F2] tabular-nums">
              {products.length}
            </p>
            <p className="mt-1 text-[11px] sm:text-xs text-[#8D9A92]">Catálogo local</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs sm:text-sm text-[#8D9A92]">Simulações</span>
              <Clock className="h-4 w-4 text-[#28C98A] shrink-0" aria-hidden="true" />
            </div>
            <p className="mt-1.5 sm:mt-2 text-2xl sm:text-3xl font-bold text-[#F1F5F2] tabular-nums">
              {simulations.length}
            </p>
            <p className="mt-1 text-[11px] sm:text-xs text-[#8D9A92]">Registos guardados</p>
          </CardContent>
        </Card>

        <Card className="col-span-2 sm:col-span-1">
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs sm:text-sm text-[#8D9A92]">Margem média estimada</span>
              <TrendingUp className="h-4 w-4 text-[#28C98A] shrink-0" aria-hidden="true" />
            </div>
            <p className="mt-1.5 sm:mt-2 text-2xl sm:text-3xl font-bold text-[#F1F5F2] tabular-nums">
              {products.length > 0 ? formatPercent(avgMargin) : '—'}
            </p>
            <p className="mt-1 text-[11px] sm:text-xs text-[#8D9A92]">
              Estimativa baseada nos produtos guardados
            </p>
          </CardContent>
        </Card>
      </section>

      {/* Empty State or Recent Calculations + Shortcuts */}
      {isEmpty ? (
        <Card className="bg-[#121A17]">
          <CardContent className="p-6 sm:p-10 text-center max-w-lg mx-auto space-y-4">
            <div className="mx-auto h-12 w-12 rounded-2xl bg-[#18221E] border border-[#26332D] flex items-center justify-center">
              <Calculator className="h-6 w-6 text-[#28C98A]" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg font-semibold text-[#F1F5F2]">
                Ainda não tens cálculos guardados
              </h2>
              <p className="text-sm text-[#8D9A92] leading-relaxed">
                Faz a tua primeira simulação para descobrir o preço certo do teu produto e guardar
                tudo no teu telemóvel, mesmo sem internet.
              </p>
            </div>
            <div className="pt-1">
              <Button onClick={() => onNavigate('calculate', 'pricing')}>
                Começar primeiro cálculo
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Recent Calculations */}
          <div className="lg:col-span-2 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base sm:text-lg font-semibold text-[#F1F5F2]">
                  Últimos cálculos
                </h2>
                <p className="text-xs text-[#8D9A92]">
                  Simulações recentes (valores estimados, não representam vendas efetivas)
                </p>
              </div>
              {simulations.length > 0 && (
                <button
                  type="button"
                  onClick={() => onNavigate('history')}
                  className="text-sm font-medium text-[#28C98A] hover:text-[#45D99D] whitespace-nowrap cursor-pointer min-h-[44px] px-2"
                >
                  Ver histórico
                </button>
              )}
            </div>

            {recentSimulations.length === 0 ? (
              <Card>
                <CardContent className="p-6 text-center text-sm text-[#8D9A92]">
                  Ainda não guardaste simulações no histórico.
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-2.5">
                {recentSimulations.map((sim) => {
                  const profitColor =
                    sim.status === 'profit'
                      ? 'text-[#45D99D]'
                      : sim.status === 'loss'
                        ? 'text-[#F06D70]'
                        : 'text-[#8D9A92]';
                  const statusLabel =
                    sim.status === 'profit'
                      ? 'Lucro estimado'
                      : sim.status === 'loss'
                        ? 'Prejuízo estimado'
                        : 'Equilíbrio';

                  return (
                    <Card key={sim.id}>
                      <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-[#F1F5F2] truncate">
                              {sim.productName}
                            </span>
                            <span className="text-xs text-[#8D9A92]">
                              · {SIMULATION_TYPE_LABEL[sim.type]}
                            </span>
                          </div>
                          <div className="text-xs text-[#8D9A92] flex items-center gap-2 flex-wrap tabular-nums">
                            <span>Preço: {formatCurrency(sim.analyzedPrice, currency)}</span>
                            <span aria-hidden="true">·</span>
                            <span>Margem: {formatPercent(sim.marginPercent)}</span>
                            <span aria-hidden="true">·</span>
                            <span>{formatDateTimePT(sim.createdAt)}</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                          <div className="sm:text-right">
                            <span className={`block text-sm font-semibold tabular-nums ${profitColor}`}>
                              {formatCurrency(sim.estimatedProfit, currency)}
                            </span>
                            <span className="block text-[11px] text-[#8D9A92]">{statusLabel}</span>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onOpenSimulationInCalculator(sim)}
                            aria-label={`Abrir ${sim.productName} na calculadora`}
                          >
                            Abrir
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>

          {/* Shortcuts */}
          <div className="space-y-3">
            <h2 className="text-base sm:text-lg font-semibold text-[#F1F5F2]">Atalhos rápidos</h2>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => onNavigate('calculate', 'pricing')}
                className="w-full text-left rounded-2xl bg-[#18221E] border border-[#26332D] hover:border-[#28C98A]/60 p-4 transition-colors cursor-pointer flex items-center justify-between gap-3 min-h-[68px]"
              >
                <div>
                  <span className="block text-sm font-semibold text-[#F1F5F2]">
                    Calcular preço de venda
                  </span>
                  <span className="block text-xs text-[#8D9A92] mt-0.5">
                    Define custos e margem desejada
                  </span>
                </div>
                <ArrowRight className="h-4 w-4 text-[#28C98A] shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('calculate', 'discount')}
                className="w-full text-left rounded-2xl bg-[#18221E] border border-[#26332D] hover:border-[#28C98A]/60 p-4 transition-colors cursor-pointer flex items-center justify-between gap-3 min-h-[68px]"
              >
                <div>
                  <span className="block text-sm font-semibold text-[#F1F5F2]">
                    Simular desconto seguro
                  </span>
                  <span className="block text-xs text-[#8D9A92] mt-0.5">
                    Testa promoções sem vender abaixo do custo
                  </span>
                </div>
                <ArrowRight className="h-4 w-4 text-[#28C98A] shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('products')}
                className="w-full text-left rounded-2xl bg-[#18221E] border border-[#26332D] hover:border-[#28C98A]/60 p-4 transition-colors cursor-pointer flex items-center justify-between gap-3 min-h-[68px]"
              >
                <div>
                  <span className="block text-sm font-semibold text-[#F1F5F2]">
                    Meus produtos ({products.length})
                  </span>
                  <span className="block text-xs text-[#8D9A92] mt-0.5">
                    Atualizar custos e consultar margens
                  </span>
                </div>
                <ArrowRight className="h-4 w-4 text-[#28C98A] shrink-0" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
