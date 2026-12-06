import { useCallback, useEffect, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';
import { useAppData } from './hooks/useAppData';
import type { Product, SimulationRecord, TabId } from './types';
import { FeedbackToast, type ToastMessage } from './components/FeedbackToast';
import { AppShell } from './components/layout/AppShell';
import { CalculatorPage, type CalculatorDraft } from './pages/CalculatorPage';
import { HistoryPage } from './pages/HistoryPage';
import { HomePage } from './pages/HomePage';
import { ProductsPage } from './pages/ProductsPage';
import { SettingsPage } from './pages/SettingsPage';

export default function App() {
  const {
    products,
    simulations,
    settings,
    isLoading,
    error,
    upsertProduct,
    removeProduct,
    addSimulation,
    removeSimulation,
    updateCurrency,
    exportBackup,
    importBackup,
    resetAllData,
  } = useAppData();

  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [calculatorDraft, setCalculatorDraft] = useState<CalculatorDraft | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    registerSW({ immediate: true });
  }, []);

  const showFeedback = useCallback((type: 'success' | 'error', text: string) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), type, text });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3600);
  }, []);

  const handleNavigate = (tab: TabId) => {
    setActiveTab(tab);
  };

  const handleOpenProductInCalculator = (product: Product) => {
    setCalculatorDraft({
      editingProductId: product.id,
      productName: product.name,
      costs: product.costs,
      mode: 'recommended',
      desiredMargin: product.desiredMargin,
      sellingPrice: product.recommendedPrice,
    });
    setActiveTab('calculate');
  };

  const handleOpenSimulationInCalculator = (sim: SimulationRecord) => {
    const linkedProduct = sim.productId
      ? products.find((p) => p.id === sim.productId)
      : undefined;

    const mode = sim.type === 'discount' ? 'analyze' : sim.type;

    setCalculatorDraft({
      editingProductId: linkedProduct?.id,
      productName: sim.productName,
      costs: linkedProduct?.costs ?? {
        purchaseCost: sim.totalCost,
        transport: 0,
        packaging: 0,
      },
      mode,
      desiredMargin:
        mode === 'recommended'
          ? Math.max(0, Math.min(90, Math.round(sim.marginPercent)))
          : 20,
      sellingPrice: sim.analyzedPrice,
    });
    setActiveTab('calculate');
  };

  const handleCreateNewProduct = () => {
    setCalculatorDraft(null);
    setActiveTab('calculate');
  };

  return (
    <AppShell activeTab={activeTab} onTabChange={handleNavigate}>
      {error && (
        <div
          role="alert"
          className="mb-4 rounded-xl bg-[#F06D70]/10 border border-[#F06D70]/40 p-4 text-sm text-[#F06D70]"
        >
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="space-y-4 py-6" aria-busy="true" aria-label="A carregar dados locais">
          <div className="h-28 rounded-2xl bg-[#121A17] border border-[#26332D] animate-pulse" />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="h-24 rounded-2xl bg-[#18221E] border border-[#26332D] animate-pulse" />
            <div className="h-24 rounded-2xl bg-[#18221E] border border-[#26332D] animate-pulse" />
            <div className="h-24 rounded-2xl bg-[#18221E] border border-[#26332D] animate-pulse" />
          </div>
        </div>
      ) : (
        <>
          {activeTab === 'home' && (
            <HomePage
              currency={settings.currency}
              products={products}
              simulations={simulations}
              onNavigate={handleNavigate}
              onOpenSimulationInCalculator={handleOpenSimulationInCalculator}
            />
          )}

          {activeTab === 'calculate' && (
            <CalculatorPage
              currency={settings.currency}
              products={products}
              draft={calculatorDraft}
              onClearDraft={() => setCalculatorDraft(null)}
              onSaveProduct={upsertProduct}
              onSaveSimulation={addSimulation}
              onFeedback={showFeedback}
            />
          )}

          {activeTab === 'products' && (
            <ProductsPage
              currency={settings.currency}
              products={products}
              onCreateNew={handleCreateNewProduct}
              onOpenInCalculator={handleOpenProductInCalculator}
              onDuplicateProduct={upsertProduct}
              onDeleteProduct={removeProduct}
              onFeedback={showFeedback}
            />
          )}

          {activeTab === 'history' && (
            <HistoryPage
              currency={settings.currency}
              simulations={simulations}
              onOpenInCalculator={handleOpenSimulationInCalculator}
              onDeleteSimulation={removeSimulation}
              onFeedback={showFeedback}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsPage
              currency={settings.currency}
              productsCount={products.length}
              simulationsCount={simulations.length}
              onChangeCurrency={updateCurrency}
              onExportBackup={exportBackup}
              onImportBackup={importBackup}
              onClearAllData={resetAllData}
              onFeedback={showFeedback}
            />
          )}
        </>
      )}

      <FeedbackToast toast={toast} />
    </AppShell>
  );
}
