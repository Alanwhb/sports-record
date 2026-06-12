import { useState } from 'react';
import ConfirmDialog from './ConfirmDialog';
import RestTimePicker from './RestTimePicker';

export interface FormSet {
  setNumber: number;
  reps: number;
  durationSeconds: number;
  weightKg: number;
  restSeconds: number;
}

export interface FormMovement {
  movementId: string;
  movementName: string;
  category: 'count' | 'time';
  sortOrder: number;
  sets: FormSet[];
}

interface PlanActionCardProps {
  movement: FormMovement;
  onUpdate: (updated: FormMovement) => void;
  onDelete: () => void;
  onReorder: () => void;
}

export default function PlanActionCard({ movement, onUpdate, onDelete, onReorder }: PlanActionCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [confirmingSetIdx, setConfirmingSetIdx] = useState<number | null>(null);
  const [restPickerIndex, setRestPickerIndex] = useState<number | null>(null);

  const MAX_REPS = 240;
  const MAX_WEIGHT = 999;
  const MAX_DURATION = 3600; // 60 min in seconds

  const updateSet = (index: number, field: keyof FormSet, raw: string) => {
    const newSets = [...movement.sets];
    const cleaned = raw.replace(/\D/g, '');
    const parsed = cleaned === '' ? 0 : parseInt(cleaned, 10);
    let numVal: number;
    if (field === 'durationSeconds') {
      numVal = Math.min(parsed, MAX_DURATION);
    } else if (field === 'weightKg') {
      numVal = Math.min(parsed, MAX_WEIGHT);
    } else {
      numVal = Math.min(parsed, MAX_REPS);
    }
    (newSets[index] as any)[field] = numVal;
    onUpdate({ ...movement, sets: newSets });
  };

  const removeSet = (index: number) => {
    if (movement.sets.length <= 1) return;
    const newSets = movement.sets
      .filter((_, i) => i !== index)
      .map((s, i) => ({ ...s, setNumber: i + 1 }));
    onUpdate({ ...movement, sets: newSets });
  };

  const addSet = () => {
    const last = movement.sets[movement.sets.length - 1];
    const newSet: FormSet = {
      setNumber: movement.sets.length + 1,
      reps: last?.reps || 10,
      durationSeconds: last?.durationSeconds || 60,
      weightKg: last?.weightKg || 10,
      restSeconds: last?.restSeconds || 60,
    };
    onUpdate({ ...movement, sets: [...movement.sets, newSet] });
  };

  const isCount = movement.category === 'count';

  return (
    <div style={styles.card}>
      {/* 头部 */}
      <div style={styles.header}>
        <span style={styles.name}>{movement.movementName}</span>
        <div style={styles.headerRight}>
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            style={styles.menuBtn}
          >
            ⋯
          </button>
          {menuOpen && (
            <div style={styles.menuDropdown}>
              <button onClick={() => { setMenuOpen(false); setShowDeleteConfirm(true); }} style={styles.menuItem}>
                ✕ 删除动作
              </button>
              <button onClick={() => { setMenuOpen(false); onReorder(); }} style={styles.menuItem}>
                ↕ 切换排序
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 表格：grid 布局 */}
      <div style={styles.table}>
        {/* 表头 */}
        <div
          style={{
            ...styles.gridRow,
            ...styles.gridHeader,
            gridTemplateColumns: isCount
              ? '36px 80px 80px 1fr 76px 36px'
              : '36px 1fr 1fr 76px 36px',
          }}
        >
          <span style={{ textAlign: 'center' }}>组别</span>
          {isCount && <span style={{ textAlign: 'center' }}>kg</span>}
          <span style={{ textAlign: 'center' }}>{isCount ? '次数' : '时长'}</span>
          <span />
          <span style={{ textAlign: 'center' }}>🕐</span>
          <span style={{ textAlign: 'center' }} />
        </div>

        {/* 每行 */}
        {movement.sets.map((set, idx) => (
          <div
            key={idx}
            style={{
              ...styles.gridRow,
              gridTemplateColumns: isCount
                ? '36px 80px 80px 1fr 76px 36px'
                : '36px 1fr 1fr 76px 36px',
            }}
          >
            <span style={{ textAlign: 'center' }}>{set.setNumber}</span>

            {isCount && (
              <input
                type="number"
                value={set.weightKg || ''}
                onChange={(e) => updateSet(idx, 'weightKg', e.target.value)}
                style={styles.gridInput}
                placeholder="0"
              />
            )}

            {isCount ? (
              <input
                type="number"
                value={set.reps || ''}
                onChange={(e) => updateSet(idx, 'reps', e.target.value)}
                style={styles.gridInput}
                placeholder="0"
              />
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <input
                  type="number"
                  value={set.durationSeconds || ''}
                  onChange={(e) => updateSet(idx, 'durationSeconds', e.target.value)}
                  style={{ ...styles.gridInput, flex: 1 }}
                  placeholder="0"
                />
                <span style={styles.timeUnit}>s</span>
              </div>
            )}

            <span /> {/* spacer */}

            <button onClick={() => setRestPickerIndex(idx)} style={styles.restBtn}>
              {set.restSeconds}s
            </button>

            <div style={{ textAlign: 'center', position: 'relative' }}>
              {movement.sets.length > 1 && confirmingSetIdx === idx ? (
                <div style={styles.inlineConfirm}>
                  <span style={{ fontSize: '0.75rem', color: '#374151', whiteSpace: 'nowrap' }}>删除？</span>
                  <button onClick={() => { removeSet(idx); setConfirmingSetIdx(null); }} style={styles.confirmYes}>是</button>
                  <button onClick={() => setConfirmingSetIdx(null)} style={styles.confirmNo}>否</button>
                </div>
              ) : movement.sets.length > 1 ? (
                <button onClick={() => setConfirmingSetIdx(idx)} style={styles.removeBtn}>
                  ✕
                </button>
              ) : null}
            </div>
          </div>
        ))}
      </div>

      {/* 添加组 */}
      <button onClick={addSet} style={styles.addSetBtn}>
        + 添加组
      </button>

      {/* 休息时间选择器 */}
      <RestTimePicker
        open={restPickerIndex !== null}
        value={restPickerIndex !== null ? movement.sets[restPickerIndex].restSeconds : 60}
        onSelect={(sec) => {
          if (restPickerIndex !== null) updateSet(restPickerIndex, 'restSeconds', String(sec));
          setRestPickerIndex(null);
        }}
        onClose={() => setRestPickerIndex(null)}
      />

      {/* 删除动作确认 */}
      <ConfirmDialog
        open={showDeleteConfirm}
        title="删除动作"
        message={`确定要从计划中移除「${movement.movementName}」吗？`}
        confirmText="删除" cancelText="取消" danger
        onConfirm={() => { setShowDeleteConfirm(false); onDelete(); }}
        onCancel={() => setShowDeleteConfirm(false)}
      />
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  card: {
    backgroundColor: '#fff', padding: '16px', borderRadius: '12px',
    marginBottom: '12px', boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
  },
  header: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: '12px', position: 'relative',
  },
  name: { fontSize: '1rem', fontWeight: 600, color: '#1a1a2e' },
  headerRight: { position: 'relative' },
  menuBtn: {
    background: 'none', border: 'none', fontSize: '1.25rem',
    color: '#6b7280', padding: '4px 8px', cursor: 'pointer',
    letterSpacing: '2px',
  },
  menuDropdown: {
    position: 'absolute', right: 0, top: '100%', zIndex: 10,
    backgroundColor: '#fff', borderRadius: '10px',
    boxShadow: '0 4px 12px rgba(0,0,0,0.12)', minWidth: '160px',
    overflow: 'hidden',
  },
  menuItem: {
    display: 'flex', alignItems: 'center', gap: '8px',
    width: '100%', padding: '12px 16px', border: 'none',
    backgroundColor: '#fff', fontSize: '0.9375rem', color: '#374151',
    cursor: 'pointer', textAlign: 'left',
  },
  tableHeader: {
    display: 'flex', alignItems: 'center', gap: '6px',
    padding: '8px 0', fontSize: '0.75rem', color: '#9ca3af',
    borderTop: '1px solid #f3f4f6',
    fontWeight: 500,
  },
  colNum: { width: '36px', flexShrink: 0, textAlign: 'center' },
  colKg: { flex: 1, textAlign: 'center' },
  colReps: { flex: 1, textAlign: 'center' },
  colRest: { width: '52px', textAlign: 'center', flexShrink: 0 },
  colAction: { width: '28px', flexShrink: 0 },
  setRow: {
    display: 'flex', alignItems: 'center', gap: '6px',
    padding: '8px 0', borderTop: '1px solid #f3f4f6',
  },
  numInput: {
    width: '100%', padding: '8px 4px', borderRadius: '6px',
    border: '1px solid #e5e7eb', fontSize: '0.875rem',
    textAlign: 'center', outline: 'none', boxSizing: 'border-box',
    backgroundColor: '#fff',
    MozAppearance: 'textfield',
  },
  timeInputGroup: {
    flex: 1, display: 'flex', alignItems: 'center', gap: '2px',
    justifyContent: 'center',
  },
  addSetBtn: {
    width: '100%', padding: '8px', borderRadius: '8px',
    border: '1px dashed #d1d5db', backgroundColor: '#f9fafb',
    color: '#6b7280', fontSize: '0.875rem', marginTop: '8px',
  },
  // ─── Grid 表格样式 ───
  table: {
    borderTop: '1px solid #f3f4f6',
    paddingTop: '8px',
  },
  gridRow: {
    display: 'grid',
    gap: '8px',
    alignItems: 'center',
    padding: '8px 0',
    borderTop: '1px solid #f3f4f6',
    fontSize: '0.875rem',
    color: '#374151',
    textAlign: 'center',
  },
  gridHeader: {
    fontSize: '0.75rem',
    color: '#9ca3af',
    fontWeight: 500,
    borderTop: 'none',
  },
  gridInput: {
    width: '100%', padding: '6px 4px', borderRadius: '6px',
    border: '1px solid #e5e7eb', fontSize: '0.8125rem',
    textAlign: 'center', outline: 'none', boxSizing: 'border-box',
    backgroundColor: '#fff',
    MozAppearance: 'textfield',
    minWidth: 0,
  },
  timeUnit: { fontSize: '0.75rem', color: '#6b7280', flexShrink: 0 },
  restBtn: {
    padding: '6px 10px', borderRadius: '6px',
    border: '1px solid #e5e7eb', backgroundColor: '#fff',
    fontSize: '0.8125rem', color: '#374151', cursor: 'pointer',
    textAlign: 'center',
  },
  removeBtn: {
    padding: '4px', border: 'none',
    backgroundColor: 'transparent', color: '#ef4444',
    fontSize: '0.875rem', cursor: 'pointer',
    textAlign: 'center',
  },
  inlineConfirm: {
    display: 'flex', alignItems: 'center', gap: '4px',
    backgroundColor: '#fff', borderRadius: '6px',
    padding: '2px', fontSize: '0',
    whiteSpace: 'nowrap',
  },
  confirmYes: {
    flex: 1, padding: '6px', borderRadius: '6px',
    border: 'none', backgroundColor: '#ef4444',
    color: '#fff', fontSize: '0.8125rem', fontWeight: 600, cursor: 'pointer',
  },
  confirmNo: {
    flex: 1, padding: '6px', borderRadius: '6px',
    border: '1px solid #d1d5db', backgroundColor: '#fff',
    color: '#374151', fontSize: '0.8125rem', cursor: 'pointer',
  },
};
