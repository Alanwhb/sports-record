import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/router';
import dynamic from 'next/dynamic';
import DetailHeader from '@/components/DetailHeader';
import PlanActionCard, { type FormMovement } from '@/components/PlanActionCard';
import type { Movement } from '@prisma/client';

// 动态导入弹窗组件
const ActionPickerSheet = dynamic(() => import('@/components/ActionPickerSheet'), { ssr: false });
const ReorderSheet = dynamic(() => import('@/components/ReorderSheet'), { ssr: false });
const ActionSheet = dynamic(() => import('@/components/ActionSheet'), { ssr: false });

export default function PlanEditPage() {
  const router = useRouter();
  const { id } = router.query;
  const isEdit = !!id && id !== 'new';

  const [planName, setPlanName] = useState('');
  const [movements, setMovements] = useState<FormMovement[]>([]);
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [showReorder, setShowReorder] = useState(false);
  const [reorderTarget, setReorderTarget] = useState<FormMovement | null>(null);
  const [showCreateAction, setShowCreateAction] = useState(false);

  useEffect(() => {
    if (!isEdit || !id) return;
    setLoading(true);
    fetch('/api/fitnesses')
      .then((r) => r.json())
      .then((data) => {
        const plan = data.fitnesses?.find((p: any) => p.id === id);
        if (plan) {
          setPlanName(plan.name);
          const fms: FormMovement[] = (plan.fitnessMovements || []).map((fm: any, idx: number) => ({
            movementId: fm.movementId,
            movementName: fm.movement?.name || '未知',
            category: fm.movement?.category || 'count',
            sortOrder: idx,
            sets: (fm.sets || []).map((s: any) => ({
              setNumber: s.setNumber,
              reps: s.reps,
              durationSeconds: s.durationSeconds,
              weightKg: s.weightKg,
              restSeconds: s.restSeconds,
            })),
          }));
          setMovements(fms);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [isEdit, id]);

  const addMovement = useCallback((movement: Movement) => {
    const newFm: FormMovement = {
      movementId: movement.id,
      movementName: movement.name,
      category: movement.category,
      sortOrder: movements.length,
      sets: [{ setNumber: 1, reps: 10, durationSeconds: 60, weightKg: 10, restSeconds: 60 }],
    };
    setMovements((prev) => [...prev, newFm]);
    setShowPicker(false);
  }, [movements.length]);

  const updateMovement = (index: number, updated: FormMovement) => {
    setMovements((prev) => prev.map((m, i) => (i === index ? updated : m)));
  };

  const deleteMovement = (index: number) => {
    setMovements((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (!planName.trim()) { alert('请输入计划名称'); return; }
    if (movements.length === 0) { alert('请至少添加一个动作'); return; }
    for (const m of movements) {
      if (m.sets.length === 0) { alert(`动作「${m.movementName}」至少需要一组`); return; }
    }

    setSubmitting(true);
    try {
      const body = {
        name: planName.trim(),
        movements: movements.map((m, idx) => ({
          movementId: m.movementId, sortOrder: idx,
          sets: m.sets.map((s) => ({ setNumber: s.setNumber, reps: s.reps, durationSeconds: s.durationSeconds, weightKg: s.weightKg, restSeconds: s.restSeconds })),
        })),
      };

      const res = isEdit
        ? await fetch('/api/fitnesses', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, ...body }) })
        : await fetch('/api/fitnesses', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

      if (!res.ok) { const err = await res.json(); alert(err.message || '提交失败'); return; }
      router.push('/');
    } catch { alert('网络错误，请稍后重试'); }
    finally { setSubmitting(false); }
  };

  const handleReorderConfirm = (orderedIds: string[]) => {
    const newList = orderedIds.map((oid) => movements.find((m) => m.movementId === oid)).filter(Boolean) as FormMovement[];
    setMovements(newList.map((m, i) => ({ ...m, sortOrder: i })));
  };

  const handleCreateAction = async (data: { name: string; area: string; category: string }) => {
    const res = await fetch('/api/movements', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    if (!res.ok) { const err = await res.json(); throw new Error(err.message || '创建失败'); }
    const result = await res.json();
    addMovement(result.movement);
    setShowCreateAction(false);
  };

  if (loading) return null;

  return (
    <div className="app-container">
      <DetailHeader
        title={isEdit ? '编辑计划' : '新增计划'}
        rightAction={
          <button
            onClick={handleSubmit}
            disabled={submitting}
            style={{
              ...styles.submitBtn,
              opacity: submitting ? 0.6 : 1,
            }}
          >
            {submitting ? '提交中...' : '提交'}
          </button>
        }
      />

      <div className="detail-content">
        <div style={styles.field}>
          <label style={styles.label}>计划名称</label>
          <input type="text" value={planName} onChange={(e) => setPlanName(e.target.value)} style={styles.input} placeholder="例如：胸肌训练日" />
        </div>

        <h3 style={styles.sectionTitle}>
          训练动作
          {movements.length > 0 && <span style={styles.countBadge}>{movements.length}</span>}
        </h3>

        {movements.map((m, idx) => (
          <PlanActionCard
            key={`${m.movementId}-${idx}`}
            movement={m}
            onUpdate={(updated) => updateMovement(idx, updated)}
            onDelete={() => deleteMovement(idx)}
            onReorder={() => { setReorderTarget(m); setShowReorder(true); }}
          />
        ))}

        <button onClick={() => setShowPicker(true)} style={styles.addMovementBtn}>
          + 添加动作
        </button>
      </div>

      <ActionPickerSheet
        open={showPicker}
        selectedIds={movements.map((m) => m.movementId)}
        onSelect={addMovement}
        onCreateNew={() => { setShowPicker(false); setShowCreateAction(true); }}
        onClose={() => setShowPicker(false)}
      />

      {showReorder && (
        <ReorderSheet
          open={showReorder}
          items={movements.map((m) => ({ id: m.movementId, name: m.movementName }))}
          onConfirm={handleReorderConfirm}
          onClose={() => setShowReorder(false)}
        />
      )}

      <ActionSheet
        open={showCreateAction}
        mode="create"
        movement={null}
        onClose={() => setShowCreateAction(false)}
        onEdit={() => {}}
        onSave={handleCreateAction}
        onDelete={async () => {}}
      />
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  field: { marginBottom: '20px' },
  label: { display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#374151', marginBottom: '6px' },
  input: { width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '1rem', outline: 'none', boxSizing: 'border-box' },
  sectionTitle: { fontSize: '1rem', fontWeight: 600, color: '#1a1a2e', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' },
  countBadge: { fontSize: '0.75rem', backgroundColor: '#eef2ff', color: '#4f46e5', padding: '2px 8px', borderRadius: '10px', fontWeight: 600 },
  addMovementBtn: { width: '100%', padding: '14px', borderRadius: '12px', border: '2px dashed #d1d5db', backgroundColor: '#fff', color: '#6b7280', fontSize: '0.9375rem', fontWeight: 500, cursor: 'pointer' },
  submitBtn: { padding: '8px 16px', borderRadius: '8px', backgroundColor: '#fff', color: '#4f46e5', fontSize: '0.875rem', fontWeight: 600, border: '1px solid #4f46e5', cursor: 'pointer' },
};
