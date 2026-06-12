interface RestTimePickerProps {
  open: boolean;
  value: number;
  onSelect: (seconds: number) => void;
  onClose: () => void;
}

const OPTIONS = Array.from({ length: 11 }, (_, i) => (i + 2) * 10); // 20~120

export default function RestTimePicker({ open, value, onSelect, onClose }: RestTimePickerProps) {
  if (!open) return null;

  return (
    <>
      <div style={styles.overlay} onClick={onClose} />
      <div style={styles.sheet}>
        <div style={styles.header}>
          <span style={styles.title}>选择休息时间</span>
          <button onClick={onClose} style={styles.closeBtn}>✕</button>
        </div>
        <div style={styles.list}>
          {OPTIONS.map((sec) => (
            <button
              key={sec}
              onClick={() => { onSelect(sec); onClose(); }}
              style={{
                ...styles.option,
                backgroundColor: value === sec ? '#eef2ff' : '#fff',
                color: value === sec ? '#4f46e5' : '#1a1a2e',
                fontWeight: value === sec ? 700 : 400,
              }}
            >
              {sec} s
            </button>
          ))}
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
    position: 'fixed', left: 0, right: 0, bottom: 0,
    maxWidth: '480px', margin: '0 auto',
    backgroundColor: '#fff', borderRadius: '20px 20px 0 0',
    zIndex: 301, maxHeight: '50vh', display: 'flex', flexDirection: 'column',
  },
  header: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '16px 20px', borderBottom: '1px solid #e5e7eb', flexShrink: 0,
  },
  title: { fontSize: '1rem', fontWeight: 600, color: '#1a1a2e' },
  closeBtn: { background: 'none', border: 'none', fontSize: '1.125rem', color: '#6b7280', padding: '4px' },
  list: { overflowY: 'auto', padding: '8px 0', flex: 1 },
  option: {
    width: '100%', padding: '14px 20px', border: 'none', fontSize: '1rem',
    textAlign: 'left', cursor: 'pointer', backgroundColor: '#fff',
  },
};
