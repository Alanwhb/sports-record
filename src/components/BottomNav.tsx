import Link from 'next/link';
import { useRouter } from 'next/router';

const navItems = [
  { href: '/actions', label: '动作', icon: '🏋️' },
  { href: '/', label: '首页', icon: '🏠' },
  { href: '/profile', label: '用户', icon: '👤' },
];

export default function BottomNav() {
  const router = useRouter();

  const isActive = (href: string) => {
    if (href === '/') return router.pathname === '/';
    return router.pathname.startsWith(href);
  };

  return (
    <nav className="bottom-nav">
      {navItems.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={isActive(item.href) ? 'active' : ''}
        >
          <span className="nav-icon">{item.icon}</span>
          <span>{item.label}</span>
        </Link>
      ))}
    </nav>
  );
}
