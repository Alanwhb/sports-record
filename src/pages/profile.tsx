import { useSession, signOut } from 'next-auth/react';
import { useRouter } from 'next/router';
import Image from 'next/image';
import BottomNav from '@/components/BottomNav';

export default function Profile() {
  const { data: session } = useSession();
  const router = useRouter();

  const handleLogout = async () => {
    await signOut({ redirect: false });
    router.push('/login');
  };

  const handleLogin = () => {
    router.push('/login');
  };

  return (
    <div className="app-container">
      <div className="page-with-nav">
        {/* 上三分之一：头像 + 欢迎语 */}
        <div style={styles.hero}>
          <div style={styles.avatarWrapper}>
            <Image
              src="/default-avatar.svg"
              alt="默认头像"
              width={100}
              height={100}
              priority
            />
          </div>

          {session?.user ? (
            <h1 style={styles.greeting}>
              Hi{session.user.name ? ` ${session.user.name}` : ''}
            </h1>
          ) : (
            <p style={styles.guestText}>欢迎使用，请登录</p>
          )}
        </div>

        {/* 操作按钮 */}
        <div style={styles.actions}>
          {session ? (
            <button onClick={handleLogout} style={styles.logoutBtn}>
              退出登录
            </button>
          ) : (
            <button onClick={handleLogin} style={styles.loginBtn}>
              登录
            </button>
          )}
        </div>
      </div>
      <BottomNav />
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  hero: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '40vh',
    padding: '32px 16px',
    backgroundColor: '#fff',
    borderBottom: '1px solid #e5e7eb',
  },
  avatarWrapper: {
    width: '100px',
    height: '100px',
    borderRadius: '50%',
    overflow: 'hidden',
    marginBottom: '20px',
  },
  greeting: {
    fontSize: '1.5rem',
    fontWeight: 700,
    color: '#1a1a2e',
    textAlign: 'center',
  },
  guestText: {
    fontSize: '1.125rem',
    color: '#6b7280',
    textAlign: 'center',
  },
  actions: {
    padding: '24px 16px',
  },
  loginBtn: {
    width: '100%',
    padding: '14px',
    borderRadius: '12px',
    backgroundColor: '#4f46e5',
    color: '#fff',
    fontSize: '1rem',
    fontWeight: 600,
    border: 'none',
  },
  logoutBtn: {
    width: '100%',
    padding: '14px',
    borderRadius: '12px',
    backgroundColor: '#fff',
    color: '#ef4444',
    fontSize: '1rem',
    fontWeight: 600,
    border: '1px solid #ef4444',
  },
};
