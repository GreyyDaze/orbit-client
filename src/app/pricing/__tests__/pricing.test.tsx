import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import PricingPage from '../page';

// Mock Next.js router
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
  }),
}));

// Mock custom hooks
vi.mock('@/hooks/useGhostProfile', () => ({
  useGhostProfile: vi.fn(() => ({
    data: { is_pro: false },
    isLoading: false,
  })),
}));

vi.mock('@/providers/AuthProvider', () => ({
  useAuth: vi.fn(() => ({
    user: null,
  })),
  AuthProvider: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

// Mock Framer Motion to avoid animation issues in tests
vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
    h1: ({ children, ...props }: any) => <h1 {...props}>{children}</h1>,
    p: ({ children, ...props }: any) => <p {...props}>{children}</p>,
  },
  AnimatePresence: ({ children }: any) => <>{children}</>,
}));

describe('PricingPage', () => {
  it('renders both Ghost and Pro tiers', () => {
    render(<PricingPage />);
    expect(screen.getByText('Ghost')).toBeDefined();
    expect(screen.getByText('Orbit Pro')).toBeDefined();
  });

  it('shows "Current Tier" for the Ghost plan when user is not Pro', () => {
    render(<PricingPage />);
    const ghostCta = screen.getByText('Current Tier');
    expect(ghostCta).toBeDefined();
  });
});
