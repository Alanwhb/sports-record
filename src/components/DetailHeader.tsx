import { useRouter } from 'next/router';
import type { ReactNode } from 'react';

interface DetailHeaderProps {
  title: string;
  rightAction?: ReactNode;
  onBack?: () => void;
}

export default function DetailHeader({ title, rightAction, onBack }: DetailHeaderProps) {
  const router = useRouter();

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      router.back();
    }
  };

  return (
    <div className="detail-header">
      <button className="back-btn" onClick={handleBack}>
        ‹ 返回
      </button>
      <span className="page-title" style={{ flex: 1 }}>{title}</span>
      {rightAction && <div style={styles.rightAction}>{rightAction}</div>}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  rightAction: {
    flexShrink: 0,
  },
};
