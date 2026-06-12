import { render, screen, waitFor } from '@testing-library/react';
import Home from '../pages/index';

// Mock fetch for API calls
const mockFitnesses = [
  {
    id: '1',
    name: '胸肌训练日',
    sortOrder: 0,
    fitnessMovements: [
      { id: 'fm1', movement: { name: '卧推' }, sets: [{ id: 's1' }, { id: 's2' }, { id: 's3' }, { id: 's4' }] },
    ],
  },
  {
    id: '2',
    name: '背部训练日',
    sortOrder: 1,
    fitnessMovements: [
      { id: 'fm2', movement: { name: '引体向上' }, sets: [{ id: 's5' }, { id: 's6' }, { id: 's7' }] },
    ],
  },
  {
    id: '3',
    name: '腿部训练日',
    sortOrder: 2,
    fitnessMovements: [
      { id: 'fm3', movement: { name: '深蹲' }, sets: [{ id: 's8' }, { id: 's9' }] },
    ],
  },
];

global.fetch = jest.fn((url: string) => {
  if (url.includes('/api/records/weekly')) {
    return Promise.resolve({ json: () => Promise.resolve({ dates: ['2026-06-01', '2026-06-03', '2026-06-05'] }) } as Response);
  }
  if (url.includes('/api/fitnesses')) {
    return Promise.resolve({ json: () => Promise.resolve({ fitnesses: mockFitnesses }) } as Response);
  }
  return Promise.resolve({ json: () => Promise.resolve({}) } as Response);
}) as jest.Mock;

// Mock next/router
jest.mock('next/router', () => ({
  useRouter: () => ({
    pathname: '/',
    push: jest.fn(),
    back: jest.fn(),
  }),
}));

// Mock next-auth/react with authenticated session
jest.mock('next-auth/react', () => ({
  useSession: jest.fn(() => ({
    data: { user: { id: '1', name: '测试', email: 'test@test.com' } },
    status: 'authenticated',
  })),
  signOut: jest.fn(),
}));

describe('Home Page', () => {
  it('渲染本周训练区域', async () => {
    render(<Home />);
    await waitFor(() => expect(screen.getByText('本周训练')).toBeInTheDocument());
  });

  it('渲染一周七天', async () => {
    render(<Home />);
    await waitFor(() => {
      expect(screen.getByText('一')).toBeInTheDocument();
      expect(screen.getByText('日')).toBeInTheDocument();
    });
  });

  it('渲染训练计划区域', async () => {
    render(<Home />);
    await waitFor(() => expect(screen.getByText('训练计划')).toBeInTheDocument());
  });

  it('渲染管理按钮', async () => {
    render(<Home />);
    await waitFor(() => expect(screen.getByText('管理')).toBeInTheDocument());
  });

  it('渲染计划列表', async () => {
    render(<Home />);
    await waitFor(() => {
      expect(screen.getByText('胸肌训练日')).toBeInTheDocument();
      expect(screen.getByText('背部训练日')).toBeInTheDocument();
      expect(screen.getByText('腿部训练日')).toBeInTheDocument();
    });
  });

  it('渲染浮动新增按钮', async () => {
    render(<Home />);
    await waitFor(() => expect(screen.getByText('+')).toBeInTheDocument());
  });

  it('渲染固定顶部 header', async () => {
    render(<Home />);
    await waitFor(() => expect(screen.getByText('🐔🐢爱运动')).toBeInTheDocument());
  });
});
