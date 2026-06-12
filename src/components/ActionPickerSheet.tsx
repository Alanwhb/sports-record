import { useEffect, useState } from 'react';
import type { Movement } from '@prisma/client';

const FILTERS = [
  { key: 'all', label: '全部' },
  { key: 'body', label: '全身' },
  { key: 'chest', label: '胸部' },
  { key: 'back', label: '背部' },
  { key: 'shoulder', label: '肩部' },
  { key: 'leg', label: '腿部' },
  { key: 'abdomen', label: '腹部' },
  { key: 'arm', label: '手臂' },
];

const AREA_LABELS: Record<string, string> = {
  chest: '胸部', shoulder: '肩部', back: '背部',
  abdomen: '腹部', arm: '手臂', leg: '腿部', body: '全身',
};

interface ActionPickerSheetProps {
  open: boolean;
  selectedIds: string[];
  onSelect: (movement: Movement) => void;
  onCreateNew: () => void;
  onClose: () => void;
}

export default function ActionPickerSheet({
  open, selectedIds, onSelect, onCreateNew, onClose,
}: ActionPickerSheetProps) {
  const [movements, setMovements] = useState<Movement[]>([]);
  const [activeFilter, setActiveFilter] = useState('all');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    fetch('/api/movements')
      .then((r) => r.json())
      .then((data) => {
        if (data.movements) setMovements(data.movements);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [open]);

  const filtered = activeFilter === 'all'
    ? movements
    : movements.filter((m) => m.area === activeFilter);

  const available = filtered.filter((m) => !selectedIds.includes(m.id));

  if (!open) return null;

  return (
    <>
      <div style={styles.overlay} onClick={onClose} />
      <div style={styles.sheet}>
        {/* 顶部 */}
        <div style={styles.header}>
          <span style={styles.title}>选择动作</span>
          <button onClick={onClose} style={styles.closeBtn}>✕</button>
        </div>

        {/* 筛选 */}
        <div style={styles.filterRow}>
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => setActiveFilter(f.key)}
              style={{
                ...styles.filterTag,
                backgroundColor: activeFilter === f.key ? '#4f46e5' : '#fff',
                color: activeFilter === f.key ? '#fff' : '#6b7280',
                borderColor: activeFilter === f.key ? '#4f46e5' : '#e5e7eb',
              }}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* 新增动作 */}
        <button onClick={onCreateNew} style={styles.createBtn}>+ 新增动作</button>

        {/* 列表 */}
        <div style={styles.list}>
          {loading ? (
            <p style={styles.emptyText}>加载中...</p>
          ) : available.length === 0 ? (
            <p style={styles.emptyText}>没有更多可用动作</p>
          ) : (
            available.map((m) => (
              <button
                key={m.id}
                onClick={() => onSelect(m)}
                style={styles.item}
              >
                <div style={styles.itemLeft}>
                  <span style={styles.itemName}>{m.name}</span>
                  <span style={styles.itemMeta}>{AREA_LABELS[m.area] || m.area}</span>
                </div>
                <span style={styles.addIcon}>+</span>
              </button>
            ))
          )}
        </div>
      </div>
    </>
  );
}

const styles: Record<string, React.CSSProperties> = {
  overlay: {
    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.4)', zIndex: 300,
  },
  sheet: {
    position: 'fixed', left: 0, right: 0, top: '100px', bottom: 0,
    maxWidth: '480px', margin: '0 auto',
    backgroundColor: '#fff', borderRadius: '20px 20px 0 0',
    zIndex: 301, display: 'flex', flexDirection: 'column', overflow: 'hidden',
  },
  header: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '16px 20px', borderBottom: '1px solid #e5e7eb', flexShrink: 0,
  },
  title: { fontSize: '1.125rem', fontWeight: 600, color: '#1a1a2e' },
  closeBtn: { background: 'none', border: 'none', fontSize: '1.25rem', color: '#6b7280', padding: '4px' },
  filterRow: {
    display: 'flex', gap: '8px', padding: '12px 16px', overflowX: 'auto',
    flexShrink: 0, flexWrap: 'nowrap',
  },
  filterTag: {
    padding: '6px 16px', borderRadius: '20px', fontSize: '0.8125rem',
    fontWeight: 500, whiteSpace: 'nowrap', border: '1px solid #e5e7eb',
    cursor: 'pointer', transition: 'all 0.15s', flexShrink: 0,
  },
  createBtn: {
    margin: '0 16px 12px', padding: '12px', borderRadius: '10px',
    backgroundColor: '#4f46e5', color: '#fff', fontSize: '0.9375rem',
    fontWeight: 600, border: 'none', flexShrink: 0,
  },
  list: { flex: 1, overflowY: 'auto', padding: '0 16px 24px' },
  item: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    width: '100%', padding: '14px 16px', border: 'none', backgroundColor: '#fff',
    borderRadius: '12px', marginBottom: '8px', cursor: 'pointer',
    boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
  },
  itemLeft: { display: 'flex', flexDirection: 'column', gap: '4px', textAlign: 'left' },
  itemName: { fontSize: '1rem', fontWeight: 600, color: '#1a1a2e' },
  itemMeta: { fontSize: '0.8125rem', color: '#6b7280' },
  addIcon: { fontSize: '1.25rem', color: '#4f46e5', fontWeight: 700 },
  emptyText: { textAlign: 'center', color: '#9ca3af', padding: '40px 0', fontSize: '0.9375rem' },
};
