import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/router';
import { useSession } from 'next-auth/react';
import dynamic from 'next/dynamic';
import DetailHeader from '@/components/DetailHeader';
import RecordActionCard from '@/components/RecordActionCard';
import { useTrainingDraft, type TrainingDraft, type DraftMovement, type DraftSet } from '@/stores/training-draft';

// 动态导入弹窗组件 — 首屏不加载，仅在打开时按需加载
const ActionPickerSheet = dynamic(() => import('@/components/ActionPickerSheet'), { ssr: false });
const ReorderSheet = dynamic(() => import('@/components/ReorderSheet'), { ssr: false });
const ActionSheet = dynamic(() => import('@/components/ActionSheet'), { ssr: false });
const ConfirmDialog = dynamic(() => import('@/components/ConfirmDialog'), { ssr: false });
import type { Movement } from '@prisma/client';

export default function TrainingPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const { id } = router.query;
  const draftStore = useTrainingDraft();
  const draft = draftStore.draft;

  const [loadedPlanId, setLoadedPlanId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [editNameValue, setEditNameValue] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [showReorder, setShowReorder] = useState(false);
  const [showCreateAction, setShowCreateAction] = useState(false);
  const [showExitDialog, setShowExitDialog] = useState(false);
  // const [pickingMovementIdx, setPickingMovementIdx] = useState<number | null>(null);

  // 加载计划模板 — 仅在 id/status/草稿所属计划/加载状态变化时执行
  useEffect(() => {
    if (!id || status !== 'authenticated') return;

    // 已加载过该计划的模板 → 跳过
    if (loadedPlanId === id) return;

    // 草稿属于其他计划 → 清除后等下一次渲染重新判断
    if (draft && draft.planId !== id) {
      draftStore.clearDraft();
      return;
    }

    // 草稿已匹配当前计划 → 标记为已加载
    if (draft?.planId === id) {
      setLoadedPlanId(id as string);
      return;
    }

    // 首次加载 → 从 API 拉取模板
    setLoadedPlanId(id as string);

    fetch('/api/fitnesses')
      .then((r) => r.json())
      .then((data) => {
        const plan = data.fitnesses?.find((p: any) => p.id === id);
        if (plan) {
          const movements: DraftMovement[] = (plan.fitnessMovements || []).map((fm: any, idx: number) => ({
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
              isCompleted: false,
            })),
          }));

          const newDraft: TrainingDraft = {
            planId: plan.id,
            name: plan.name,
            startedAt: new Date().toISOString(),
            movements,
          };
          draftStore.setDraft(newDraft);
        }
      })
      .catch(() => {});
  }, [id, status, draft?.planId, loadedPlanId]);

  // ─── 动作操作 ────────────────────────────
  const updateMovement = (index: number, updated: DraftMovement) => {
    draftStore.updateMovement(index, updated);
  };

  const deleteMovement = (index: number) => {
    draftStore.removeMovement(index);
  };

  const addMovement = useCallback((movement: Movement) => {
    const newFm: DraftMovement = {
      movementId: movement.id,
      movementName: movement.name,
      category: movement.category,
      sortOrder: draft?.movements?.length || 0,
      sets: [{ setNumber: 1, reps: 10, durationSeconds: 60, weightKg: 10, restSeconds: 60, isCompleted: false }],
    };
    draftStore.addMovement(newFm);
    setShowPicker(false);
  }, [draft?.movements?.length, draftStore.addMovement]);

  const handleReorderConfirm = (orderedIds: string[]) => {
    if (!draft) return;
    const newList = orderedIds
      .map((oid) => draft.movements.find((m) => m.movementId === oid))
      .filter(Boolean) as DraftMovement[];
    for (let i = 0; i < newList.length; i++) {
      draftStore.updateMovement(i, { ...newList[i], sortOrder: i });
    }
  };

  const handleCreateAction = async (data: { name: string; area: string; category: string }) => {
    const res = await fetch('/api/movements', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    if (!res.ok) { const err = await res.json(); throw new Error(err.message || '创建失败'); }
    const result = await res.json();
    addMovement(result.movement);
    setShowCreateAction(false);
  };

  // ─── 提交 ────────────────────────────────
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);

  const handleSubmit = () => {
    if (!draft) return;
    if (!draft.name.trim()) { alert('请输入训练名称'); return; }
    if (draft.movements.length === 0) { alert('请至少添加一个动作'); return; }

    // 检查是否所有组都已完成
    const allCompleted = draft.movements.every((m) =>
      m.sets.every((s) => s.isCompleted)
    );

    if (!allCompleted) {
      setShowSubmitConfirm(true);
      return;
    }

    doSubmit();
  };

  const doSubmit = async () => {
    if (!draft) return;
    setSubmitting(true);
    try {
      const body = {
        name: draft.name,
        startedAt: draft.startedAt,
        finishedAt: new Date().toISOString(),
        note: draft.note || null,
        movements: draft.movements.map((m, idx) => ({
          movementId: m.movementId,
          sortOrder: idx,
          sets: m.sets.map((s) => ({
            setNumber: s.setNumber,
            reps: s.reps,
            durationSeconds: s.durationSeconds,
            weightKg: s.weightKg,
            restSeconds: s.restSeconds,
            isCompleted: s.isCompleted,
          })),
        })),
      };

      const res = await fetch('/api/records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!res.ok) { const err = await res.json(); alert(err.message || '提交失败'); return; }

      draftStore.clearDraft();
      setShowSubmitConfirm(false);
      router.replace('/');
    } catch { alert('网络错误'); }
    finally { setSubmitting(false); }
  };

  // ─── 返回处理 ────────────────────────────
  const handleBack = () => {
    if (!draft) { router.back(); return; }
    setShowExitDialog(true);
  };

  const handleAbandon = () => {
    draftStore.clearDraft();
    setShowExitDialog(false);
    router.replace('/');
  };

  const handleLeaveTemporarily = () => {
    setShowExitDialog(false);
    router.push('/');
  };

  // ─── 名称编辑 ────────────────────────────
  const startEditName = () => {
    if (draft) { setEditNameValue(draft.name); setEditingName(true); }
  };

  const confirmEditName = () => {
    if (editNameValue.trim()) draftStore.updateDraft({ name: editNameValue.trim() });
    setEditingName(false);
  };

  // ─── 重新排序（PlanActionCard 的 onReorder 回调）──
  // RecordActionCard 的 onReorder 会打开 ReorderSheet
  // 我们用一个 state 记下要排序的索引，然后打开 ReorderSheet

  if (status === 'loading') return null;

  // 首次加载中（尚未加载过且草稿不存在）
  if (!draft && !loadedPlanId) {
    return (
      <div className="app-container">
        <DetailHeader title="训练" />
        <div className="detail-content">
          <p style={{ textAlign: 'center', color: '#9ca3af', padding: '40px 0' }}>加载中...</p>
        </div>
      </div>
    );
  }

  // 草稿已被清除（放弃/提交后），等待导航
  if (!draft) return null;

  return (
    <div className="app-container">
      <DetailHeader
        title={draft.name}
        onBack={handleBack}
        rightAction={
          <button onClick={handleSubmit} disabled={submitting} style={{ ...styles.submitBtn, opacity: submitting ? 0.6 : 1 }}>
            {submitting ? '提交中...' : '提交'}
          </button>
        }
      />

      <div className="detail-content">
        {/* 训练名称 */}
        <div style={styles.nameRow}>
          {editingName ? (
            <div style={{ display: 'flex', gap: '8px', flex: 1 }}>
              <input type="text" value={editNameValue} onChange={(e) => setEditNameValue(e.target.value)}
                style={styles.nameInput} autoFocus onBlur={confirmEditName} onKeyDown={(e) => { if (e.key === 'Enter') confirmEditName(); }} />
              <button onClick={confirmEditName} style={styles.nameConfirmBtn}>确定</button>
            </div>
          ) : (
            <>
              <span style={styles.recordName}>{draft.name}</span>
              <button onClick={startEditName} style={styles.editNameBtn}>✎</button>
            </>
          )}
        </div>

        {/* 动作列表 */}
        {draft.movements.map((m, idx) => (
          <RecordActionCard
            key={`${m.movementId}-${idx}`}
            movement={m}
            onUpdate={(updated) => updateMovement(idx, updated)}
            onDelete={() => deleteMovement(idx)}
            onReorder={() => setShowReorder(true)}
          />
        ))}

        <button onClick={() => setShowPicker(true)} style={styles.addMovementBtn}>
          + 添加动作
        </button>

        {/* 训练笔记 */}
        <div style={styles.noteRow}>
          <textarea
            value={draft.note || ''}
            onChange={(e) => {
              if (e.target.value.length <= 180) {
                draftStore.updateDraft({ note: e.target.value });
              }
            }}
            placeholder="训练笔记（选填，最多180字）"
            style={styles.noteInput}
            rows={3}
          />
          <span style={styles.noteCounter}>{(draft.note || '').length}/180</span>
        </div>
      </div>

      {/* 动作选择器 */}
      <ActionPickerSheet
        open={showPicker}
        selectedIds={draft.movements.map((m) => m.movementId)}
        onSelect={addMovement}
        onCreateNew={() => { setShowPicker(false); setShowCreateAction(true); }}
        onClose={() => setShowPicker(false)}
      />

      {showReorder && (
        <ReorderSheet
          open={showReorder}
          items={draft.movements.map((m) => ({ id: m.movementId, name: m.movementName }))}
          onConfirm={(ids) => { handleReorderConfirm(ids); setShowReorder(false); }}
          onClose={() => setShowReorder(false)}
        />
      )}

      <ActionSheet
        open={showCreateAction}
        mode="create" movement={null}
        onClose={() => setShowCreateAction(false)}
        onEdit={() => {}}
        onSave={handleCreateAction}
        onDelete={async () => {}}
      />

      {/* 退出确认 */}
      <ConfirmDialog
        open={showExitDialog}
        title="离开训练"
        message="当前训练尚未提交，请选择操作："
        confirmText="放弃本次训练"
        cancelText="暂时离开"
        danger
        onConfirm={handleAbandon}
        onCancel={handleLeaveTemporarily}
      />

      {/* 提交确认（未全部完成时） */}
      <ConfirmDialog
        open={showSubmitConfirm}
        title="结束训练？"
        message="还有未完成的训练组，确认要结束本次训练吗？"
        confirmText="结束训练"
        cancelText="取消"
        onConfirm={() => { doSubmit(); }}
        onCancel={() => setShowSubmitConfirm(false)}
      />
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  nameRow: {
    display: 'flex', alignItems: 'center', gap: '8px',
    marginBottom: '16px', paddingBottom: '12px',
    borderBottom: '1px solid #e5e7eb',
  },
  recordName: { fontSize: '1.125rem', fontWeight: 700, color: '#1a1a2e', flex: 1 },
  editNameBtn: {
    background: 'none', border: 'none', fontSize: '1.125rem',
    color: '#4f46e5', cursor: 'pointer', padding: '4px',
  },
  nameInput: {
    flex: 1, padding: '8px 12px', borderRadius: '8px',
    border: '1px solid #4f46e5', fontSize: '1rem', fontWeight: 600,
    outline: 'none', boxSizing: 'border-box',
  },
  nameConfirmBtn: {
    padding: '8px 16px', borderRadius: '8px', border: 'none',
    backgroundColor: '#4f46e5', color: '#fff', fontSize: '0.875rem', fontWeight: 600,
  },
  noteRow: {
    marginBottom: '16px', position: 'relative',
  },
  noteInput: {
    width: '100%', padding: '12px', borderRadius: '10px',
    border: '1px solid #d1d5db', fontSize: '0.875rem',
    color: '#374151', resize: 'none', outline: 'none',
    boxSizing: 'border-box', fontFamily: 'inherit',
  },
  noteCounter: {
    position: 'absolute', bottom: '8px', right: '10px',
    fontSize: '0.75rem', color: '#9ca3af',
  },
  addMovementBtn: {
    width: '100%', padding: '14px', borderRadius: '12px',
    border: '2px dashed #d1d5db', backgroundColor: '#fff',
    color: '#6b7280', fontSize: '0.9375rem', fontWeight: 500, cursor: 'pointer',
  },
  submitBtn: { padding: '8px 16px', borderRadius: '8px', backgroundColor: '#fff', color: '#4f46e5', fontSize: '0.875rem', fontWeight: 600, border: '1px solid #4f46e5', cursor: 'pointer' },
};

