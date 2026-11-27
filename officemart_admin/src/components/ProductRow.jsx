import { useNavigate } from 'react-router-dom';
import { categoryNames } from '../data/sample.js';

function formatPrice(price) {
  return `${new Intl.NumberFormat('vi-VN').format(price)} ₫`;
}

export default function ProductRow({
  product,
  categoryMap = categoryNames,
  onDelete,
}) {
  const navigate = useNavigate();
  const isActive = product.status === 'active';

  return (
    <tr data-testid="product-row">
      <td data-label="Tên">{product.name}</td>
      <td data-label="SKU">{product.sku}</td>
      <td data-label="Danh mục">
        {categoryMap[product.category] ?? categoryNames[product.category] ?? product.category}
      </td>
      <td data-label="Giá">{formatPrice(product.price)}</td>
      <td data-label="Tồn kho">
        {product.stock === 0 ? (
          <span className="out-of-stock">Hết hàng</span>
        ) : (
          product.stock
        )}
      </td>
      <td data-label="Trạng thái">
        <span
          className={isActive ? 'badge badge-active' : 'badge badge-inactive'}
          data-testid="product-status"
        >
          {isActive ? 'Đang bán' : 'Ngừng bán'}
        </span>
      </td>
      <td data-label="Thao tác">
        <div className="actions">
          <button
            className="edit-btn"
            type="button"
            data-testid="edit-button"
            onClick={() => navigate(`/products/${product.id}/edit`)}
          >
            Sửa
          </button>
          <button
            className="delete-btn"
            type="button"
            data-testid="delete-button"
            onClick={() => onDelete?.(product)}
          >
            Xoá
          </button>
        </div>
      </td>
    </tr>
  );
}
