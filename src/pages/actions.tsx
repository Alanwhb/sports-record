import { useSession } from 'next-auth/react';
import { useRouter } from 'next/router';
import { useState } from 'react';
import useSWR from 'swr';
import dynamic from 'next/dynamic';
import BottomNav from '@/components/BottomNav';
import { fetcher } from '@/lib/fetcher';
import type { Movement } from '@prisma/client';

// 动态导入弹窗组件 — 首屏不加载
const ActionSheet = dynamic(() => import('@/components/ActionSheet'), { ssr: false });

type SheetMode = 'view' | 'edit' | 'create';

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
  chest: '胸部',
  shoulder: '肩部',
  back: '背部',
  abdomen: '腹部',
  arm: '手臂',
  leg: '腿部',
  body: '全身',
};

export default function Actions() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [activeFilter, setActiveFilter] = useState('all');

  // 滑窗状态
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetMode, setSheetMode] = useState<SheetMode>('create');
  const [selectedMovement, setSelectedMovement] = useState<Movement | null>(null);

  // 使用 SWR 获取动作列表（自动缓存 & 去重 & 后台刷新）
  const { data, error, mutate } = useSWR<{ movements: Movement[] }>(
    status === 'authenticated' ? '/api/movements' : null,
    fetcher
  );
  const movements: Movement[] = data?.movements ?? [];
  const loading = !data && !error;

  // 前端筛选
  const filteredMovements =
    activeFilter === 'all'
      ? movements
      : movements.filter((m) => m.area === activeFilter);

  // ─── 滑窗操作 ───
  const openCreate = () => {
    setSelectedMovement(null);
    setSheetMode('create');
    setSheetOpen(true);
  };

  const openView = (m: Movement) => {
    setSelectedMovement(m);
    setSheetMode('view');
    setSheetOpen(true);
  };

  const switchToEdit = () => {
    setSheetMode('edit');
  };

  const closeSheet = () => {
    setSheetOpen(false);
    setSelectedMovement(null);
  };

  const handleSave = async (data: {
    name: string;
    area: string;
    category: string;
  }) => {
    if (sheetMode === 'create') {
      const res = await fetch('/api/movements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || '创建失败');
      }
    } else if (sheetMode === 'edit' && selectedMovement) {
      const res = await fetch('/api/movements', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: selectedMovement.id, ...data }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || '更新失败');
      }
    }
    await mutate();
  };

  const handleDelete = async (id: string) => {
    const res = await fetch('/api/movements', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || '删除失败');
    }
    await mutate();
  };

  if (status === 'loading') return null;
  if (status === 'unauthenticated') return null;

  return (
    <div className="app-container">
      <div className="page-with-nav">
        {/* 顶部固定区域 */}
        <div style={styles.stickyHeader}>
          {/* 标题 */}
          <div style={styles.header}>
            <h1 style={styles.title}>动作库</h1>
          </div>

          {/* 筛选行 */}
          <div style={styles.filterRow}>
            {FILTERS.map((f) => (
              <button
                key={f.key}
                onClick={() => setActiveFilter(f.key)}
                style={{
                  ...styles.filterTag,
                  backgroundColor:
                    activeFilter === f.key ? '#4f46e5' : '#fff',
                  color: activeFilter === f.key ? '#fff' : '#6b7280',
                  borderColor:
                    activeFilter === f.key ? '#4f46e5' : '#e5e7eb',
                }}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* 新增动作按钮 */}
          <div style={styles.addBtnWrapper}>
            <button onClick={openCreate} style={styles.addBtn}>
              + 新增动作
            </button>
          </div>
        </div>

        {/* 动作列表 */}
        <div style={styles.list}>
          {loading ? (
            <p style={styles.loadingText}>加载中...</p>
          ) : filteredMovements.length === 0 ? (
            <p style={styles.emptyText}>暂无动作</p>
          ) : (
            filteredMovements.map((m) => (
              <div
                key={m.id}
                onClick={() => openView(m)}
                style={styles.card}
              >
                <div style={styles.cardLeft}>
                  <span style={styles.cardName}>{m.name}</span>
                  <span style={styles.cardMeta}>
                    {AREA_LABELS[m.area] || m.area}
                  </span>
                </div>
                <span style={styles.cardArrow}>›</span>
              </div>
            ))
          )}
        </div>
      </div>

      <BottomNav />

      {/* 动作详情/编辑/新增滑窗 */}
      <ActionSheet
        open={sheetOpen}
        mode={sheetMode}
        movement={selectedMovement}
        onClose={closeSheet}
        onEdit={switchToEdit}
        onSave={handleSave}
        onDelete={handleDelete}
      />
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  stickyHeader: {
    position: 'sticky',
    top: 0,
    backgroundColor: '#f5f7fa',
    zIndex: 10,
    boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
  },
  header: {
    padding: '24px 16px 12px',
  },
  title: {
    fontSize: '1.5rem',
    fontWeight: 700,
    color: '#1a1a2e',
  },
  filterRow: {
    display: 'flex',
    gap: '8px',
    padding: '0 16px 16px',
    overflowX: 'auto',
    flexWrap: 'nowrap',
  },
  filterTag: {
    padding: '6px 16px',
    borderRadius: '20px',
    fontSize: '0.8125rem',
    fontWeight: 500,
    whiteSpace: 'nowrap',
    border: '1px solid #e5e7eb',
    cursor: 'pointer',
    transition: 'all 0.15s',
  },
  addBtnWrapper: {
    padding: '0 16px 12px',
  },
  addBtn: {
    width: '100%',
    padding: '14px',
    borderRadius: '12px',
    backgroundColor: '#4f46e5',
    color: '#fff',
    fontSize: '1rem',
    fontWeight: 600,
    border: 'none',
  },
  list: {
    padding: '0 16px',
    paddingBottom: '16px',
  },
  card: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: '16px',
    borderRadius: '12px',
    marginBottom: '8px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
    cursor: 'pointer',
  },
  cardLeft: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  cardName: {
    fontSize: '1rem',
    fontWeight: 600,
    color: '#1a1a2e',
  },
  cardMeta: {
    fontSize: '0.8125rem',
    color: '#6b7280',
  },
  cardArrow: {
    color: '#9ca3af',
    fontSize: '1.25rem',
  },
  loadingText: {
    textAlign: 'center',
    color: '#9ca3af',
    padding: '40px 0',
    fontSize: '0.9375rem',
  },
  emptyText: {
    textAlign: 'center',
    color: '#9ca3af',
    padding: '40px 0',
    fontSize: '0.9375rem',
  },
};
