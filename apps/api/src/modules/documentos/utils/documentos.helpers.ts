export function extractVersionLabel(
  properties?: Record<string, unknown>,
  fallback = '1.0',
): string {
  const raw = properties?.['cm:versionLabel'];
  return typeof raw === 'string' && raw.trim() ? raw.trim() : fallback;
}
