import { useState, useEffect, useCallback } from 'react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

/**
 * Custom hook to fetch data from Go Backend API.
 * 
 * @param {string} endpoint - The API endpoint (e.g. '/api/sessions')
 * @param {object} options - Options including pollInterval for automatic background refresh.
 */
export function useApiQuery(endpoint, options = {}) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = useCallback(async (isBackground = false) => {
    try {
      if (!isBackground) setLoading(true);
      const token = localStorage.getItem('access_token');
      const headers = {
        'Accept': 'application/json',
      };
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch(`${API_BASE_URL}${endpoint}`, { headers });
      if (res.status === 401) {
        localStorage.removeItem('access_token');
        window.location.href = '/login';
        return;
      }
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const json = await res.json();
      setData(json);
      setError(null);
    } catch (err) {
      setError(err);
    } finally {
      if (!isBackground) setLoading(false);
    }
  }, [endpoint]);

  useEffect(() => {
    fetchData();

    // Setup polling if pollInterval is provided (e.g., 5000 for 5 seconds)
    let interval;
    if (options.pollInterval) {
        interval = setInterval(() => {
            fetchData(true); // true means it's a background fetch
        }, options.pollInterval);
    } else if (options.realtimeTable) {
        // Fallback for legacy realtimeTable prop
        interval = setInterval(() => {
            fetchData(true);
        }, 5000);
    }

    return () => {
        if (interval) clearInterval(interval);
    };
  }, [fetchData, options.pollInterval, options.realtimeTable]);

  return { data, loading, error, refetch: fetchData };
}

export async function apiFetch(endpoint, options = {}) {
  const token = localStorage.getItem('access_token');
  const headers = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    ...options.headers,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });
  
  if (res.status === 401) {
    localStorage.removeItem('access_token');
    window.location.href = '/login';
    throw new Error('Unauthorized');
  }
  
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API Error: ${res.status} ${text}`);
  }
  
  // Return JSON if present
  try {
    return await res.json();
  } catch (e) {
    return null;
  }
}
