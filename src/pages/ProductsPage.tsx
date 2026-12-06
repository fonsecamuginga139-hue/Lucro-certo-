import { useMemo, useState } from 'react';
import { Calculator, Copy, Eye, Package, Plus, Search, Trash2 } from 'lucide-react';
import { formatDateTimePT, formatShortDatePT, generateId } from '../lib/utils';
import { formatCurrency, formatPercent, roundCurrency } from '../math/pricing';
import type { CurrencyCode, Product } from '../types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Dialog } from '../components/ui/dialog';
import { Input } from '../components/ui/input';

interface ProductsPageProps {
  currency: CurrencyCode;
  products: Product[];
  onCreateNew: () => void;
  onOpenInCalculator: (product: Product) => void;
  onDuplicateProduct: (product: Product) => Promise<void>;
  onDeleteProduct: (id: string) => Promise<void>;
  onFeedback: (type: 'success' | 'error', text: string) => void;
}

export function ProductsPage({
  currency,
  products,
  onCreateNew,
  onOpenInCalculator,
  onDuplicateProduct,
  onDeleteProduct,
  onFeedback,
}: ProductsPageProps) {
  const [query, setQuery] = useState('');
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) => p.name.toLowerCase().includes(q));
  }, [products, query]);

  const handleDuplicate = async (product: Product) => {
    const now = new Date().toISOString();
    const copy: Product = {
      ...product,
      id: generateId('prod'),
      name: `${product.name} (Cópia)`,
      createdAt: now,
      updatedAt: now,
    };
    try {
      await onDuplicateProduct(copy);
      onFeedback('success', `Produto "${product.name}" duplicado.`);
    } catch {
      onFeedback('error', 'Não foi possível duplicar o produto.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await onDeleteProduct(deleteTarget.id);
      if (detailProduct?.id === deleteTarget.id) {
        setDetailProduct(null);
      }
      onFeedback('success', `Produto "${deleteTarget.name}" eliminado.`);
    } catch {
      onFeedback('error', 'Erro ao eliminar o produto.');
    } finally {
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#F1F5F2]">
            Meus Produtos
          </h1>
          <p className="text-sm text-[#8D9A92]">
            {products.length} {products.length === 1 ? 'produto guardado' : 'produtos guardados'}{' '}
            para consulta e atualização rápida.
          </p>
        </div>

        <Button onClick={onCreateNew} className="w-full sm:w-auto">
          <Plus className="h-4 w-4" />
          Novo produto
        </Button>
      </div>

      {products.length > 0 && (
        <div className="relative">
          <Search
            className="h-4 w-4 text-[#8D9A92] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <Input
            aria-label="Pesquisar produtos"
            placeholder="Pesquisar produto por nome..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      )}

      {products.length === 0 ? (
        <Card className="bg-[#121A17]">
          <CardContent className="p-8 text-center max-w-md mx-auto space-y-4">
            <div className="mx-auto h-12 w-12 rounded-2xl bg-[#18221E] border border-[#26332D] flex items-center justify-center">
              <Package className="h-6 w-6 text-[#28C98A]" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-base font-semibold text-[#F1F5F2]">
                Nenhum produto guardado
              </h2>
              <p className="text-sm text-[#8D9A92]">
                Calcula o preço de um artigo e toca em &ldquo;Guardar produto&rdquo; para o teres
                sempre disponível.
              </p>
            </div>
            <Button onClick={onCreateNew}>
              <Plus className="h-4 w-4" />
              Criar primeiro produto
            </Button>
          </CardContent>
        </Card>
      ) : filteredProducts.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-[#8D9A92]">
            Nenhum produto encontrado para &ldquo;{query}&rdquo;.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredProducts.map((product) => {
            const estimatedProfit = roundCurrency(product.recommendedPrice - product.totalCost);
            const profitPositive = estimatedProfit > 0.005;
            const profitNegative = estimatedProfit < -0.005;

            return (
              <Card key={product.id}>
                <CardContent className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="text-base font-semibold text-[#F1F5F2] truncate">
                        {product.name}
                      </h2>
                      <p className="text-xs text-[#8D9A92] mt-0.5 truncate">
                        Atualizado em {formatShortDatePT(product.updatedAt)}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="block text-base font-bold text-[#28C98A] tabular-nums">
                        {formatCurrency(product.recommendedPrice, currency)}
                      </span>
                      <span className="block text-[11px] text-[#8D9A92]">Preço de venda</span>
                    </div>
                  </div>

                  <dl className="grid grid-cols-3 gap-2.5 rounded-xl bg-[#121A17] border border-[#26332D] p-3 text-xs">
                    <div>
                      <dt className="text-[#8D9A92]">Custo total</dt>
                      <dd className="mt-0.5 font-semibold text-[#F1F5F2] tabular-nums">
                        {formatCurrency(product.totalCost, currency)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#8D9A92]">Lucro est.</dt>
                      <dd
                        className={`mt-0.5 font-semibold tabular-nums ${
                          profitPositive
                            ? 'text-[#45D99D]'
                            : profitNegative
                              ? 'text-[#F06D70]'
                              : 'text-[#F1F5F2]'
                        }`}
                      >
                        {formatCurrency(estimatedProfit, currency)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#8D9A92]">Margem</dt>
                      <dd className="mt-0.5 font-semibold text-[#F1F5F2] tabular-nums">
                        {formatPercent(product.desiredMargin)}
                      </dd>
                    </div>
                  </dl>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => onOpenInCalculator(product)}
                      className="flex-1"
                    >
                      <Calculator className="h-4 w-4" />
                      Editar na calculadora
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => setDetailProduct(product)}
                      aria-label={`Consultar detalhes de ${product.name}`}
                      title="Consultar detalhes"
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => void handleDuplicate(product)}
                      aria-label={`Duplicar ${product.name}`}
                      title="Duplicar produto"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="danger"
                      size="icon"
                      onClick={() => setDeleteTarget(product)}
                      aria-label={`Eliminar ${product.name}`}
                      title="Eliminar produto"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Product Details Modal */}
      <Dialog
        open={!!detailProduct}
        onClose={() => setDetailProduct(null)}
        title={detailProduct?.name ?? 'Detalhes do produto'}
        description={
          detailProduct
            ? `Criado em ${formatDateTimePT(detailProduct.createdAt)}`
            : undefined
        }
      >
        {detailProduct && (
          <div className="space-y-4">
            <div className="rounded-xl bg-[#121A17] border border-[#26332D] p-4 space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-[#8D9A92]">Custo do produto / produção</span>
                <span className="font-medium tabular-nums">
                  {formatCurrency(detailProduct.costs.purchaseCost, currency)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8D9A92]">Transporte</span>
                <span className="font-medium tabular-nums">
                  {formatCurrency(detailProduct.costs.transport, currency)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8D9A92]">Embalagem</span>
                <span className="font-medium tabular-nums">
                  {formatCurrency(detailProduct.costs.packaging, currency)}
                </span>
              </div>
              {detailProduct.costs.customExpenses?.map((exp) => (
                <div key={exp.id} className="flex justify-between">
                  <span className="text-[#8D9A92]">{exp.name || 'Despesa extra'}</span>
                  <span className="font-medium tabular-nums">
                    {formatCurrency(exp.amount, currency)}
                  </span>
                </div>
              ))}
              {(detailProduct.costs.commissions ?? 0) > 0 && (
                <div className="flex justify-between">
                  <span className="text-[#8D9A92]">Comissões</span>
                  <span className="font-medium tabular-nums">
                    {formatCurrency(detailProduct.costs.commissions ?? 0, currency)}
                  </span>
                </div>
              )}
              {(detailProduct.costs.otherVariable ?? 0) > 0 && (
                <div className="flex justify-between">
                  <span className="text-[#8D9A92]">Outras despesas</span>
                  <span className="font-medium tabular-nums">
                    {formatCurrency(detailProduct.costs.otherVariable ?? 0, currency)}
                  </span>
                </div>
              )}
              {(detailProduct.costs.fixedPerUnit ?? 0) > 0 && (
                <div className="flex justify-between">
                  <span className="text-[#8D9A92]">Despesas fixas</span>
                  <span className="font-medium tabular-nums">
                    {formatCurrency(detailProduct.costs.fixedPerUnit ?? 0, currency)}
                  </span>
                </div>
              )}
              <div className="pt-2 border-t border-[#26332D] flex justify-between font-semibold">
                <span>Custo total</span>
                <span className="tabular-nums">
                  {formatCurrency(detailProduct.totalCost, currency)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-[#121A17] border border-[#26332D] p-3">
                <span className="text-xs text-[#8D9A92]">Preço de venda</span>
                <p className="mt-1 font-bold text-[#28C98A] tabular-nums">
                  {formatCurrency(detailProduct.recommendedPrice, currency)}
                </p>
              </div>
              <div className="rounded-xl bg-[#121A17] border border-[#26332D] p-3">
                <span className="text-xs text-[#8D9A92]">Lucro / Margem</span>
                <p className="mt-1 font-semibold text-[#F1F5F2] tabular-nums">
                  {formatCurrency(
                    roundCurrency(detailProduct.recommendedPrice - detailProduct.totalCost),
                    currency
                  )}{' '}
                  · {formatPercent(detailProduct.desiredMargin)}
                </p>
              </div>
            </div>

            <p className="text-xs text-[#8D9A92]">
              Última atualização: {formatDateTimePT(detailProduct.updatedAt)}
            </p>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <Button
                className="flex-1"
                onClick={() => {
                  const target = detailProduct;
                  setDetailProduct(null);
                  onOpenInCalculator(target);
                }}
              >
                <Calculator className="h-4 w-4" />
                Abrir na calculadora
              </Button>
              <Button variant="outline" onClick={() => setDetailProduct(null)}>
                Fechar
              </Button>
            </div>
          </div>
        )}
      </Dialog>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
        title="Eliminar produto"
        message={
          deleteTarget
            ? `Tens a certeza que queres eliminar "${deleteTarget.name}"? Esta ação não pode ser anulada.`
            : ''
        }
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
        destructive
      />
    </div>
  );
}
