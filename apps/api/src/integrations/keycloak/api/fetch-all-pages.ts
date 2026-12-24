const PAGE_SIZE = 100;
const MAX_PAGES = 200;

/** Recorre una colección paginada de Keycloak hasta agotarla. */
export async function fetchAllPages<T>(
  fetchPage: (first: number, max: number) => Promise<T[]>,
): Promise<T[]> {
  const all: T[] = [];

  for (let page = 0; page < MAX_PAGES; page += 1) {
    const batch = await fetchPage(page * PAGE_SIZE, PAGE_SIZE);
    all.push(...batch);
    if (batch.length < PAGE_SIZE) break;
  }

  return all;
}
