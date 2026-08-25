import type { SupabaseClient } from '@supabase/supabase-js'

export async function isApprovedUser(
  supabase: SupabaseClient,
  userId: string
): Promise<boolean> {
  const { data } = await supabase
    .from('profiles')
    .select('approved')
    .eq('id', userId)
    .maybeSingle()
  return !!data?.approved
}
