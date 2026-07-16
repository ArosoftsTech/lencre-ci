import '@testing-library/jest-dom';
import { vi } from 'vitest';

// Mock global.fetch to prevent ECONNREFUSED errors from raw fetch calls
// in components (e.g., ArticleForm loads categories via fetch('/categories')).
// adminFetch and redactionFetch are already mocked at the module level,
// so no test depends on real fetch returning actual data.
vi.stubGlobal('fetch', () =>
  Promise.resolve({
    ok: true,
    status: 200,
    json: async () => [],
  } as Response)
);
