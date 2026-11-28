import type { AppSettings, BackupPayload, Product, SimulationRecord } from '../types';
import { mergeBackupData, validateBackupPayload } from './backup';

const DB_NAME = 'lucro-certo-db';
const DB_VERSION = 1;

const STORES = {
  PRODUCTS: 'products',
  SIMULATIONS: 'simulations',
  SETTINGS: 'settings',
} as const;

const DEFAULT_SETTINGS: AppSettings = {
  id: 'preferences',
  currency: 'AOA',
  updatedAt: new Date().toISOString(),
};

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB não está disponível neste navegador.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORES.PRODUCTS)) {
        const productStore = db.createObjectStore(STORES.PRODUCTS, { keyPath: 'id' });
        productStore.createIndex('updatedAt', 'updatedAt', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.SIMULATIONS)) {
        const simStore = db.createObjectStore(STORES.SIMULATIONS, { keyPath: 'id' });
        simStore.createIndex('createdAt', 'createdAt', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.SETTINGS)) {
        db.createObjectStore(STORES.SETTINGS, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error('Erro ao abrir o armazenamento local.'));
  });
}

function runTransaction<T>(
  storeName: string,
  mode: IDBTransactionMode,
  executor: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return openDatabase().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const req = executor(store);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error ?? new Error('Erro na operação de armazenamento.'));
        tx.oncomplete = () => db.close();
        tx.onerror = () => {
          db.close();
          reject(tx.error ?? new Error('Falha na transação de armazenamento.'));
        };
      })
  );
}

export async function getAllProducts(): Promise<Product[]> {
  const items = await runTransaction<Product[]>(STORES.PRODUCTS, 'readonly', (s) => s.getAll());
  return items.sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
}

export async function saveProductRecord(product: Product): Promise<void> {
  await runTransaction(STORES.PRODUCTS, 'readwrite', (s) => s.put(product));
}

export async function deleteProductRecord(id: string): Promise<void> {
  await runTransaction(STORES.PRODUCTS, 'readwrite', (s) => s.delete(id));
}

export async function getAllSimulations(): Promise<SimulationRecord[]> {
  const items = await runTransaction<SimulationRecord[]>(STORES.SIMULATIONS, 'readonly', (s) =>
    s.getAll()
  );
  return items.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function saveSimulationRecord(simulation: SimulationRecord): Promise<void> {
  await runTransaction(STORES.SIMULATIONS, 'readwrite', (s) => s.put(simulation));
}

export async function deleteSimulationRecord(id: string): Promise<void> {
  await runTransaction(STORES.SIMULATIONS, 'readwrite', (s) => s.delete(id));
}

export async function getSettings(): Promise<AppSettings> {
  const result = await runTransaction<AppSettings | undefined>(STORES.SETTINGS, 'readonly', (s) =>
    s.get('preferences')
  );
  return result ?? { ...DEFAULT_SETTINGS, updatedAt: new Date().toISOString() };
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await runTransaction(STORES.SETTINGS, 'readwrite', (s) => s.put(settings));
}

export async function exportAllData(): Promise<BackupPayload> {
  const [products, simulations, settings] = await Promise.all([
    getAllProducts(),
    getAllSimulations(),
    getSettings(),
  ]);

  return {
    app: 'LUCRO CERTO',
    version: '1.0.0',
    exportedAt: new Date().toISOString(),
    settings,
    products,
    simulations,
  };
}

export async function clearAllData(): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORES.PRODUCTS, STORES.SIMULATIONS, STORES.SETTINGS], 'readwrite');
    tx.objectStore(STORES.PRODUCTS).clear();
    tx.objectStore(STORES.SIMULATIONS).clear();
    tx.objectStore(STORES.SETTINGS).put({
      ...DEFAULT_SETTINGS,
      updatedAt: new Date().toISOString(),
    });
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Erro ao limpar dados locais.'));
    };
  });
}

export async function importBackupData(
  rawJson: unknown,
  strategy: 'merge' | 'replace'
): Promise<{ productsCount: number; simulationsCount: number }> {
  const validation = validateBackupPayload(rawJson);
  if (!validation.valid || !validation.payload) {
    throw new Error(validation.error ?? 'Backup inválido.');
  }

  const incoming = validation.payload;

  if (strategy === 'merge') {
    const [existingProducts, existingSimulations] = await Promise.all([
      getAllProducts(),
      getAllSimulations(),
    ]);
    const merged = mergeBackupData(
      { products: existingProducts, simulations: existingSimulations },
      incoming
    );
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([STORES.PRODUCTS, STORES.SIMULATIONS], 'readwrite');
      const pStore = tx.objectStore(STORES.PRODUCTS);
      const sStore = tx.objectStore(STORES.SIMULATIONS);
      for (const p of merged.products) pStore.put(p);
      for (const s of merged.simulations) sStore.put(s);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error ?? new Error('Erro ao importar backup.'));
      };
    });
    return {
      productsCount: incoming.products.length,
      simulationsCount: incoming.simulations.length,
    };
  }

  // Explicit replace requested by user after confirmation
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORES.PRODUCTS, STORES.SIMULATIONS, STORES.SETTINGS], 'readwrite');
    const pStore = tx.objectStore(STORES.PRODUCTS);
    const sStore = tx.objectStore(STORES.SIMULATIONS);
    const stStore = tx.objectStore(STORES.SETTINGS);

    pStore.clear();
    sStore.clear();

    for (const p of incoming.products) pStore.put(p);
    for (const s of incoming.simulations) sStore.put(s);
    stStore.put(incoming.settings);

    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Erro ao substituir dados do backup.'));
    };
  });

  return {
    productsCount: incoming.products.length,
    simulationsCount: incoming.simulations.length,
  };
}
