import { useState } from 'react';
import { Download, Share, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { Button } from './ui/button';
import { Dialog } from './ui/dialog';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return compact ? null : (
      <div className="flex items-center gap-2.5 rounded-xl bg-[#121A17] border border-[#26332D] px-4 py-3 text-sm text-[#45D99D]">
        <Smartphone className="h-4 w-4 shrink-0" />
        <span>Aplicação instalada neste dispositivo.</span>
      </div>
    );
  }

  if (isInstallable) {
    return (
      <Button
        onClick={() => void install()}
        variant={compact ? 'outline' : 'primary'}
        size={compact ? 'sm' : 'md'}
        className={compact ? 'text-xs' : 'w-full sm:w-auto'}
      >
        <Download className="h-4 w-4" />
        Instalar aplicação
      </Button>
    );
  }

  if (isIOS) {
    return (
      <>
        <Button
          onClick={() => setShowIOSGuide(true)}
          variant="outline"
          size={compact ? 'sm' : 'md'}
          className={compact ? 'text-xs' : 'w-full sm:w-auto'}
        >
          <Share className="h-4 w-4" />
          Instalar no iPhone
        </Button>

        <Dialog
          open={showIOSGuide}
          onClose={() => setShowIOSGuide(false)}
          title="Adicionar ao ecrã inicial"
          description="Instala o LUCRO CERTO no teu iPhone ou iPad para usar sem internet."
        >
          <ol className="space-y-3 text-sm text-[#F1F5F2]">
            <li className="flex items-start gap-3 rounded-xl bg-[#121A17] border border-[#26332D] p-3.5">
              <span className="font-semibold text-[#28C98A] tabular-nums">1.</span>
              <span>
                Toca no botão <strong>Partilhar</strong> na barra inferior do Safari.
              </span>
            </li>
            <li className="flex items-start gap-3 rounded-xl bg-[#121A17] border border-[#26332D] p-3.5">
              <span className="font-semibold text-[#28C98A] tabular-nums">2.</span>
              <span>
                Desliza para baixo e seleciona <strong>Adicionar ao ecrã principal</strong>.
              </span>
            </li>
            <li className="flex items-start gap-3 rounded-xl bg-[#121A17] border border-[#26332D] p-3.5">
              <span className="font-semibold text-[#28C98A] tabular-nums">3.</span>
              <span>
                Toca em <strong>Adicionar</strong> no canto superior direito.
              </span>
            </li>
          </ol>
          <div className="mt-5">
            <Button onClick={() => setShowIOSGuide(false)} className="w-full">
              Entendido
            </Button>
          </div>
        </Dialog>
      </>
    );
  }

  if (compact) return null;

  return (
    <div className="rounded-xl bg-[#121A17] border border-[#26332D] p-4 text-sm text-[#8D9A92]">
      Para instalar manualmente, abre o menu do navegador e seleciona{' '}
      <strong className="text-[#F1F5F2]">Instalar aplicação</strong> ou{' '}
      <strong className="text-[#F1F5F2]">Adicionar ao ecrã inicial</strong>.
    </div>
  );
}
