import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api/axiosClient.js';
import ProductTable from '../components/ProductTable.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import useProductSearch from '../hooks/useProductSearch.js';
import { useToast } from '../context/ToastContext.jsx';

const LIMIT = 10;

export default function ProductListPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlQ = searchParams.get('q') ?? '';
  const category = searchParams.get('category') ?? '';
  const status = searchParams.get('status') ?? '';
  const rawPage = Number(searchParams.get('page'));
  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;

  const [keyword, setKeyword] = useState(urlQ);
  const [categories, setCategories] = useState([]);
  const [reloadKey, setReloadKey] = useState(0);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    api
      .get('/categories')
      .then((res) => setCategories(res.data))
      .catch(() => {});
  }, []);

  const categoryMap = Object.fromEntries(categories.map((c) => [c.id, c.name]));

  // Đồng bộ URL -> ô tìm kiếm (khi mở thẳng URL hoặc bấm Back/Forward)
  useEffect(() => {
    setKeyword(urlQ);
  }, [urlQ]);

  function updateParams(changes, options) {
    const next = { q: urlQ, category, status, page, ...changes };
    const clean = {};
    if (next.q) clean.q = next.q;
    if (next.category) clean.category = next.category;
    if (next.status) clean.status = next.status;
    if (next.page > 1) clean.page = String(next.page);
    setSearchParams(clean, options);
  }

  // Debounce 400ms cho ô tìm kiếm
  useEffect(() => {
    const trimmed = keyword.trim();
    if (trimmed === urlQ) return;

    const timer = setTimeout(() => {
      updateParams({ q: trimmed, page: 1 });
    }, 400);

    return () => clearTimeout(timer);
  }, [keyword, urlQ]);

  const { data: products, total, loading, error } = useProductSearch(
    { q: urlQ, category, status, page, limit: LIMIT },
    reloadKey,
  );

  const totalPages = Math.max(1, Math.ceil(total / LIMIT));

  // Nếu trang trên URL vượt quá tổng số trang thực tế -> đưa về trang cuối
  useEffect(() => {
    if (!loading && !error && total > 0 && page > totalPages) {
      updateParams({ page: totalPages }, { replace: true });
    }
  }, [loading, error, total, page, totalPages]);

  async function handleConfirmDelete() {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await api.delete(`/products/${deleteTarget.id}`);
      setDeleteTarget(null);
      showToast('Đã xoá sản phẩm');
      if (products.length === 1 && page > 1) {
        updateParams({ page: page - 1 });
      } else {
        setReloadKey((k) => k + 1);
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Xoá sản phẩm thất bại');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1>Sản phẩm</h1>
        <button
          type="button"
          className="btn-primary"
          data-testid="add-button"
          onClick={() => navigate('/products/new')}
        >
          Thêm sản phẩm
        </button>
      </div>

      <div className="toolbar">
        <input
          type="search"
          placeholder="Tìm theo tên hoặc SKU..."
          data-testid="search-input"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />

        <select
          data-testid="category-filter"
          value={category}
          onChange={(e) => updateParams({ category: e.target.value, page: 1 })}
        >
          <option value="">Tất cả</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          data-testid="status-filter"
          value={status}
          onChange={(e) => updateParams({ status: e.target.value, page: 1 })}
        >
          <option value="">Tất cả</option>
          <option value="active">Đang bán</option>
          <option value="inactive">Ngừng bán</option>
        </select>
      </div>

      {loading && (
        <p className="state-box" data-testid="loading">
          Đang tải dữ liệu...
        </p>
      )}

      {!loading && error && (
        <div className="state-box error-box" data-testid="error-message">
          <p>{error}</p>
          <button
            type="button"
            data-testid="retry-button"
            onClick={() => setReloadKey((k) => k + 1)}
          >
            Thử lại
          </button>
        </div>
      )}

      {!loading && !error && products.length === 0 && (
        <p className="state-box" data-testid="empty-state">
          Không có sản phẩm nào.
        </p>
      )}

      {!loading && !error && products.length > 0 && (
        <>
          <ProductTable
            products={products}
            categoryMap={categoryMap}
            onDelete={(p) => setDeleteTarget(p)}
          />

          <div className="pagination" data-testid="pagination">
            <button
              type="button"
              data-testid="page-prev"
              disabled={page <= 1}
              onClick={() => updateParams({ page: page - 1 })}
            >
              Trước
            </button>

            <span data-testid="page-current">
              {page} / {totalPages}
            </span>

            <button
              type="button"
              data-testid="page-next"
              disabled={page >= totalPages}
              onClick={() => updateParams({ page: page + 1 })}
            >
              Sau
            </button>
          </div>
        </>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xác nhận xoá"
        message={`Bạn có chắc muốn xoá sản phẩm "${deleteTarget?.name ?? ''}"?`}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
