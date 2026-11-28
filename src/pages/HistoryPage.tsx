import { useMemo, useState } from 'react';
import { Calculator, Clock, Eye, Search, Trash2 } from 'lucide-react';
import { formatDateTimePT } from '../lib/utils';
import { formatCurrency, formatPercent } from '../math/pricing';
import type { CurrencyCode, SimulationRecord } from '../types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Dialog } from '../components/ui/dialog';
import { Input } from '../components/ui/input';

interface HistoryPageProps {
  currency: CurrencyCode;
  simulations: SimulationRecord[];
  onOpenInCalculator: (sim: SimulationRecord) => void;
  onDeleteSimulation: (id: string) => Promise<void>;
  onFeedback: (type: 'success' | 'error', text: string) => void;
}

const TYPE_LABEL: Record<SimulationRecord['type'], string> = {
  recommended: 'Preço recomendado',
  analyze: 'Análise de preço',
  discount: 'Simulação de desconto',
};

export function HistoryPage({
  currency,
  simulations,
  onOpenInCalculator,
  onDeleteSimulation,
  onFeedback,
}: HistoryPageProps) {
  const [query, setQuery] = useState('');
  const [detailSim, setDetailSim] = useState<SimulationRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SimulationRecord | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return simulations;
    return simulations.filter(
      (s) =>
        s.productName.toLowerCase().includes(q) ||
        TYPE_LABEL[s.type].toLowerCase().includes(q)
    );
  }, [simulations, query]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await onDeleteSimulation(deleteTarget.id);
      if (detailSim?.id === deleteTarget.id) {
        setDetailSim(null);
      }
      onFeedback('success', 'Registo de simulação eliminado.');
    } catch {
      onFeedback('error', 'Erro ao eliminar o registo.');
    } finally {
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#F1F5F2]">
          Histórico de Simulações
        </h1>
        <p className="text-sm text-[#8D9A92]">
          Registo das tuas simulações guardadas. Estes valores são estimativas de apoio à decisão,
          não vendas efetivas.
        </p>
      </div>

      {simulations.length > 0 && (
        <div className="relative">
          <Search
            className="h-4 w-4 text-[#8D9A92] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <Input
            aria-label="Pesquisar histórico de simulações"
            placeholder="Pesquisar por produto ou tipo de cálculo..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      )}

      {simulations.length === 0 ? (
        <Card className="bg-[#121A17]">
          <CardContent className="p-8 text-center max-w-md mx-auto space-y-3">
            <div className="mx-auto h-12 w-12 rounded-2xl bg-[#18221E] border border-[#26332D] flex items-center justify-center">
              <Clock className="h-6 w-6 text-[#28C98A]" />
            </div>
            <h2 className="text-base font-semibold text-[#F1F5F2]">
              Sem simulações no histórico
            </h2>
            <p className="text-sm text-[#8D9A92]">
              Sempre que guardares um produto ou uma simulação na calculadora, o registo aparece
              aqui com data e hora.
            </p>
          </CardContent>
        </Card>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-[#8D9A92]">
            Nenhuma simulação encontrada para &ldquo;{query}&rdquo;.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((sim) => {
            const profitColor =
              sim.status === 'profit'
                ? 'text-[#45D99D]'
                : sim.status === 'loss'
                  ? 'text-[#F06D70]'
                  : 'text-[#F1F5F2]';

            return (
              <Card key={sim.id}>
                <CardContent className="p-4 sm:p-5 space-y-3.5">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="text-base font-semibold text-[#F1F5F2] truncate">
                        {sim.productName}
                      </h2>
                      <p className="text-xs text-[#8D9A92] mt-0.5">
                        {TYPE_LABEL[sim.type]} · {formatDateTimePT(sim.createdAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => setDetailSim(sim)}
                        aria-label={`Consultar simulação de ${sim.productName}`}
                        title="Consultar detalhes"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => onOpenInCalculator(sim)}
                        aria-label={`Abrir simulação de ${sim.productName} na calculadora`}
                        title="Abrir na calculadora"
                      >
                        <Calculator className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="danger"
                        size="icon"
                        onClick={() => setDeleteTarget(sim)}
                        aria-label={`Eliminar simulação de ${sim.productName}`}
                        title="Eliminar registo"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 rounded-xl bg-[#121A17] border border-[#26332D] p-3 text-xs">
                    <div>
                      <dt className="text-[#8D9A92]">Custo total</dt>
                      <dd className="mt-0.5 font-semibold text-[#F1F5F2] tabular-nums">
                        {formatCurrency(sim.totalCost, currency)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#8D9A92]">Preço analisado</dt>
                      <dd className="mt-0.5 font-semibold text-[#F1F5F2] tabular-nums">
                        {formatCurrency(sim.analyzedPrice, currency)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#8D9A92]">Lucro estimado</dt>
                      <dd className={`mt-0.5 font-semibold tabular-nums ${profitColor}`}>
                        {formatCurrency(sim.estimatedProfit, currency)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#8D9A92]">Margem</dt>
                      <dd className="mt-0.5 font-semibold text-[#F1F5F2] tabular-nums">
                        {formatPercent(sim.marginPercent)}
                      </dd>
                    </div>
                  </dl>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Details Modal */}
      <Dialog
        open={!!detailSim}
        onClose={() => setDetailSim(null)}
        title={detailSim?.productName ?? 'Detalhes da simulação'}
        description={
          detailSim
            ? `${TYPE_LABEL[detailSim.type]} · ${formatDateTimePT(detailSim.createdAt)}`
            : undefined
        }
      >
        {detailSim && (
          <div className="space-y-4">
            <div className="rounded-xl bg-[#121A17] border border-[#26332D] p-4 space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-[#8D9A92]">Custo total unitário</span>
                <span className="font-medium tabular-nums">
                  {formatCurrency(detailSim.totalCost, currency)}
                </span>
              </div>
              {detailSim.originalPrice !== undefined && (
                <div className="flex justify-between">
                  <span className="text-[#8D9A92]">Preço original</span>
                  <span className="font-medium tabular-nums">
                    {formatCurrency(detailSim.originalPrice, currency)}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#8D9A92]">Preço analisado</span>
                <span className="font-semibold text-[#28C98A] tabular-nums">
                  {formatCurrency(detailSim.analyzedPrice, currency)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8D9A92]">Lucro estimado</span>
                <span
                  className={`font-semibold tabular-nums ${
                    detailSim.status === 'profit'
                      ? 'text-[#45D99D]'
                      : detailSim.status === 'loss'
                        ? 'text-[#F06D70]'
                        : 'text-[#F1F5F2]'
                  }`}
                >
                  {formatCurrency(detailSim.estimatedProfit, currency)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8D9A92]">Margem</span>
                <span className="font-medium tabular-nums">
                  {formatPercent(detailSim.marginPercent)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8D9A92]">Markup</span>
                <span className="font-medium tabular-nums">
                  {formatPercent(detailSim.markupPercent)}
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <Button
                className="flex-1"
                onClick={() => {
                  const target = detailSim;
                  setDetailSim(null);
                  onOpenInCalculator(target);
                }}
              >
                <Calculator className="h-4 w-4" />
                Abrir na calculadora
              </Button>
              <Button variant="outline" onClick={() => setDetailSim(null)}>
                Fechar
              </Button>
            </div>
          </div>
        )}
      </Dialog>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
        title="Eliminar simulação"
        message={
          deleteTarget
            ? `Queres eliminar este registo de "${deleteTarget.productName}" do histórico?`
            : ''
        }
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
        destructive
      />
    </div>
  );
}
