export function extractVersionLabel(
  properties?: Record<string, unknown>,
  fallback = '1.0',
): string {
  const raw = properties?.['cm:versionLabel'];
  return typeof raw === 'string' && raw.trim() ? raw.trim() : fallback;
}

export function parseMetaFilters(rawMeta?: string): Array<[string, string]> {
  if (!rawMeta?.trim()) return [];
  try {
    const parsed: unknown = JSON.parse(rawMeta);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return [];
    }
    const entries: Array<[string, string]> = [];
    for (const [key, val] of Object.entries(
      parsed as Record<string, unknown>,
    )) {
      if (!/^[a-z][a-z0-9_]*$/.test(key)) continue;
      if (
        typeof val !== 'string' &&
        typeof val !== 'number' &&
        typeof val !== 'boolean'
      ) {
        continue;
      }
      const cleanVal = String(val).trim();
      if (!cleanVal) continue;
      entries.push([key, cleanVal]);
    }
    return entries;
  } catch {
    return [];
  }
}
