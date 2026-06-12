import { useSession, signOut } from 'next-auth/react';
import { useRouter } from 'next/router';
import { useEffect } from 'react';

export default function Dashboard() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
    }
  }, [status, router]);

  if (status === 'loading') {
    return (
      <div style={styles.container}>
        <p style={styles.loading}>加载中...</p>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  return (
    <div style={styles.container}>
      <main style={styles.main}>
        <h1 style={styles.title}>仪表盘</h1>
        <div style={styles.card}>
          <p style={styles.greeting}>
            欢迎回来{session.user?.name ? `，${session.user.name}` : ''}！
          </p>
          <div style={styles.info}>
            <p>
              <strong>邮箱：</strong>
              {session.user?.email}
            </p>
            <p>
              <strong>用户 ID：</strong>
              {session.user?.id}
            </p>
          </div>
          <button
            onClick={() => signOut({ callbackUrl: '/' })}
            style={styles.button}
          >
            退出登录
          </button>
        </div>
      </main>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: '100vh',
    padding: '1rem',
  },
  main: {
    width: '100%',
    maxWidth: '600px',
    textAlign: 'center',
  },
  title: {
    fontSize: '2rem',
    fontWeight: 700,
    color: '#1a1a2e',
    marginBottom: '1.5rem',
  },
  card: {
    backgroundColor: '#fff',
    padding: '2rem',
    borderRadius: '0.75rem',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
  },
  greeting: {
    fontSize: '1.25rem',
    fontWeight: 600,
    color: '#1a1a2e',
    marginBottom: '1rem',
  },
  info: {
    textAlign: 'left',
    marginBottom: '1.5rem',
    lineHeight: 2,
    color: '#374151',
  },
  button: {
    padding: '0.75rem 2rem',
    backgroundColor: '#ef4444',
    color: '#fff',
    border: 'none',
    borderRadius: '0.375rem',
    fontSize: '1rem',
    fontWeight: 600,
    cursor: 'pointer',
  },
  loading: {
    fontSize: '1.125rem',
    color: '#6b7280',
  },
};
