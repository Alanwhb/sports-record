import { useState, useEffect } from 'react';
import DetailHeader from '@/components/DetailHeader';

const WEEK_HEADERS = ['一', '二', '三', '四', '五', '六', '日'];
const MONTH_NAMES = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];

interface RecordSet {
  setNumber: number;
  reps: number;
  durationSeconds: number;
  weightKg: number;
  restSeconds: number;
  isCompleted: boolean;
}

interface RecordMovement {
  id: string;
  sortOrder: number;
  movement: { id: string; name: string; category: string };
  sets: RecordSet[];
}

interface HistoryRecord {
  id: string;
  name: string;
  startedAt: string;
  finishedAt: string | null;
  note?: string | null;
  isCompleted: boolean;
  recordMovements: RecordMovement[];
}

// ─── Tool: check if a record is fully completed ───────────
function isRecordFullyCompleted(r: HistoryRecord): boolean {
  if (!r.recordMovements || r.recordMovements.length === 0) return false;
  return r.recordMovements.every((rm) =>
    rm.sets.every((s) => s.isCompleted)
  );
}

// ─── Tool: get date string (YYYY-MM-DD) from a Date ──────
function toDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function History() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [records, setRecords] = useState<HistoryRecord[]>([]);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState(0);

  // ─── 获取当月记录 ──────────────────────────────
  useEffect(() => {
    fetch(`/api/records/monthly?year=${year}&month=${month}`)
      .then((r) => r.json())
      .then((data) => setRecords(data.records ?? []))
      .catch(() => setRecords([]));
  }, [year, month]);

  // ─── 月份切换 ──────────────────────────────────
  const goPrevMonth = () => {
    if (month === 1) { setYear((y) => y - 1); setMonth(12); }
    else setMonth((m) => m - 1);
    setSelectedDate(null);
  };

  const goNextMonth = () => {
    if (month === 12) { setYear((y) => y + 1); setMonth(1); }
    else setMonth((m) => m + 1);
    setSelectedDate(null);
  };

  // ─── 按日期分组 ──────────────────────────────────
  const recordsByDate: Record<string, HistoryRecord[]> = {};
  for (const r of records) {
    const ds = r.startedAt.slice(0, 10);
    if (!recordsByDate[ds]) recordsByDate[ds] = [];
    recordsByDate[ds].push(r);
  }

  // ─── 构建日历网格 ────────────────────────────────
  const firstDay = new Date(year, month - 1, 1);
  const lastDay = new Date(year, month, 0);
  const totalDays = lastDay.getDate();

  // getDay(): 0=Sun, 1=Mon …  → 我们周一为0
  let startOffset = firstDay.getDay() - 1;
  if (startOffset < 0) startOffset = 6; // 若1号是周日，偏移6

  const calendarCells: (number | null)[] = [];
  for (let i = 0; i < startOffset; i++) calendarCells.push(null);
  for (let d = 1; d <= totalDays; d++) calendarCells.push(d);
  // 补齐末尾空单元格使总数为7的倍数
  while (calendarCells.length % 7 !== 0) calendarCells.push(null);

  // ─── 选中日的记录 ────────────────────────────────
  const selectedRecords = selectedDate ? recordsByDate[selectedDate] || [] : [];

  // ─── 渲染详情弹窗 ────────────────────────────────
  const renderDetailSheet = () => {
    if (!selectedDate || selectedRecords.length === 0) return null;

    const record = selectedRecords[activeTab];

    return (
      <div style={styles.overlay} onClick={() => setSelectedDate(null)}>
        <div style={styles.sheet} onClick={(e) => e.stopPropagation()}>
          {/* 拖拽指示条 */}
          <div style={styles.sheetHandle} />

          {/* 日期标题 */}
          <div style={styles.sheetDate}>{selectedDate}</div>

          {/* Tab（多条记录时显示） */}
          {selectedRecords.length > 1 && (
            <div style={styles.tabBar}>
              {selectedRecords.map((r, i) => (
                <button
                  key={r.id}
                  onClick={() => setActiveTab(i)}
                  style={{
                    ...styles.tab,
                    ...(i === activeTab ? styles.tabActive : {}),
                  }}
                >
                  {r.name}
                </button>
              ))}
            </div>
          )}

          {/* 记录详情 */}
          <div style={styles.sheetBody}>
            <h3 style={styles.recordName}>{record.name}</h3>

            {record.recordMovements.map((rm, mi) => (
              <div key={rm.id} style={styles.movementBlock}>
                <div style={styles.movementHeader}>
                  <span style={styles.movementName}>
                    {mi + 1}. {rm.movement.name}
                  </span>
                  <span style={styles.movementMeta}>
                    {rm.movement.category === 'time' ? '计时' : '计数'} · {rm.sets.length} 组
                  </span>
                </div>

                {/* 组表头 */}
                <div style={styles.setTable}>
                  <div style={styles.setRow}>
                    <span style={{ ...styles.setCell, ...styles.setHeader }}>组号</span>
                    {rm.movement.category === 'time' ? (
                      <span style={{ ...styles.setCell, ...styles.setHeader }}>时长(s)</span>
                    ) : (
                      <>
                        <span style={{ ...styles.setCell, ...styles.setHeader }}>重量(kg)</span>
                        <span style={{ ...styles.setCell, ...styles.setHeader }}>次数</span>
                      </>
                    )}
                    <span style={{ ...styles.setCell, ...styles.setHeader }}>状态</span>
                  </div>

                  {rm.sets.map((s) => (
                    <div key={s.setNumber} style={styles.setRow}>
                      <span style={styles.setCell}>{s.setNumber}</span>
                      {rm.movement.category === 'time' ? (
                        <span style={styles.setCell}>{s.durationSeconds}</span>
                      ) : (
                        <>
                          <span style={styles.setCell}>{s.weightKg}</span>
                          <span style={styles.setCell}>{s.reps}</span>
                        </>
                      )}
                      <span style={{
                        ...styles.setCell,
                        color: s.isCompleted ? '#10b981' : '#9ca3af',
                        fontWeight: 600,
                      }}>
                        {s.isCompleted ? '✓' : '−'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}

            {/* 训练笔记 */}
          {record.note && (
            <div style={styles.noteBlock}>
              <span style={styles.noteLabel}>训练笔记</span>
              <p style={styles.noteText}>{record.note}</p>
            </div>
          )}

          {/* 完成状态 */}
            <div style={{
              ...styles.completionBadge,
              backgroundColor: isRecordFullyCompleted(record) ? '#ecfdf5' : '#fef2f2',
              color: isRecordFullyCompleted(record) ? '#10b981' : '#ef4444',
            }}>
              {isRecordFullyCompleted(record) ? '✅ 训练已完成' : '⚠️ 训练未完成'}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="app-container">
      <DetailHeader title="历史训练记录" />

      {/* 月历导航 */}
      <div style={styles.monthPicker}>
        <button onClick={goPrevMonth} style={styles.monthArrowBtn}>‹</button>
        <span style={styles.monthLabel}>{year} 年 {MONTH_NAMES[month - 1]}</span>
        <button onClick={goNextMonth} style={styles.monthArrowBtn}>›</button>
      </div>

      {/* 日历 */}
      <div style={styles.calendar}>
        {/* 星期头 */}
        <div style={styles.calGrid}>
          {WEEK_HEADERS.map((h) => (
            <div key={h} style={styles.weekHeader}>{h}</div>
          ))}
          {calendarCells.map((day, i) => {
            if (day === null) return <div key={`e-${i}`} />;

            const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const dayRecords = recordsByDate[dateStr];
            const hasRecords = !!dayRecords && dayRecords.length > 0;
            const anyHasCompleted = hasRecords && dayRecords!.some((r) =>
              r.recordMovements.some((rm) => rm.sets.some((s) => s.isCompleted))
            );
            const isSelected = selectedDate === dateStr;
            const isToday = dateStr === toDateStr(new Date());

            return (
              <button
                key={dateStr}
                onClick={() => {
                  if (hasRecords) {
                    setSelectedDate(dateStr);
                    setActiveTab(0);
                  }
                }}
                style={{
                  ...styles.dayCell,
                  ...(isSelected ? styles.dayCellSelected : {}),
                  ...(hasRecords ? { cursor: 'pointer' } : {}),
                }}
                disabled={!hasRecords}
              >
                <span style={{
                  ...styles.dayNum,
                  ...(isToday ? styles.dayNumToday : {}),
                  ...(isSelected ? styles.dayNumSelected : {}),
                }}>
                  {day}
                </span>
                {hasRecords && (
                  <span style={{
                    ...styles.dayDot,
                    backgroundColor: anyHasCompleted ? '#10b981' : '#9ca3af',
                  }} />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 选中日期无记录提示 */}
      {selectedDate && selectedRecords.length === 0 && (
        <p style={styles.emptyHint}>该日无训练记录</p>
      )}

      {/* 详情弹窗 */}
      {renderDetailSheet()}
    </div>
  );
}

// ─── 样式 ─────────────────────────────────────────
const styles: Record<string, React.CSSProperties> = {
  monthPicker: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    gap: '20px',
    padding: '14px 16px',
    backgroundColor: '#fff',
    borderBottom: '1px solid #e5e7eb',
  },
  monthArrowBtn: {
    background: 'none',
    border: 'none',
    fontSize: '1.5rem',
    color: '#4f46e5',
    cursor: 'pointer',
    padding: '4px 8px',
    lineHeight: 1,
  },
  monthLabel: {
    fontSize: '1.0625rem',
    fontWeight: 600,
    color: '#1a1a2e',
    minWidth: '140px',
    textAlign: 'center',
  },
  calendar: {
    backgroundColor: '#fff',
    padding: '12px 12px 16px',
    margin: '0 0 12px',
  },
  calGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(7, 1fr)',
    gap: '2px',
  },
  weekHeader: {
    textAlign: 'center',
    fontSize: '0.75rem',
    fontWeight: 500,
    color: '#9ca3af',
    padding: '4px 0 8px',
  },
  dayCell: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '4px',
    padding: '6px 0',
    border: 'none',
    background: 'none',
    borderRadius: '8px',
    cursor: 'default',
    transition: 'background 0.15s',
    position: 'relative',
  },
  dayCellSelected: {
    backgroundColor: '#eef2ff',
  },
  dayNum: {
    fontSize: '0.8125rem',
    fontWeight: 400,
    color: '#374151',
    width: '28px',
    height: '28px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '50%',
  },
  dayNumToday: {
    backgroundColor: '#4f46e5',
    color: '#fff',
    fontWeight: 700,
  },
  dayNumSelected: {
    fontWeight: 700,
  },
  dayDot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    display: 'block',
  },
  loadingHint: {
    textAlign: 'center',
    color: '#9ca3af',
    fontSize: '0.8125rem',
    padding: '8px',
  },
  emptyHint: {
    textAlign: 'center',
    color: '#9ca3af',
    fontSize: '0.875rem',
    padding: '24px',
  },

  // ─── 弹窗 ────────────────────────────
  overlay: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(0,0,0,0.35)',
    zIndex: 200,
    display: 'flex',
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  sheet: {
    width: '100%',
    maxWidth: '480px',
    margin: '0 auto',
    backgroundColor: '#f5f7fa',
    borderRadius: '20px 20px 0 0',
    height: '66.67vh',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    position: 'relative',
  },
  sheetHandle: {
    width: '36px',
    height: '4px',
    borderRadius: '2px',
    backgroundColor: '#d1d5db',
    margin: '10px auto 4px',
    flexShrink: 0,
  },
  sheetDate: {
    textAlign: 'center',
    fontSize: '0.8125rem',
    color: '#6b7280',
    padding: '4px 16px 8px',
    flexShrink: 0,
  },
  tabBar: {
    display: 'flex',
    gap: '0',
    padding: '0 16px',
    borderBottom: '1px solid #e5e7eb',
    flexShrink: 0,
    overflowX: 'auto',
    scrollbarWidth: 'none',
  },
  tab: {
    flexShrink: 0,
    padding: '10px 16px',
    fontSize: '0.875rem',
    fontWeight: 500,
    color: '#6b7280',
    background: 'none',
    border: 'none',
    borderBottom: '2px solid transparent',
    cursor: 'pointer',
  },
  tabActive: {
    color: '#4f46e5',
    borderBottomColor: '#4f46e5',
  },
  sheetBody: {
    flex: 1,
    overflowY: 'auto',
    padding: '16px',
    WebkitOverflowScrolling: 'touch',
  },
  recordName: {
    fontSize: '1.125rem',
    fontWeight: 700,
    color: '#1a1a2e',
    marginBottom: '16px',
  },
  movementBlock: {
    marginBottom: '16px',
    backgroundColor: '#fff',
    borderRadius: '12px',
    padding: '14px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
  },
  movementHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '10px',
  },
  movementName: {
    fontSize: '0.9375rem',
    fontWeight: 600,
    color: '#1a1a2e',
  },
  movementMeta: {
    fontSize: '0.75rem',
    color: '#9ca3af',
  },
  setTable: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1px',
    backgroundColor: '#f3f4f6',
    borderRadius: '8px',
    overflow: 'hidden',
  },
  setRow: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr 1fr 1fr',
    backgroundColor: '#fff',
    padding: '8px 10px',
  },
  setHeader: {
    fontSize: '0.75rem',
    fontWeight: 600,
    color: '#6b7280',
  },
  setCell: {
    fontSize: '0.8125rem',
    color: '#374151',
    textAlign: 'center',
  },
  noteBlock: {
    backgroundColor: '#fff',
    borderRadius: '12px',
    padding: '14px',
    marginBottom: '12px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
  },
  noteLabel: {
    fontSize: '0.8125rem',
    fontWeight: 600,
    color: '#6b7280',
    display: 'block',
    marginBottom: '6px',
  },
  noteText: {
    fontSize: '0.875rem',
    color: '#374151',
    lineHeight: 1.6,
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
  },
  completionBadge: {
    textAlign: 'center',
    padding: '12px',
    borderRadius: '10px',
    fontSize: '0.9375rem',
    fontWeight: 600,
    marginTop: '8px',
  },
};
