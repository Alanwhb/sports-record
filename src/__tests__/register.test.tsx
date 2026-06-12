import { render, screen } from '@testing-library/react';
import Register from '../pages/register';

// Mock next/router
jest.mock('next/router', () => ({
  useRouter: () => ({
    push: jest.fn(),
    back: jest.fn(),
  }),
}));

// Mock next-auth/react
jest.mock('next-auth/react', () => ({
  signIn: jest.fn(),
  useSession: jest.fn(() => ({ data: null, status: 'unauthenticated' })),
}));

describe('Register Page', () => {
  it('渲染注册页面标题', () => {
    render(<Register />);
    const headings = screen.getAllByText('注册');
    expect(headings.length).toBeGreaterThanOrEqual(1);
  });

  it('渲染邮箱输入框', () => {
    render(<Register />);
    expect(screen.getByLabelText('邮箱')).toBeInTheDocument();
  });

  it('渲染密码输入框', () => {
    render(<Register />);
    expect(screen.getByLabelText('密码')).toBeInTheDocument();
  });

  it('渲染昵称输入框', () => {
    render(<Register />);
    expect(screen.getByLabelText('昵称（可选）')).toBeInTheDocument();
  });

  it('渲染注册按钮', () => {
    render(<Register />);
    expect(screen.getByRole('button', { name: '注册' })).toBeInTheDocument();
  });

  it('渲染登录链接', () => {
    render(<Register />);
    expect(screen.getByText('去登录')).toBeInTheDocument();
  });

  it('渲染返回按钮', () => {
    render(<Register />);
    expect(screen.getByText('‹ 返回')).toBeInTheDocument();
  });
});
