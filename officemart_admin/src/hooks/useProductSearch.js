import { useEffect, useState } from 'react';
import axios from 'axios';
import api from '../api/axiosClient.js';

export default function useProductSearch(params, reloadKey = 0) {
  const [data, setData] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const { q = '', category = '', status = '', page = 1, limit = 10 } = params;

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const query = { page, limit };
        if (q) query.q = q;
        if (category) query.category = category;
        if (status) query.status = status;

        const res = await api.get('/products', {
          params: query,
          signal: controller.signal,
        });
        setData(res.data.data);
        setTotal(res.data.total);
      } catch (err) {
        if (axios.isCancel(err) || controller.signal.aborted) return;
        setError(err.response?.data?.message || err.message || 'Có lỗi xảy ra');
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    load();
    return () => controller.abort();
  }, [q, category, status, page, limit, reloadKey]);

  return { data, total, loading, error };
}
