/**
 * Deduplicate an array of records by `id` (preserving first occurrence)
 * so duplicate API or database seed rows never render twice or trigger
 * React duplicate-key console errors.
 */
export function deduplicateById<T extends { id?: string | null }>(items: readonly T[]): T[] {
  const seen = new Set<string>();
  const result: T[] = [];
  for (const item of items) {
    const id = item?.id ? String(item.id) : '';
    if (id) {
      if (seen.has(id)) continue;
      seen.add(id);
    }
    result.push(item);
  }
  return result;
}

/**
 * Deduplicate an arbitrary array by a caller-supplied key selector,
 * preserving first occurrence.
 */
export function deduplicateByKey<T>(
  items: readonly T[],
  getKey: (item: T) => string
): T[] {
  const seen = new Set<string>();
  const result: T[] = [];
  for (const item of items) {
    const key = getKey(item);
    if (key) {
      if (seen.has(key)) continue;
      seen.add(key);
    }
    result.push(item);
  }
  return result;
}
