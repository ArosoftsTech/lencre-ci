import { vi } from 'vitest';
import React from 'react';

const mockPush = vi.fn();
const mockBack = vi.fn();
const mockReplace = vi.fn();

export function useRouter() {
  return {
    push: mockPush,
    back: mockBack,
    replace: mockReplace,
    prefetch: vi.fn(),
    refresh: vi.fn(),
    forward: vi.fn(),
  };
}

export function useParams() {
  return {};
}

export function useSearchParams() {
  return new URLSearchParams();
}

export function usePathname() {
  return '/';
}

// Basic Link component for testing
export function Link({
  href,
  children,
  className,
  style,
  ...props
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  [key: string]: any;
}) {
  return React.createElement(
    'a',
    { href, className, style, ...props },
    children
  );
}
