import { useState, useRef, useCallback } from 'react';

interface ReorderSheetProps {
  open: boolean;
  items: { id: string; name: string }[];
  onConfirm: (ordered: string[]) => void;
  onClose: () => void;
}

export default function ReorderSheet({ open, items, onConfirm, onClose }: ReorderSheetProps) {
  const [list, setList] = useState(items);
  const dragIdx = useRef<number | null>(null);
  const overIdx = useRef<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  if (!open) return null;

  const moveItem = useCallback((from: number, to: number) => {
    if (from === to) return;
    const newList = [...list];
    const [moved] = newList.splice(from, 1);
    newList.splice(to, 0, moved);
    setList(newList);
  }, [list]);

  // HTML5 拖拽
  const handleDragStart = (idx: number) => {
    dragIdx.current = idx;
  };

  const handleDragOver = (e: React.DragEvent, idx: number) => {
    e.preventDefault();
    overIdx.current = idx;
    setDragOverIndex(idx);
  };

  const handleDrop = () => {
    const from = dragIdx.current;
    const to = overIdx.current;
    if (from !== null && to !== null) {
      moveItem(from, to);
    }
    dragIdx.current = null;
    overIdx.current = null;
    setDragOverIndex(null);
  };

  // 触摸拖拽
  const handleTouchStart = (idx: number) => {
    dragIdx.current = idx;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (dragIdx.current === null || !listRef.current) return;
    const touch = e.touches[0];
    const items = listRef.current.querySelectorAll('[data-reorder-item]');
    for (let i = 0; i < items.length; i++) {
      const rect = items[i].getBoundingClientRect();
      if (touch.clientY >= rect.top && touch.clientY <= rect.bottom) {
        if (i !== dragIdx.current) {
          overIdx.current = i;
          setDragOverIndex(i);
          moveItem(dragIdx.current, i);
          dragIdx.current = i;
        }
        break;
      }
    }
  };

  const handleTouchEnd = () => {
    dragIdx.current = null;
    overIdx.current = null;
    setDragOverIndex(null);
  };

  return (
    <>
      <div style={styles.overlay} onClick={onClose} />
      <div style={styles.sheet}>
        <div style={styles.header}>
          <span style={styles.title}>调整顺序</span>
          <button onClick={onClose} style={styles.closeBtn}>✕</button>
        </div>
        <div ref={listRef} style={styles.list}>
          {list.map((item, idx) => (
            <div
              key={item.id}
              data-reorder-item
              draggable
              onDragStart={() => handleDragStart(idx)}
              onDragOver={(e) => handleDragOver(e, idx)}
              onDrop={handleDrop}
              onDragEnd={handleDrop}
              onTouchStart={() => handleTouchStart(idx)}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              style={{
                ...styles.item,
                border: dragOverIndex === idx ? '2px dashed #4f46e5' : 'none',
                borderRadius: dragOverIndex === idx ? '10px' : '0',
                opacity: dragOverIndex === idx ? 0.6 : 1,
              }}
            >
              <span style={styles.dragIcon}>⋮⋮</span>
              <span>{item.name}</span>
            </div>
          ))}
        </div>
        <button
          onClick={() => { onConfirm(list.map((i) => i.id)); onClose(); }}
          style={styles.confirmBtn}
        >
          确定
        </button>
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
    position: 'fixed', left: 0, right: 0, bottom: 0,
    maxWidth: '480px', margin: '0 auto',
    backgroundColor: '#fff', borderRadius: '20px 20px 0 0',
    zIndex: 301, display: 'flex', flexDirection: 'column',
    maxHeight: '60vh',
  },
  header: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '16px 20px', borderBottom: '1px solid #e5e7eb', flexShrink: 0,
  },
  title: { fontSize: '1rem', fontWeight: 600, color: '#1a1a2e' },
  closeBtn: { background: 'none', border: 'none', fontSize: '1.125rem', color: '#6b7280', padding: '4px' },
  list: { flex: 1, overflowY: 'auto', padding: '8px 0' },
  item: {
    display: 'flex', alignItems: 'center', gap: '12px',
    padding: '14px 20px', fontSize: '1rem', color: '#1a1a2e',
    cursor: 'grab', backgroundColor: '#fff',
  },
  dragIcon: { color: '#9ca3af', fontSize: '1.125rem', letterSpacing: '-2px' },
  confirmBtn: {
    margin: '12px 20px 20px', padding: '14px', borderRadius: '12px',
    backgroundColor: '#4f46e5', color: '#fff', fontSize: '1rem',
    fontWeight: 600, border: 'none', flexShrink: 0,
  },
};
