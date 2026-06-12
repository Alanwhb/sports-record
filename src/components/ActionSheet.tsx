import { useEffect, useRef, useState } from 'react';
import type { Movement } from '@prisma/client';

type SheetMode = 'view' | 'edit' | 'create';

interface ActionSheetProps {
  open: boolean;
  mode: SheetMode;
  movement?: Movement | null;
  onClose: () => void;
  onEdit: () => void;
  onSave: (data: { name: string; area: string; category: string }) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const AREA_OPTIONS = [
  { value: 'chest', label: '胸部' },
  { value: 'shoulder', label: '肩部' },
  { value: 'back', label: '背部' },
  { value: 'abdomen', label: '腹部' },
  { value: 'arm', label: '手臂' },
  { value: 'leg', label: '腿部' },
  { value: 'body', label: '全身' },
];

const CATEGORY_OPTIONS = [
  { value: 'count', label: '计次' },
  { value: 'time', label: '计时' },
];

export default function ActionSheet({
  open,
  mode,
  movement,
  onClose,
  onEdit,
  onSave,
  onDelete,
}: ActionSheetProps) {
  const [name, setName] = useState('');
  const [area, setArea] = useState('chest');
  const [category, setCategory] = useState('count');
  const [saving, setSaving] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);

  const isView = mode === 'view';
  const isEditable = mode === 'edit' || mode === 'create';
  const isUserCreated = movement?.userId !== null;

  useEffect(() => {
    if (open && movement && mode !== 'create') {
      setName(movement.name);
      setArea(movement.area);
      setCategory(movement.category);
    } else if (open && mode === 'create') {
      setName('');
      setArea('chest');
      setCategory('count');
    }
  }, [open, movement, mode]);

  const handleSave = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      await onSave({ name: name.trim(), area, category });
      onClose();
    } catch {
      // error handled by parent
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!movement) return;
    setShowConfirm(false);
    await onDelete(movement.id);
    onClose();
  };

  if (!open) return null;

  const title = mode === 'create' ? '新增动作' : '动作详情';

  return (
    <>
      {/* 遮罩 */}
      <div
        style={styles.overlay}
        onClick={onClose}
      />

      {/* 滑窗 */}
      <div ref={sheetRef} style={styles.sheet}>
        {/* 顶部栏 */}
        <div style={styles.sheetHeader}>
          <button style={styles.closeBtn} onClick={onClose}>
            ✕
          </button>
          <span style={styles.sheetTitle}>
            {isEditable ? (mode === 'create' ? '新增动作' : '编辑动作') : title}
          </span>
          <div style={styles.headerRight}>
            {isView && isUserCreated && (
              <button onClick={onEdit} style={styles.editBtn}>
                编辑
              </button>
            )}
            {isEditable && (
              <button
                onClick={handleSave}
                disabled={saving || !name.trim()}
                style={{
                  ...styles.doneBtn,
                  opacity: saving || !name.trim() ? 0.5 : 1,
                }}
              >
                {saving ? '保存中...' : '完成'}
              </button>
            )}
          </div>
        </div>

        {/* 表单内容 */}
        <div style={styles.sheetBody}>
          {/* 动作名（醒目） */}
          <div style={styles.fieldGroup}>
            <label style={styles.nameLabel}>动作名称</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="请输入动作名称"
              maxLength={100}
              readOnly={isView}
              style={{
                ...styles.nameInput,
                backgroundColor: 'transparent',
                borderBottom: isEditable ? '2px solid #4f46e5' : 'none',
              }}
            />
            {isEditable && (
              <span style={styles.charCount}>
                {name.length}/100
              </span>
            )}
          </div>

          {/* 训练区域 */}
          <div style={styles.fieldGroup}>
            <label style={styles.fieldLabel}>训练区域</label>
            {isView ? (
              <p style={styles.fieldValue}>
                {AREA_OPTIONS.find((o) => o.value === area)?.label || area}
              </p>
            ) : (
              <div style={styles.optionGrid}>
                {AREA_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setArea(opt.value)}
                    style={{
                      ...styles.optionChip,
                      backgroundColor:
                        area === opt.value ? '#4f46e5' : '#fff',
                      color: area === opt.value ? '#fff' : '#374151',
                      borderColor:
                        area === opt.value ? '#4f46e5' : '#d1d5db',
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 记录方式 */}
          <div style={styles.fieldGroup}>
            <label style={styles.fieldLabel}>记录方式</label>
            {isView ? (
              <p style={styles.fieldValue}>
                {CATEGORY_OPTIONS.find((o) => o.value === category)?.label ||
                  category}
              </p>
            ) : (
              <div style={styles.optionRow}>
                {CATEGORY_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setCategory(opt.value)}
                    style={{
                      ...styles.radioBtn,
                      backgroundColor:
                        category === opt.value ? '#4f46e5' : '#fff',
                      color: category === opt.value ? '#fff' : '#374151',
                      borderColor:
                        category === opt.value ? '#4f46e5' : '#d1d5db',
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 删除按钮（查看态 + 用户自建） */}
          {isView && isUserCreated && (
            <button
              onClick={() => setShowConfirm(true)}
              style={styles.deleteBtn}
            >
              删除动作
            </button>
          )}
        </div>
      </div>

      {/* 二次确认弹窗 */}
      {showConfirm && (
        <div style={styles.confirmOverlay}>
          <div style={styles.confirmDialog}>
            <h3 style={styles.confirmTitle}>确认删除</h3>
            <p style={styles.confirmDesc}>
              确定要删除「{movement?.name}」吗？此操作不可撤销。
            </p>
            <div style={styles.confirmActions}>
              <button
                onClick={() => setShowConfirm(false)}
                style={styles.confirmCancel}
              >
                取消
              </button>
              <button onClick={handleDelete} style={styles.confirmOk}>
                确认删除
              </button>
            </div>
          </div>
        </div>
      )}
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
  sheet: {
    position: 'fixed',
    left: 0,
    right: 0,
    bottom: 0,
    top: '100px',
    maxWidth: '480px',
    margin: '0 auto',
    backgroundColor: '#fff',
    borderRadius: '20px 20px 0 0',
    zIndex: 201,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  sheetHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '16px 20px',
    borderBottom: '1px solid #e5e7eb',
    flexShrink: 0,
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    fontSize: '1.25rem',
    color: '#6b7280',
    padding: '4px',
  },
  sheetTitle: {
    fontSize: '1.125rem',
    fontWeight: 600,
    color: '#1a1a2e',
  },
  headerRight: {
    minWidth: '48px',
    display: 'flex',
    justifyContent: 'flex-end',
  },
  editBtn: {
    padding: '6px 16px',
    borderRadius: '8px',
    border: '1px solid #4f46e5',
    backgroundColor: '#fff',
    color: '#4f46e5',
    fontSize: '0.875rem',
    fontWeight: 500,
  },
  doneBtn: {
    padding: '6px 16px',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#4f46e5',
    color: '#fff',
    fontSize: '0.875rem',
    fontWeight: 600,
  },
  sheetBody: {
    flex: 1,
    overflowY: 'auto',
    padding: '24px 20px',
  },
  fieldGroup: {
    marginBottom: '24px',
  },
  nameLabel: {
    display: 'block',
    fontSize: '1rem',
    fontWeight: 700,
    color: '#1a1a2e',
    marginBottom: '8px',
  },
  nameInput: {
    width: '100%',
    padding: '14px 0',
    borderRadius: '0',
    border: 'none',
    fontSize: '1.125rem',
    fontWeight: 600,
    outline: 'none',
    boxSizing: 'border-box',
    transition: 'border-color 0.2s',
  },
  charCount: {
    display: 'block',
    textAlign: 'right',
    fontSize: '0.75rem',
    color: '#9ca3af',
    marginTop: '4px',
  },
  fieldLabel: {
    display: 'block',
    fontSize: '0.875rem',
    fontWeight: 600,
    color: '#374151',
    marginBottom: '8px',
  },
  fieldValue: {
    fontSize: '1rem',
    color: '#1a1a2e',
    padding: '8px 0',
  },
  optionGrid: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
  },
  optionChip: {
    padding: '8px 16px',
    borderRadius: '20px',
    border: '1px solid #d1d5db',
    fontSize: '0.875rem',
    fontWeight: 500,
    cursor: 'pointer',
    transition: 'all 0.15s',
  },
  optionRow: {
    display: 'flex',
    gap: '12px',
  },
  radioBtn: {
    flex: 1,
    padding: '10px 0',
    borderRadius: '10px',
    border: '1px solid #d1d5db',
    fontSize: '0.9375rem',
    fontWeight: 500,
    cursor: 'pointer',
    textAlign: 'center',
    transition: 'all 0.15s',
  },
  deleteBtn: {
    width: '100%',
    padding: '14px',
    borderRadius: '12px',
    backgroundColor: '#fff',
    color: '#ef4444',
    fontSize: '1rem',
    fontWeight: 600,
    border: '1px solid #ef4444',
    marginTop: '32px',
  },
  confirmOverlay: {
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
  confirmDialog: {
    backgroundColor: '#fff',
    borderRadius: '16px',
    padding: '24px',
    maxWidth: '320px',
    width: '90%',
    textAlign: 'center',
  },
  confirmTitle: {
    fontSize: '1.125rem',
    fontWeight: 700,
    color: '#1a1a2e',
    marginBottom: '8px',
  },
  confirmDesc: {
    fontSize: '0.9375rem',
    color: '#6b7280',
    marginBottom: '24px',
    lineHeight: 1.5,
  },
  confirmActions: {
    display: 'flex',
    gap: '12px',
  },
  confirmCancel: {
    flex: 1,
    padding: '12px',
    borderRadius: '10px',
    border: '1px solid #d1d5db',
    backgroundColor: '#fff',
    color: '#374151',
    fontSize: '0.9375rem',
    fontWeight: 500,
  },
  confirmOk: {
    flex: 1,
    padding: '12px',
    borderRadius: '10px',
    border: 'none',
    backgroundColor: '#ef4444',
    color: '#fff',
    fontSize: '0.9375rem',
    fontWeight: 600,
  },
};
