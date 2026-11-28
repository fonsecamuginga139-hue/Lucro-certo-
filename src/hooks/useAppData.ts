import { useCallback, useEffect, useState } from 'react';
import {
  clearAllData,
  deleteProductRecord,
  deleteSimulationRecord,
  exportAllData,
  getAllProducts,
  getAllSimulations,
  getSettings,
  importBackupData,
  saveProductRecord,
  saveSettings,
  saveSimulationRecord,
} from '../storage/indexedDb';
import type { AppSettings, CurrencyCode, Product, SimulationRecord } from '../types';

export function useAppData() {
  const [products, setProducts] = useState<Product[]>([]);
  const [simulations, setSimulations] = useState<SimulationRecord[]>([]);
  const [settings, setSettings] = useState<AppSettings>({
    id: 'preferences',
    currency: 'AOA',
    updatedAt: new Date().toISOString(),
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const [loadedProducts, loadedSimulations, loadedSettings] = await Promise.all([
        getAllProducts(),
        getAllSimulations(),
        getSettings(),
      ]);
      setProducts(loadedProducts);
      setSimulations(loadedSimulations);
      setSettings(loadedSettings);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar os dados locais.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const upsertProduct = useCallback(async (product: Product) => {
    await saveProductRecord(product);
    setProducts((prev) => {
      const filtered = prev.filter((item) => item.id !== product.id);
      return [product, ...filtered].sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
    });
  }, []);

  const removeProduct = useCallback(async (id: string) => {
    await deleteProductRecord(id);
    setProducts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const addSimulation = useCallback(async (simulation: SimulationRecord) => {
    await saveSimulationRecord(simulation);
    setSimulations((prev) => [simulation, ...prev]);
  }, []);

  const removeSimulation = useCallback(async (id: string) => {
    await deleteSimulationRecord(id);
    setSimulations((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const updateCurrency = useCallback(async (currency: CurrencyCode) => {
    const next: AppSettings = {
      id: 'preferences',
      currency,
      updatedAt: new Date().toISOString(),
    };
    await saveSettings(next);
    setSettings(next);
  }, []);

  const exportBackup = useCallback(async () => {
    return exportAllData();
  }, []);

  const importBackup = useCallback(
    async (rawJson: unknown, strategy: 'merge' | 'replace') => {
      const result = await importBackupData(rawJson, strategy);
      await loadAll();
      return result;
    },
    [loadAll]
  );

  const resetAllData = useCallback(async () => {
    await clearAllData();
    await loadAll();
  }, [loadAll]);

  return {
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
    reload: loadAll,
  };
}
