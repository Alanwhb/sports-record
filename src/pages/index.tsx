import { useSession } from 'next-auth/react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { useState, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import type { InferGetServerSidePropsType } from 'next';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import BottomNav from '@/components/BottomNav';
import { useTrainingDraft } from '@/stores/training-draft';

// 动态导入弹窗组件
const PlanDetailModal = dynamic(() => import('@/components/PlanDetailModal'), { ssr: false });
const ConfirmDialog = dynamic(() => import('@/components/ConfirmDialog'), { ssr: false });

const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日'];

interface Plan {
  id: string;
  name: string;
  sortOrder: number;
  fitnessMovements: { id: string; movement: { id: string; name: string }; sets: { id: string }[] }[];
}

export default function Home({ plans: initialPlans, weeklyDays: initialWeeklyDays }: InferGetServerSidePropsType<typeof getServerSideProps>) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [isManageMode, setIsManageMode] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [planList, setPlanList] = useState<Plan[]>(initialPlans);
  const [weeklyStatus, setWeeklyStatus] = useState<number[]>(initialWeeklyDays);
  const [loading, setLoading] = useState(status === 'authenticated' ? false : true);
  const [deleting, setDeleting] = useState(false);
  const [dragFromIndex, setDragFromIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [touchDragIndex, setTouchDragIndex] = useState<number | null>(null);
  const dragItem = useRef<number | null>(null);
  const dragOverItem = useRef<number | null>(null);
  const draft = useTrainingDraft((s) => s.draft);
  const draftExists = Boolean(draft?.planId);

  // ─── 客户端 session 状态同步 ────────────────────
  useEffect(() => {
    if (status !== 'loading') {
      setLoading(false);
    }
  }, [status]);

  if (status === 'loading' || (status === 'authenticated' && loading)) {
    return null;
  }

  if (status === 'unauthenticated') {
    return (
      <div className="app-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={styles.modal}>
          <div style={styles.modalIcon}>🔒</div>
          <h2 style={styles.modalTitle}>请先登录</h2>
          <p style={styles.modalDesc}>登录后可查看和管理训练计划</p>
          <button onClick={() => router.push('/login')} style={styles.modalBtn}>
            去登录
          </button>
        </div>
      </div>
    );
  }

  // ─── 删除计划 ──────────────────────────────────
  const handleDeletePlan = async () => {
    if (deleteTarget === null) return;
    setDeleting(true);
    try {
      await fetch('/api/fitnesses', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: deleteTarget }),
      });
      setPlanList((prev) => prev.filter((p) => p.id !== deleteTarget));
    } catch {
      // ignore
    } finally {
      setDeleteTarget(null);
      setDeleting(false);
    }
  };

  // ─── 拖动排序 ──────────────────────────────────

  const handleDragStart = (index: number) => {
    dragItem.current = index;
    setDragFromIndex(index);
  };

  const handleDragOver = (index: number) => {
    dragOverItem.current = index;
    setDragOverIndex(index);
  };

  const movePlan = (from: number, to: number) => {
    if (from === to) return;
    const newList = [...planList];
    const [moved] = newList.splice(from, 1);
    newList.splice(to, 0, moved);
    setPlanList(newList);

    const orders = newList.map((p, i) => ({ id: p.id, sortOrder: i }));
    fetch('/api/fitnesses', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orders }),
    }).catch(() => {
      fetch('/api/fitnesses')
        .then((r) => r.json())
        .then((data) => { if (data.fitnesses) setPlanList(data.fitnesses); })
        .catch(() => {});
    });
  };

  const handleDrop = () => {
    const from = dragItem.current;
    const to = dragOverItem.current;
    if (from !== null && to !== null) {
      movePlan(from, to);
    }
    dragItem.current = null;
    dragOverItem.current = null;
    setDragFromIndex(null);
    setDragOverIndex(null);
  };

  // 触摸拖拽
  const handleTouchStart = (index: number) => {
    if (!isManageMode) return;
    setTouchDragIndex(index);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchDragIndex === null) return;
    const touch = e.touches[0];
    const items = document.querySelectorAll('[data-plan-card]');
    for (let i = 0; i < items.length; i++) {
      const rect = items[i].getBoundingClientRect();
      if (touch.clientY >= rect.top && touch.clientY <= rect.bottom) {
        if (i !== touchDragIndex) {
          movePlan(touchDragIndex, i);
          setTouchDragIndex(i);
        }
        break;
      }
    }
  };

  const handleTouchEnd = () => {
    setTouchDragIndex(null);
  };

  // 拖动时的样式帮助函数
  const getCardStyle = (index: number): React.CSSProperties => {
    const base: React.CSSProperties = {
      ...styles.planCard,
      ...(isManageMode ? { cursor: 'grab' } : {}),
      transition: 'transform 0.15s, opacity 0.15s, box-shadow 0.15s',
    };

    // 被拖拽的源卡片：半透明 + 轻微缩小
    if (dragFromIndex === index) {
      base.opacity = 0.4;
      base.transform = 'scale(0.96)';
    }

    // 拖拽悬停目标：上方出现紫色指示线 + 背景色变化
    if (dragOverIndex === index && dragFromIndex !== null && dragFromIndex !== index) {
      base.borderTop = '3px solid #4f46e5';
      base.backgroundColor = '#f5f3ff';
      base.marginTop = '0';
      // 补偿 border 对间距的影响
      base.paddingTop = '13px';
    }

    // 触摸拖拽中：高亮阴影
    if (touchDragIndex === index) {
      base.boxShadow = '0 4px 16px rgba(79,70,229,0.3)';
      base.transform = 'scale(1.02)';
      base.position = 'relative';
      base.zIndex = 10;
    }

    return base;
  };

  const openPlanDetail = (plan: Plan) => {
    if (isManageMode) return;
    setSelectedPlan(plan);
  };

  // ─── 生成计划显示的统计 ──────────────────────────
  const planSummary = (plan: Plan) => {
    const movementCount = plan.fitnessMovements?.length || 0;
    const setCount = plan.fitnessMovements?.reduce(
      (sum, fm) => sum + (fm.sets?.length || 0),
      0
    ) || 0;
    return { movementCount, setCount };
  };

  return (
    <div className="app-container">
      {/* 固定顶部 header */}
      <div style={styles.header}>
        <span style={styles.headerTitle}>🐔🐢爱运动</span>
        {draftExists && (
          <button onClick={() => router.push(`/training/${draft!.planId}`)} style={styles.resumeBtn}>
            回到训练
          </button>
        )}
      </div>

      <div className="page-with-nav" style={{ paddingTop: 0 }}>
        {/* 本周运动情况 */}
        <Link href="/history" style={{ textDecoration: 'none', color: 'inherit' }}>
          <section style={styles.weeklySection}>
            <h2 style={styles.weeklyTitle}>本周训练</h2>
            <div style={styles.weeklyGrid}>
              {WEEKDAYS.map((day, i) => {
                const status = weeklyStatus[i] ?? 0;
                const isCompleted = status === 1;
                const isIncomplete = status === 2;
                return (
                  <div key={i} style={styles.weekItem}>
                    <div
                      style={{
                        ...styles.weekDot,
                        backgroundColor: isCompleted ? '#4f46e5' : '#e5e7eb',
                        ...(isIncomplete ? { border: '2px dashed #f59e0b', backgroundColor: '#fffbeb' } : {}),
                      }}
                    >
                      {isCompleted && <span style={styles.checkMark}>✓</span>}
                      {isIncomplete && <span style={styles.dashMark}>−</span>}
                    </div>
                    <span
                      style={{
                        ...styles.weekLabel,
                        color: isCompleted ? '#4f46e5' : isIncomplete ? '#f59e0b' : '#9ca3af',
                        fontWeight: isCompleted || isIncomplete ? 600 : 400,
                      }}
                    >
                      {day}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </Link>

        {/* 训练计划区域 */}
        <section style={styles.planSection}>
          <div style={styles.planHeader}>
            <h2 style={styles.planTitle}>训练计划</h2>
            <button
              onClick={() => setIsManageMode(!isManageMode)}
              style={styles.manageBtn}
            >
              {isManageMode ? '完成' : '管理'}
            </button>
          </div>

          {/* 计划列表 */}
          {planList.length === 0 ? (
            <p style={styles.emptyText}>暂无训练计划，点击右下角 + 新增</p>
          ) : (
            planList.map((plan, index) => {
              const { movementCount, setCount } = planSummary(plan);
              return (
                <div key={plan.id} data-plan-card
                  draggable={isManageMode}
                  onDragStart={() => handleDragStart(index)}
                  onDragOver={(e) => { e.preventDefault(); handleDragOver(index); }}
                  onDragEnd={handleDrop}
                  onDrop={handleDrop}
                  onTouchStart={() => handleTouchStart(index)}
                  onTouchMove={handleTouchMove}
                  onTouchEnd={handleTouchEnd}
                  onClick={() => openPlanDetail(plan)}
                  style={getCardStyle(index)}
                >
                  <div style={styles.planInfo}>
                    <div style={styles.planText}>
                      <span style={styles.planName}>{plan.name}</span>
                      <span style={styles.planMeta}>
                        {movementCount} 个动作 · 共 {setCount} 组
                      </span>
                    </div>
                    {isManageMode && (
                      <span
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteTarget(plan.id);
                        }}
                        style={styles.deleteIcon}
                      >
                        ✕
                      </span>
                    )}
                    {isManageMode && (
                      <span style={styles.dragIcon}>⋮⋮</span>
                    )}
                    {!isManageMode && <span style={styles.cardArrow}>›</span>}
                  </div>
                </div>
              );
            })
          )}
        </section>
      </div>

      {/* 浮动新增按钮 */}
      <Link href="/plan/edit" style={styles.fab}>
        +
      </Link>

      <BottomNav />

      {/* 计划详情弹窗 */}
      {selectedPlan && (
        <PlanDetailModal
          open={!!selectedPlan}
          plan={{
            id: selectedPlan.id,
            name: selectedPlan.name,
            fitnessMovements: selectedPlan.fitnessMovements,
          }}
          onClose={() => setSelectedPlan(null)}
        />
      )}

      {/* 删除确认弹窗 */}
      <ConfirmDialog
        open={deleteTarget !== null}
        title="确认删除"
        message="确定要删除此训练计划吗？此操作不可撤销。"
        confirmText={deleting ? '删除中...' : '删除'}
        cancelText="取消"
        danger
        onConfirm={handleDeletePlan}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  header: {
    position: 'sticky',
    top: 0,
    zIndex: 50,
    backgroundColor: '#4f46e5',
    padding: '14px 16px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontSize: '1.25rem',
    fontWeight: 700,
    color: '#fff',
  },
  resumeBtn: {
    padding: '6px 14px',
    borderRadius: '8px',
    backgroundColor: '#fff',
    color: '#4f46e5',
    fontSize: '0.8125rem',
    fontWeight: 600,
    border: 'none',
  },
  weeklySection: {
    backgroundColor: '#fff',
    padding: '20px 24px',
    margin: '16px 16px 0',
    borderRadius: '16px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
  },
  weeklyTitle: {
    fontSize: '1rem',
    fontWeight: 600,
    marginBottom: '16px',
    color: '#1a1a2e',
  },
  weeklyGrid: {
    display: 'flex',
    justifyContent: 'space-between',
  },
  weekItem: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '8px',
  },
  weekDot: {
    width: '36px',
    height: '36px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxSizing: 'border-box',
  },
  checkMark: {
    color: '#fff',
    fontSize: '1rem',
    fontWeight: 700,
  },
  dashMark: {
    color: '#f59e0b',
    fontSize: '1.125rem',
    fontWeight: 700,
  },
  weekLabel: {
    fontSize: '0.75rem',
  },
  planSection: {
    padding: '20px 16px 80px',
  },
  planHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '12px',
  },
  planTitle: {
    fontSize: '1.125rem',
    fontWeight: 600,
    color: '#1a1a2e',
  },
  manageBtn: {
    padding: '6px 16px',
    borderRadius: '20px',
    border: '1px solid #4f46e5',
    backgroundColor: '#fff',
    color: '#4f46e5',
    fontSize: '0.875rem',
    fontWeight: 500,
  },
  planCard: {
    backgroundColor: '#fff',
    padding: '16px',
    borderRadius: '12px',
    marginBottom: '12px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
    cursor: 'pointer',
  },
  planInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
  },
  planText: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  dragIcon: {
    color: '#9ca3af',
    fontSize: '1.25rem',
    letterSpacing: '-3px',
    cursor: 'grab',
  },
  planName: {
    fontSize: '1rem',
    fontWeight: 600,
    color: '#1a1a2e',
  },
  planMeta: {
    fontSize: '0.8125rem',
    color: '#6b7280',
  },
  deleteIcon: {
    color: '#ef4444',
    fontSize: '1.125rem',
    cursor: 'pointer',
    padding: '6px',
  },
  cardArrow: {
    color: '#9ca3af',
    fontSize: '1.25rem',
  },
  emptyText: {
    textAlign: 'center',
    color: '#9ca3af',
    padding: '40px 0',
    fontSize: '0.9375rem',
  },
  fab: {
    position: 'fixed',
    bottom: '80px',
    right: 'max(16px, calc(50vw - 224px))',
    width: '56px',
    height: '56px',
    borderRadius: '28px',
    backgroundColor: '#4f46e5',
    color: '#fff',
    fontSize: '1.75rem',
    fontWeight: 300,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    textDecoration: 'none',
    boxShadow: '0 4px 12px rgba(79,70,229,0.4)',
    zIndex: 50,
    border: 'none',
  },
  modal: {
    textAlign: 'center',
    padding: '40px 32px',
    backgroundColor: '#fff',
    borderRadius: '20px',
    boxShadow: '0 4px 24px rgba(0,0,0,0.10)',
    maxWidth: '320px',
    width: '90%',
  },
  modalIcon: {
    fontSize: '3rem',
    marginBottom: '16px',
  },
  modalTitle: {
    fontSize: '1.25rem',
    fontWeight: 700,
    color: '#1a1a2e',
    marginBottom: '8px',
  },
  modalDesc: {
    fontSize: '0.9375rem',
    color: '#6b7280',
    marginBottom: '24px',
    lineHeight: 1.5,
  },
  modalBtn: {
    width: '100%',
    padding: '14px',
    borderRadius: '12px',
    backgroundColor: '#4f46e5',
    color: '#fff',
    fontSize: '1rem',
    fontWeight: 600,
    border: 'none',
  },
};

export async function getServerSideProps(context: any) {
  const session = await getServerSession(context.req, context.res, authOptions);

  if (!session?.user?.id) {
    return { props: { plans: [], weeklyDays: [] } };
  }

  const now = new Date();
  const dayOfWeek = now.getDay();
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(now);
  monday.setDate(now.getDate() + mondayOffset);
  monday.setHours(0, 0, 0, 0);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);

  const [fitnesses, records] = await Promise.all([
    prisma.fitness.findMany({
      where: { userId: session.user.id, deletedAt: null },
      orderBy: { sortOrder: 'asc' },
      include: {
        fitnessMovements: {
          orderBy: { sortOrder: 'asc' },
          include: {
            movement: { select: { id: true, name: true } },
            sets: { select: { id: true } },
          },
        },
      },
    }),
    prisma.record.findMany({
      where: {
        userId: session.user.id,
        deletedAt: null,
        startedAt: { gte: monday, lte: sunday },
      },
      select: {
        startedAt: true,
        recordMovements: {
          select: {
            sets: { select: { isCompleted: true } },
          },
        },
      },
    }),
  ]);

  // 计算本周训练状态（同 /api/records/weekly 逻辑）
  const days: number[] = [0, 0, 0, 0, 0, 0, 0];
  for (const r of records) {
    const dateStr = r.startedAt.toISOString().slice(0, 10);
    const date = new Date(dateStr + 'T00:00:00');
    const diffDays = Math.round(
      (date.getTime() - monday.getTime()) / (1000 * 60 * 60 * 24)
    );
    if (diffDays < 0 || diffDays > 6) continue;

    const hasCompleted = r.recordMovements.some((rm) =>
      rm.sets.some((s) => s.isCompleted)
    );

    if (hasCompleted) {
      days[diffDays] = 1;
    } else if (days[diffDays] !== 1) {
      days[diffDays] = 2;
    }
  }

  return {
    props: {
      plans: JSON.parse(JSON.stringify(fitnesses)),
      weeklyDays: days,
    },
  };
}
