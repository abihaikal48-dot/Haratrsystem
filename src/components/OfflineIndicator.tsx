import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white border border-slate-700 shadow-xl flex items-center gap-2.5 text-xs font-medium max-w-[calc(100vw-2rem)]"
    >
      <WifiOff size={15} className="text-amber-400 shrink-0" />
      <span>Anda sedang offline — perubahan akan disinkronkan saat koneksi kembali.</span>
    </div>
  );
};
