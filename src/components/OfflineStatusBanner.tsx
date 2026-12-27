import React, { useEffect, useState } from 'react';
import { WifiOff, CloudUpload, RefreshCw } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { getOfflineQueueCount, subscribeOfflineQueue } from '../lib/offlineQueue';
import { flushPendingOfflineQueue } from '../lib/serverSync';

/**
 * Menampilkan indikator ringan hanya ketika koneksi sedang offline atau masih ada
 * data yang menunggu dikirim ulang ke server (zero clutter saat kondisi normal online).
 */
export const OfflineStatusBanner: React.FC = () => {
  const isOnline = useOnlineStatus();
  const [pendingCount, setPendingCount] = useState<number>(() => getOfflineQueueCount());
  const [isFlushing, setIsFlushing] = useState(false);

  useEffect(() => {
    setPendingCount(getOfflineQueueCount());
    return subscribeOfflineQueue((count) => setPendingCount(count));
  }, []);

  if (isOnline && pendingCount === 0) return null;

  const handleFlush = async () => {
    if (isFlushing || !isOnline) return;
    setIsFlushing(true);
    try {
      await flushPendingOfflineQueue();
    } finally {
      setIsFlushing(false);
    }
  };

  return (
    <div
      className={`w-full px-4 py-2 text-xs font-medium flex flex-wrap items-center justify-between gap-2 border-b ${
        !isOnline
          ? 'bg-[#fef3c7]/80 text-[#78350f] border-[#b45309]/20'
          : 'bg-[#dbeafe]/65 text-[#1e3a8a] border-[#1d4ed8]/20'
      }`}
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center gap-2 min-w-0">
        {!isOnline ? (
          <WifiOff size={14} className="text-[#b45309] shrink-0" />
        ) : (
          <CloudUpload size={14} className="text-[#1d4ed8] shrink-0" />
        )}
        <span className="leading-snug">
          {!isOnline
            ? pendingCount > 0
              ? `Mode Offline · ${pendingCount} perubahan tersimpan aman di perangkat dan akan dikirim saat online.`
              : 'Mode Offline · Data tersimpan lokal di perangkat dan otomatis disinkronkan saat koneksi kembali.'
            : `${pendingCount} perubahan lokal menunggu pengiriman ke server.`}
        </span>
      </div>

      {isOnline && pendingCount > 0 && (
        <button
          type="button"
          onClick={handleFlush}
          disabled={isFlushing}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
        >
          <RefreshCw size={12} className={isFlushing ? 'animate-spin' : ''} />
          <span>{isFlushing ? 'Mengirim...' : 'Kirim Sekarang'}</span>
        </button>
      )}
    </div>
  );
};
