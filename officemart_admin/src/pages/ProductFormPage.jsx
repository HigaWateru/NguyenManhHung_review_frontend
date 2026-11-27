import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../api/axiosClient.js';
import { useToast } from '../context/ToastContext.jsx';

const SKU_RE = /^[A-Z]{3}-\d{4}$/;

const INITIAL_FORM = {
  name: '',
  sku: '',
  category: '',
  price: '',
  stock: '',
  status: 'active',
};

function validateForm(form) {
  const errors = {};
  const trimmedName = form.name.trim();

  if (trimmedName.length < 3 || trimmedName.length > 100) {
    errors.name = 'Tên sản phẩm phải từ 3 đến 100 ký tự';
  }
  if (!SKU_RE.test(form.sku.trim())) {
    errors.sku = 'SKU phải có dạng ABC-1234 (3 chữ in hoa, gạch ngang, 4 chữ số)';
  }
  if (!form.category) {
    errors.category = 'Vui lòng chọn danh mục';
  }

  const priceStr = String(form.price).trim();
  const priceNum = Number(priceStr);
  if (priceStr === '' || Number.isNaN(priceNum) || priceNum <= 0) {
    errors.price = 'Giá phải là số lớn hơn 0';
  }

  const stockStr = String(form.stock).trim();
  const stockNum = Number(stockStr);
  if (
    stockStr === '' ||
    Number.isNaN(stockNum) ||
    !Number.isInteger(stockNum) ||
    stockNum < 0
  ) {
    errors.stock = 'Tồn kho phải là số nguyên không âm';
  }

  return errors;
}

export default function ProductFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [form, setForm] = useState(INITIAL_FORM);
  const [categories, setCategories] = useState([]);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(isEdit);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);

  // 1. Tải danh mục cho ô select
  useEffect(() => {
    api
      .get('/categories')
      .then((res) => setCategories(res.data))
      .catch(() => {});
  }, []);

  // 2. Nếu là trang Sửa -> tải thông tin sản phẩm theo id
  useEffect(() => {
    if (!isEdit) return;
    async function loadProduct() {
      setLoading(true);
      setNotFound(false);
      setLoadError('');
      try {
        const res = await api.get(`/products/${id}`);
        const p = res.data;
        setForm({
          name: p.name ?? '',
          sku: p.sku ?? '',
          category: p.category ?? '',
          price: String(p.price ?? ''),
          stock: String(p.stock ?? ''),
          status: p.status ?? 'active',
        });
      } catch (err) {
        if (err.response?.status === 404) {
          setNotFound(true);
        } else {
          setLoadError(err.response?.data?.message || 'Không thể tải sản phẩm');
        }
      } finally {
        setLoading(false);
      }
    }
    loadProduct();
  }, [id, isEdit]);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    // Xoá lỗi của trường đang sửa cho gọn UX
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (saving) return; // Chặn gửi trùng nếu bấm liên tiếp

    const nextErrors = validateForm(form);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const payload = {
      name: form.name.trim(),
      sku: form.sku.trim(),
      category: form.category,
      price: Number(form.price),
      stock: Number(form.stock),
      status: form.status,
    };

    setSaving(true);
    setErrors({});
    try {
      if (isEdit) {
        await api.put(`/products/${id}`, payload);
        showToast('Đã cập nhật sản phẩm');
      } else {
        await api.post('/products', payload);
        showToast('Đã thêm sản phẩm');
      }
      navigate('/products');
    } catch (err) {
      const status = err.response?.status;
      const data = err.response?.data;
      if ((status === 409 || status === 400) && data?.field) {
        setErrors({ [data.field]: data.message });
      } else if (status === 404) {
        setNotFound(true);
      } else {
        setErrors({ form: data?.message || 'Có lỗi xảy ra, vui lòng thử lại' });
      }
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p data-testid="loading">Đang tải dữ liệu...</p>;

  if (notFound) {
    return (
      <div className="page">
        <p data-testid="error-message">Không tìm thấy sản phẩm</p>
        <button type="button" onClick={() => navigate('/products')}>
          Quay lại danh sách
        </button>
      </div>
    );
  }

  if (loadError) {
    return <p data-testid="error-message">{loadError}</p>;
  }

  return (
    <div className="page">
      <h1>{isEdit ? 'Sửa sản phẩm' : 'Thêm sản phẩm'}</h1>

      <form className="product-form" data-testid="product-form" onSubmit={handleSubmit} noValidate>
        {errors.form && <p className="field-error">{errors.form}</p>}

        <div className="form-group">
          <label htmlFor="name">Tên sản phẩm</label>
          <input id="name" name="name" value={form.name} onChange={handleChange} />
          {errors.name && (
            <p className="field-error" data-testid="field-error-name">
              {errors.name}
            </p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="sku">SKU</label>
          <input id="sku" name="sku" placeholder="ABC-1234" value={form.sku} onChange={handleChange} />
          {errors.sku && (
            <p className="field-error" data-testid="field-error-sku">
              {errors.sku}
            </p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="category">Danh mục</label>
          <select id="category" name="category" value={form.category} onChange={handleChange}>
            <option value="">-- Chọn danh mục --</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {errors.category && (
            <p className="field-error" data-testid="field-error-category">
              {errors.category}
            </p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="price">Giá (₫)</label>
          <input id="price" name="price" type="number" value={form.price} onChange={handleChange} />
          {errors.price && (
            <p className="field-error" data-testid="field-error-price">
              {errors.price}
            </p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="stock">Tồn kho</label>
          <input id="stock" name="stock" type="number" value={form.stock} onChange={handleChange} />
          {errors.stock && (
            <p className="field-error" data-testid="field-error-stock">
              {errors.stock}
            </p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="status">Trạng thái</label>
          <select id="status" name="status" value={form.status} onChange={handleChange}>
            <option value="active">Đang bán</option>
            <option value="inactive">Ngừng bán</option>
          </select>
        </div>

        <div className="form-actions">
          <button type="button" onClick={() => navigate('/products')} disabled={saving}>
            Huỷ
          </button>
          <button type="submit" className="btn-primary" data-testid="submit-button" disabled={saving}>
            {saving ? 'Đang lưu...' : 'Lưu'}
          </button>
        </div>
      </form>
    </div>
  );
}