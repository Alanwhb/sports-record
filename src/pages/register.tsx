import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import DetailHeader from '@/components/DetailHeader';

export default function Register() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.message);
        setLoading(false);
        return;
      }

      const result = await signIn('credentials', {
        email,
        password,
        redirect: false,
      });

      if (result?.error) {
        setError('注册成功，但自动登录失败，请手动登录');
        setLoading(false);
        return;
      }

      router.push('/');
    } catch {
      setError('注册失败，请稍后重试');
      setLoading(false);
    }
  };

  return (
    <div className="app-container">
      <DetailHeader title="注册" />

      <div className="detail-content">
        <form onSubmit={handleSubmit} style={styles.form}>
          {error && <p style={styles.error}>{error}</p>}

          <div style={styles.field}>
            <label htmlFor="name" style={styles.label}>昵称（可选）</label>
            <input
              id="name" type="text" value={name}
              onChange={(e) => setName(e.target.value)}
              style={styles.input} placeholder="请输入昵称"
            />
          </div>

          <div style={styles.field}>
            <label htmlFor="email" style={styles.label}>邮箱</label>
            <input
              id="email" type="email" value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={styles.input} required placeholder="请输入邮箱"
            />
          </div>

          <div style={styles.field}>
            <label htmlFor="password" style={styles.label}>密码</label>
            <input
              id="password" type="password" value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={styles.input} required minLength={6} placeholder="至少 6 位密码"
            />
          </div>

          <button type="submit" style={styles.button} disabled={loading}>
            {loading ? '注册中...' : '注册'}
          </button>

          <p style={styles.footer}>
            已有账号？<Link href="/login">去登录</Link>
          </p>
        </form>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  form: { padding: '24px 0' },
  field: { marginBottom: '1rem' },
  label: { display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.375rem', color: '#374151' },
  input: { width: '100%', padding: '12px', border: '1px solid #d1d5db', borderRadius: '8px', fontSize: '1rem', outline: 'none', boxSizing: 'border-box' },
  button: { width: '100%', padding: '14px', backgroundColor: '#4f46e5', color: '#fff', border: 'none', borderRadius: '12px', fontSize: '1rem', fontWeight: 600, marginTop: '0.5rem' },
  error: { color: '#dc2626', fontSize: '0.875rem', textAlign: 'center', marginBottom: '1rem' },
  footer: { textAlign: 'center', marginTop: '1rem', fontSize: '0.875rem', color: '#6b7280' },
};
