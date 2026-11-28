import * as React from 'react';
import { Calculator, Clock, Home, Package, Settings, WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { cn } from '../../lib/utils';
import type { TabId } from '../../types';
import { BrandMark } from '../BrandMark';
import { PWAInstallButton } from '../PWAInstallButton';

interface AppShellProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: TabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'home', label: 'Início', icon: Home },
  { id: 'calculate', label: 'Calcular', icon: Calculator },
  { id: 'products', label: 'Produtos', icon: Package },
  { id: 'history', label: 'Histórico', icon: Clock },
  { id: 'settings', label: 'Definições', icon: Settings },
];

export function AppShell({ activeTab, onTabChange, children }: AppShellProps) {
  const isOnline = useOnlineStatus();

  return (
    <div className="min-h-screen bg-[#0B0F0E] text-[#F1F5F2] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-[#121A17] border-r border-[#26332D] z-30">
        <div className="p-6 border-b border-[#26332D]">
          <div className="flex items-center gap-3">
            <BrandMark />
            <div className="min-w-0">
              <span className="block text-base font-bold tracking-tight text-[#F1F5F2] whitespace-nowrap">
                LUCRO CERTO
              </span>
              <span className="block text-xs text-[#8D9A92] leading-tight mt-0.5">
                Sabe quanto ganhas antes de vender.
              </span>
            </div>
          </div>
        </div>

        <nav aria-label="Navegação principal" className="flex-1 p-4 space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'w-full min-h-[46px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#28C98A]',
                  active
                    ? 'bg-[#18221E] text-[#28C98A] border border-[#26332D]'
                    : 'text-[#8D9A92] hover:text-[#F1F5F2] hover:bg-[#18221E]/60 border border-transparent'
                )}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span className="whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#26332D] space-y-3">
          {!isOnline && (
            <div className="flex items-center gap-2 rounded-xl bg-[#18221E] border border-[#26332D] px-3 py-2 text-xs text-[#8D9A92]">
              <WifiOff className="h-4 w-4 text-[#F06D70] shrink-0" />
              <span>Modo offline ativo</span>
            </div>
          )}
          <PWAInstallButton compact />
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Mobile Top Bar (non-sticky so mobile viewport remains uncluttered) */}
        <header className="lg:hidden flex items-center justify-between gap-3 px-4 pt-4 pb-2 pt-safe">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandMark size="sm" />
            <span className="text-base font-bold tracking-tight text-[#F1F5F2] whitespace-nowrap">
              LUCRO CERTO
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {!isOnline && (
              <span className="inline-flex items-center gap-1.5 text-xs text-[#8D9A92]">
                <WifiOff className="h-3.5 w-3.5 text-[#F06D70]" />
                Offline
              </span>
            )}
            <PWAInstallButton compact />
          </div>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-3 sm:pt-6 pb-24 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation (5 sections) */}
      <nav
        aria-label="Navegação móvel"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#121A17]/95 backdrop-blur-md border-t border-[#26332D] pb-safe"
      >
        <div className="grid grid-cols-5 h-16 max-w-lg mx-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex flex-col items-center justify-center gap-1 min-h-[44px] px-1 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#28C98A]',
                  active ? 'text-[#28C98A]' : 'text-[#8D9A92] hover:text-[#F1F5F2]'
                )}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span className="text-[11px] font-medium leading-none whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
