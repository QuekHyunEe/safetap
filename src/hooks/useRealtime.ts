import { useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';

/**
 * Generic Supabase Realtime listener hook for binding table events to UI state updates.
 */
export function useRealtime(
  table: string,
  filter: string | null,
  callback: (payload: any) => void
) {
  const callbackRef = useRef(callback);
  callbackRef.current = callback;

  useEffect(() => {
    if (!filter) return;

    // Create unique channel subscription with clean filter bounds (e.g. family_id=eq.uuid)
    const channel = supabase
      .channel(`realtime:${table}:${filter}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table,
          filter,
        },
        (payload) => {
          callbackRef.current(payload);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [table, filter]);
}
