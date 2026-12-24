import { describe, expect, it, vi } from 'vitest';
import { fetchAllPages } from './fetch-all-pages';

describe('fetchAllPages', () => {
  it('sigue pidiendo páginas hasta recibir una incompleta', async () => {
    const items = Array.from({ length: 250 }, (_, index) => index);
    const fetchPage = vi.fn((first: number, max: number) =>
      Promise.resolve(items.slice(first, first + max)),
    );

    await expect(fetchAllPages(fetchPage)).resolves.toEqual(items);
    expect(fetchPage).toHaveBeenCalledTimes(3);
  });
});
