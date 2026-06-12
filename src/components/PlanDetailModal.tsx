import Link from 'next/link';

export interface FitnessMovementItem {
  id: string;
  movement: { id: string; name: string };
  sets: { id: string }[];
}

interface PlanDetailModalProps {
  open: boolean;
  plan: {
    id: string;
    name: string;
    fitnessMovements?: FitnessMovementItem[];
  };
  onClose: () => void;
}

export default function PlanDetailModal({
  open,
  plan,
  onClose,
}: PlanDetailModalProps) {
  if (!open) return null;

  const movements = plan.fitnessMovements || [];

  return (
    <>
      <div style={styles.overlay} onClick={onClose} />
      <div style={styles.modal}>
        {/* 顶部：关闭按钮 + 标题 */}
        <div style={styles.header}>
          <span style={styles.title}>{plan.name}</span>
          <button onClick={onClose} style={styles.closeBtn}>
            ✕
          </button>
        </div>

        {/* 动作滚动列表 */}
        <div style={styles.body}>
          {movements.length === 0 ? (
            <p style={{ textAlign: 'center', color: '#9ca3af', padding: '24px 0' }}>暂无动作</p>
          ) : (
            movements.map((fm) => (
              <div key={fm.id} style={styles.movementRow}>
                <span style={styles.movementName}>{fm.movement?.name || '未知'}</span>
                <span style={styles.movementSets}>{fm.sets?.length || 0} 组</span>
              </div>
            ))
          )}
        </div>

        {/* 底部按钮组 */}
        <div style={styles.bottomActions}>
          <Link href={`/plan/edit/${plan.id}`} style={styles.editBtn}>
            编辑计划
          </Link>
          <Link href={`/training/${plan.id}`} style={styles.startBtn}>
            开始训练
          </Link>
        </div>
      </div>
    </>
  );
}

const styles: Record<string, React.CSSProperties> = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.4)',
    zIndex: 200,
  },
  modal: {
    position: 'fixed',
    left: 0,
    right: 0,
    bottom: 0,
    top: '30vh', // 占屏幕约 2/3
    maxWidth: '480px',
    margin: '0 auto',
    backgroundColor: '#fff',
    borderRadius: '20px 20px 0 0',
    zIndex: 201,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '20px 20px 16px',
    borderBottom: '1px solid #e5e7eb',
    flexShrink: 0,
  },
  title: {
    fontSize: '1.25rem',
    fontWeight: 700,
    color: '#1a1a2e',
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    fontSize: '1.25rem',
    color: '#6b7280',
    padding: '4px',
  },
  body: {
    flex: 1,
    overflowY: 'auto',
    padding: '16px 20px',
  },
  movementRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '14px 0',
    borderBottom: '1px solid #f3f4f6',
  },
  movementName: {
    fontSize: '1rem',
    fontWeight: 500,
    color: '#1a1a2e',
  },
  movementSets: {
    fontSize: '0.875rem',
    color: '#6b7280',
  },
  bottomActions: {
    display: 'flex',
    gap: '12px',
    padding: '16px 20px',
    flexShrink: 0,
  },
  editBtn: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '16px',
    borderRadius: '12px',
    backgroundColor: '#fff',
    color: '#4f46e5',
    fontSize: '1.0625rem',
    fontWeight: 600,
    border: '1px solid #4f46e5',
    textDecoration: 'none',
  },
  startBtn: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '16px',
    borderRadius: '12px',
    backgroundColor: '#4f46e5',
    color: '#fff',
    fontSize: '1.0625rem',
    fontWeight: 700,
    border: 'none',
    textDecoration: 'none',
  },
};
