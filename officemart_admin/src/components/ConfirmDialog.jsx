export default function ConfirmDialog({
  open,
  title,
  message,
  loading,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  return (
    <div className="modal-backdrop">
      <div
        className="modal-box"
        data-testid="confirm-dialog"
        role="dialog"
        aria-modal="true"
      >
        <h3>{title}</h3>
        <p>{message}</p>
        <div className="modal-actions">
          <button
            type="button"
            data-testid="confirm-no"
            onClick={onCancel}
            disabled={loading}
          >
            Huỷ
          </button>
          <button
            type="button"
            className="btn-primary"
            data-testid="confirm-yes"
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? 'Đang xoá...' : 'Đồng ý'}
          </button>
        </div>
      </div>
    </div>
  );
}
