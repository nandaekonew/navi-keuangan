'use client';

import { useEffect } from 'react';
import { useNaviStore } from '@/lib/store/useNaviStore';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';

export function RealtimeSync() {
  const { syncWithSupabase, resetMonthlyBillsIfNeeded } = useNaviStore();

  useEffect(() => {
    let syncDebounceTimer: number | null = null;

    const scheduleSync = (delayMs = 300) => {
      if (syncDebounceTimer !== null) {
        window.clearTimeout(syncDebounceTimer);
      }
      syncDebounceTimer = window.setTimeout(() => {
        syncDebounceTimer = null;
        syncWithSupabase();
      }, delayMs);
    };

    // 1. Cek reset tagihan rutin bulanan setiap tanggal 1 & sinkron saat aplikasi dibuka
    resetMonthlyBillsIfNeeded();
    syncWithSupabase();

    // 2. Cek otomatis saat tab/aplikasi kembali aktif (misal berganti hari ke tanggal 1)
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        resetMonthlyBillsIfNeeded();
        scheduleSync(350);
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    // 3. Interval periodik setiap 1 menit jika aplikasi dibiarkan terbuka melewati pergantian bulan
    const intervalId = window.setInterval(() => {
      resetMonthlyBillsIfNeeded();
    }, 60 * 1000);

    // 4. Pasang pendengar Realtime Supabase (WebSocket)
    let supabaseChannel: ReturnType<ReturnType<typeof createClient>['channel']> | null = null;
    let supabaseClient: ReturnType<typeof createClient> | null = null;

    if (isSupabaseConfigured()) {
      supabaseClient = createClient();
      supabaseChannel = supabaseClient
        .channel('navi-realtime-channel')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public' },
          (payload) => {
            console.log('Realtime change detected:', payload);
            scheduleSync(250);
          }
        )
        .subscribe();
    }

    return () => {
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.clearInterval(intervalId);
      if (syncDebounceTimer !== null) {
        window.clearTimeout(syncDebounceTimer);
      }
      if (supabaseClient && supabaseChannel) {
        supabaseClient.removeChannel(supabaseChannel);
      }
    };
  }, [syncWithSupabase, resetMonthlyBillsIfNeeded]);

  return null;
}
