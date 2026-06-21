import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';

/**
 * Generic hook for fetching data from Supabase with optional realtime subscription.
 */
export function useSupabaseQuery(table, options = {}) {
  const {
    select = '*',
    filters = [],
    orderBy = 'created_at',
    ascending = false,
    limit,
    realtime = false,
    enabled = true,
  } = options;

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = useCallback(async () => {
    if (!enabled) return;
    try {
      setLoading(true);
      let query = supabase.from(table).select(select);

      for (const f of filters) {
        query = query.filter(f.column, f.operator, f.value);
      }

      if (orderBy) {
        query = query.order(orderBy, { ascending });
      }

      if (limit) {
        query = query.limit(limit);
      }

      const { data: result, error: err } = await query;
      if (err) throw err;
      setData(result || []);
      setError(null);
    } catch (err) {
      console.error(`[useSupabaseQuery] Error fetching ${table}:`, err);
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [table, select, JSON.stringify(filters), orderBy, ascending, limit, enabled]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Realtime subscription
  useEffect(() => {
    if (!realtime || !enabled) return;

    const channel = supabase
      .channel(`realtime-${table}`)
      .on('postgres_changes', { event: '*', schema: 'public', table }, () => {
        fetchData();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [table, realtime, fetchData, enabled]);

  return { data, loading, error, refetch: fetchData };
}
