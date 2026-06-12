interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
  danger?: boolean;
}

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmText = '确认',
  cancelText = '取消',
  onConfirm,
  onCancel,
  danger = false,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div style={styles.overlay}>
      <div style={styles.dialog}>
        <h3 style={styles.title}>{title}</h3>
        <p style={styles.message}>{message}</p>
        <div style={styles.actions}>
          <button onClick={onCancel} style={styles.cancelBtn}>
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            style={{
              ...styles.confirmBtn,
              backgroundColor: danger ? '#ef4444' : '#4f46e5',
            }}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 300,
  },
  dialog: {
    backgroundColor: '#fff',
    borderRadius: '16px',
    padding: '24px',
    maxWidth: '320px',
    width: '90%',
    textAlign: 'center',
  },
  title: {
    fontSize: '1.125rem',
    fontWeight: 700,
    color: '#1a1a2e',
    marginBottom: '8px',
  },
  message: {
    fontSize: '0.9375rem',
    color: '#6b7280',
    marginBottom: '24px',
    lineHeight: 1.5,
  },
  actions: {
    display: 'flex',
    gap: '12px',
  },
  cancelBtn: {
    flex: 1,
    padding: '12px',
    borderRadius: '10px',
    border: '1px solid #d1d5db',
    backgroundColor: '#fff',
    color: '#374151',
    fontSize: '0.9375rem',
    fontWeight: 500,
  },
  confirmBtn: {
    flex: 1,
    padding: '12px',
    borderRadius: '10px',
    border: 'none',
    color: '#fff',
    fontSize: '0.9375rem',
    fontWeight: 600,
  },
};
