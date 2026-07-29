import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { PortalHeader } from '@/components/PortalHeader'
import { ViewerEmailProvider } from '@/lib/ViewerEmailContext'
import { isAuthorizedDownloader } from '@/lib/downloadAccess'
import { SelectionProvider } from '@/lib/SelectionContext'
import { BulkDownloadBar } from '@/components/BulkDownloadBar'
import { SelectionModeBanner } from '@/components/SelectionModeBanner'

export default async function TeamPortalLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user?.email) {
    redirect('/team-login')
  }

  const canDownload = await isAuthorizedDownloader(supabase, user.id)

  return (
    <ViewerEmailProvider userId={user.id} email={user.email} canDownload={canDownload}>
      <SelectionProvider>
        <PortalHeader email={user.email} canManageAccess={canDownload} canBulkDownload={canDownload} />
        {canDownload && <SelectionModeBanner />}
        {children}
        {canDownload && <BulkDownloadBar />}
      </SelectionProvider>
    </ViewerEmailProvider>
  )
}
