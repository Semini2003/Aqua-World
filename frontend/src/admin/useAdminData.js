import { useCallback, useEffect, useState } from 'react';

// Loads data from an admin endpoint when the tab opens.
// reload() fetches it again; setData() lets a tab update one row in place.
export default function useAdminData(api, path) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await api(path));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [api, path]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, setData, loading, error, reload };
}
