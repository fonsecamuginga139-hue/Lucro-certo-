import { useRef, useState } from 'react';
import { Download, HardDrive, Trash2, Upload, Wifi, WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { CURRENCIES } from '../math/pricing';
import { validateBackupPayload } from '../storage/backup';
import type { BackupPayload, CurrencyCode } from '../types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Dialog } from '../components/ui/dialog';
import { Label } from '../components/ui/label';

interface SettingsPageProps {
  currency: CurrencyCode;
  productsCount: number;
  simulationsCount: number;
  onChangeCurrency: (currency: CurrencyCode) => Promise<void>;
  onExportBackup: () => Promise<BackupPayload>;
  onImportBackup: (
    rawJson: unknown,
    strategy: 'merge' | 'replace'
  ) => Promise<{ productsCount: number; simulationsCount: number }>;
  onClearAllData: () => Promise<void>;
  onFeedback: (type: 'success' | 'error', text: string) => void;
}

export function SettingsPage({
  currency,
  productsCount,
  simulationsCount,
  onChangeCurrency,
  onExportBackup,
  onImportBackup,
  onClearAllData,
  onFeedback,
}: SettingsPageProps) {
  const isOnline = useOnlineStatus();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingImport, setPendingImport] = useState<BackupPayload | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleCurrencyChange = async (next: CurrencyCode) => {
    try {
      await onChangeCurrency(next);
      onFeedback('success', `Moeda de apresentação alterada para ${CURRENCIES[next].label}.`);
    } catch {
      onFeedback('error', 'Não foi possível guardar a preferência de moeda.');
    }
  };

  const handleExport = async () => {
    try {
      setIsProcessing(true);
      const payload = await onExportBackup();
      const json = JSON.stringify(payload, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const dateStr = new Date().toISOString().slice(0, 10);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `lucro-certo-backup-${dateStr}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      onFeedback('success', 'Backup exportado com sucesso.');
    } catch {
      onFeedback('error', 'Erro ao exportar os dados.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      const check = validateBackupPayload(parsed);
      if (!check.valid || !check.payload) {
        onFeedback('error', check.error ?? 'Ficheiro de backup inválido.');
        return;
      }
      setPendingImport(check.payload);
    } catch {
      onFeedback('error', 'Não foi possível ler o ficheiro JSON selecionado.');
    }
  };

  const handleConfirmImport = async (strategy: 'merge' | 'replace') => {
    if (!pendingImport) return;
    try {
      setIsProcessing(true);
      const summary = await onImportBackup(pendingImport, strategy);
      setPendingImport(null);
      onFeedback(
        'success',
        `Importados ${summary.productsCount} produtos e ${summary.simulationsCount} simulações.`
      );
    } catch (err) {
      onFeedback(
        'error',
        err instanceof Error ? err.message : 'Erro ao importar o backup.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirmClearAll = async () => {
    try {
      setIsProcessing(true);
      await onClearAllData();
      onFeedback('success', 'Todos os dados locais foram eliminados.');
    } catch {
      onFeedback('error', 'Erro ao eliminar os dados locais.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#F1F5F2]">
          Definições
        </h1>
        <p className="text-sm text-[#8D9A92]">
          Preferências de moeda, cópias de segurança locais e instalação no dispositivo.
        </p>
      </div>

      {/* App Identity & Offline Status */}
      <Card>
        <CardHeader>
          <CardTitle>Sobre a aplicação</CardTitle>
          <CardDescription>
            LUCRO CERTO · Versão 1.0.0 · Armazenamento 100% local (IndexedDB)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="flex items-center gap-3 rounded-xl bg-[#121A17] border border-[#26332D] p-3.5">
              <HardDrive className="h-5 w-5 text-[#28C98A] shrink-0" />
              <div>
                <span className="block font-medium text-[#F1F5F2]">Dados guardados</span>
                <span className="block text-xs text-[#8D9A92] tabular-nums">
                  {productsCount} produtos · {simulationsCount} simulações
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl bg-[#121A17] border border-[#26332D] p-3.5">
              {isOnline ? (
                <Wifi className="h-5 w-5 text-[#45D99D] shrink-0" />
              ) : (
                <WifiOff className="h-5 w-5 text-[#28C98A] shrink-0" />
              )}
              <div>
                <span className="block font-medium text-[#F1F5F2]">
                  {isOnline ? 'Ligado (pronto para offline)' : 'Modo sem internet'}
                </span>
                <span className="block text-xs text-[#8D9A92]">
                  Cálculos e dados funcionam sem internet
                </span>
              </div>
            </div>
          </div>

          <PWAInstallButton />
        </CardContent>
      </Card>

      {/* Currency Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Moeda de apresentação</CardTitle>
          <CardDescription>
            A alteração de moeda atualiza o símbolo apresentado sem modificar os valores numéricos
            guardados.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <Label htmlFor="currency-select">Moeda selecionada</Label>
          <select
            id="currency-select"
            value={currency}
            onChange={(e) => void handleCurrencyChange(e.target.value as CurrencyCode)}
            className="flex min-h-[46px] w-full sm:max-w-sm rounded-xl border border-[#26332D] bg-[#121A17] px-3.5 py-2.5 text-base text-[#F1F5F2] focus-visible:outline-none focus-visible:border-[#28C98A] focus-visible:ring-2 focus-visible:ring-[#28C98A]/30"
          >
            {Object.values(CURRENCIES).map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
        </CardContent>
      </Card>

      {/* Backup Export / Import */}
      <Card>
        <CardHeader>
          <CardTitle>Cópia de segurança (Backup)</CardTitle>
          <CardDescription>
            Exporta os teus produtos e histórico num ficheiro JSON ou restaura um backup existente.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col sm:flex-row gap-3">
          <Button
            variant="secondary"
            onClick={() => void handleExport()}
            disabled={isProcessing}
            className="w-full sm:w-auto"
          >
            <Download className="h-4 w-4" />
            Exportar backup (JSON)
          </Button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void handleFileSelected(e)}
            className="hidden"
            aria-hidden="true"
          />
          <Button
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
            disabled={isProcessing}
            className="w-full sm:w-auto"
          >
            <Upload className="h-4 w-4" />
            Importar backup (JSON)
          </Button>
        </CardContent>
      </Card>

      {/* Danger Zone: Clear All Data */}
      <Card className="border-[#F06D70]/30">
        <CardHeader>
          <CardTitle className="text-[#F06D70]">Eliminar dados locais</CardTitle>
          <CardDescription>
            Remove permanentemente todos os produtos, simulações e preferências guardadas neste
            dispositivo.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            variant="danger"
            onClick={() => setShowClearConfirm(true)}
            disabled={isProcessing}
            className="w-full sm:w-auto"
          >
            <Trash2 className="h-4 w-4" />
            Eliminar todos os dados
          </Button>
        </CardContent>
      </Card>

      {/* Import Strategy Dialog (never silently wipes existing data) */}
      <Dialog
        open={!!pendingImport}
        onClose={() => setPendingImport(null)}
        title="Confirmar importação de backup"
        description="O ficheiro foi validado com sucesso. Escolhe como queres importar os dados:"
      >
        {pendingImport && (
          <div className="space-y-4">
            <div className="rounded-xl bg-[#121A17] border border-[#26332D] p-4 text-sm space-y-1">
              <p className="font-medium text-[#F1F5F2] tabular-nums">
                {pendingImport.products.length} produtos encontrados
              </p>
              <p className="text-[#8D9A92] tabular-nums">
                {pendingImport.simulations.length} registos de histórico encontrados
              </p>
            </div>

            <div className="space-y-2.5">
              <Button
                className="w-full"
                onClick={() => void handleConfirmImport('merge')}
                disabled={isProcessing}
              >
                Mesclar com dados atuais (recomendado)
              </Button>
              <Button
                variant="danger"
                className="w-full"
                onClick={() => void handleConfirmImport('replace')}
                disabled={isProcessing}
              >
                Substituir dados atuais pelo backup
              </Button>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => setPendingImport(null)}
                disabled={isProcessing}
              >
                Cancelar
              </Button>
            </div>
          </div>
        )}
      </Dialog>

      <ConfirmDialog
        open={showClearConfirm}
        onClose={() => setShowClearConfirm(false)}
        onConfirm={() => void handleConfirmClearAll()}
        title="Eliminar todos os dados?"
        message="Esta ação vai apagar todos os produtos guardados e todo o histórico de simulações deste navegador. Recomendamos exportar um backup antes de continuar."
        confirmLabel="Sim, eliminar tudo"
        cancelLabel="Cancelar"
        destructive
      />
    </div>
  );
}
