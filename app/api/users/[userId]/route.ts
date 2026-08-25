import { NextRequest } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { isAuthorizedDownloader } from '@/lib/downloadAccess'

// Approve a pending signup.
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  const { userId: targetUserId } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return new Response('Unauthorized', { status: 401 })
  if (!(await isAuthorizedDownloader(supabase, user.id))) {
    return new Response('You do not have permission to do this.', { status: 403 })
  }

  const { error } = await supabase
    .from('profiles')
    .update({ approved: true })
    .eq('id', targetUserId)
  if (error) return new Response(error.message, { status: 500 })

  return Response.json({ ok: true })
}

// Remove a user's account entirely (offboarding an approved user, or
// rejecting a pending signup). Deleting from auth.users cascades to
// profiles and download_access automatically.
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  const { userId: targetUserId } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return new Response('Unauthorized', { status: 401 })
  if (!(await isAuthorizedDownloader(supabase, user.id))) {
    return new Response('You do not have permission to do this.', { status: 403 })
  }
  if (targetUserId === user.id) {
    return new Response('You cannot remove your own account.', { status: 400 })
  }

  const { data: targetAccess } = await supabase
    .from('download_access')
    .select('user_id')
    .eq('user_id', targetUserId)
    .maybeSingle()

  if (targetAccess) {
    const { count } = await supabase
      .from('download_access')
      .select('user_id', { count: 'exact', head: true })
    if ((count ?? 0) <= 1) {
      return new Response('This is the last authorized email — grant access to someone else before removing this account.', { status: 400 })
    }
  }

  const admin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
  const { error } = await admin.auth.admin.deleteUser(targetUserId)
  if (error) return new Response(error.message, { status: 500 })

  return Response.json({ ok: true })
}
