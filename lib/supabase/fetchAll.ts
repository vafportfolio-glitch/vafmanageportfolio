type RangeQuery<T> = {
  range: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>
}

/**
 * Fetches all rows from a Supabase query by paging in 1,000-row chunks,
 * bypassing PostgREST's default 1,000-row response cap.
 * Always include a deterministic `.order(...)` in `buildQuery` so pages never overlap or skip rows.
 */
export async function fetchAllRows<T>(
  buildQuery: () => RangeQuery<T>,
  pageSize = 1000,
): Promise<{ data: T[]; error: { message: string } | null }> {
  const all: T[] = []
  let from = 0

  while (true) {
    const { data, error } = await buildQuery().range(from, from + pageSize - 1)
    if (error) return { data: all, error }
    if (!data || data.length === 0) break
    all.push(...data)
    if (data.length < pageSize) break
    from += pageSize
  }

  return { data: all, error: null }
}
