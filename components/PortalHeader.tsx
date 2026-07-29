'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { LogOut, ShieldCheck, ListChecks, X as XIcon } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/Dialog'
import { useSelection } from '@/lib/SelectionContext'

const HELP_SEEN_KEY = 'bulkDownloadHelpSeen'

export function PortalHeader({
  email,
  canManageAccess,
  canBulkDownload,
}: {
  email: string
  canManageAccess: boolean
  canBulkDownload: boolean
}) {
  const router = useRouter()
  const supabase = createClient()
  const selection = useSelection()
  const [showHelp, setShowHelp] = useState(false)
  const [dontShowAgain, setDontShowAgain] = useState(false)

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/team-login')
  }

  function handleBulkToggle() {
    if (selection.active) {
      selection.setActive(false)
      return
    }
    const seen = typeof window !== 'undefined' && localStorage.getItem(HELP_SEEN_KEY)
    if (seen) {
      selection.setActive(true)
    } else {
      setShowHelp(true)
    }
  }

  function closeHelp() {
    if (dontShowAgain) localStorage.setItem(HELP_SEEN_KEY, '1')
    setShowHelp(false)
    selection.setActive(true)
  }

  return (
    <>
      <header
        className="sticky top-0 z-50 flex flex-wrap items-center justify-end gap-3 px-6 py-3"
        style={{
          background: 'rgba(10, 13, 12, 0.8)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <div className="flex items-center gap-2 text-sm mr-auto min-w-0" style={{ color: 'var(--fg-secondary)' }}>
          <span
            className="inline-block w-2 h-2 rounded-full shrink-0"
            style={{ background: 'var(--brand-green)', boxShadow: '0 0 6px rgba(55,202,55,0.5)' }}
          />
          <span className="truncate">
            Logged in as <strong style={{ color: 'var(--fg-primary)' }}>{email}</strong>
          </span>
        </div>
        {canBulkDownload && (
          <Button variant={selection.active ? 'primary' : 'outline'} size="sm" onClick={handleBulkToggle}>
            {selection.active ? <XIcon size={14} /> : <ListChecks size={14} />}
            <span className="hidden sm:inline">{selection.active ? 'Cancel selection' : 'Select to download'}</span>
          </Button>
        )}
        {canManageAccess && (
          <Button variant="outline" size="sm" onClick={() => router.push('/team-portal/manage-access')}>
            <ShieldCheck size={14} />
            <span className="hidden sm:inline">Manage access</span>
          </Button>
        )}
        <Button variant="outline" size="sm" onClick={handleLogout}>
          <LogOut size={14} />
          <span className="hidden sm:inline">Log out</span>
        </Button>
      </header>

      <Dialog open={showHelp} onClose={closeHelp} title="Downloading multiple files">
        <div className="flex flex-col gap-5">
          <div className="text-sm leading-relaxed flex flex-col gap-2" style={{ color: 'var(--fg-secondary)' }}>
            <p>Every folder, subfolder, and file now shows a checkbox.</p>
            <p>
              Check a whole category to grab everything inside it, or open a folder and check
              just the files you want — mix and match across as many folders as you like.
            </p>
            <p>
              When you&apos;re done, use the <strong style={{ color: 'var(--fg-primary)' }}>Download all</strong> bar
              at the bottom of the screen. Everything comes down as a single ZIP, with folders
              kept in their original structure.
            </p>
          </div>
          <label className="flex items-center gap-2 text-xs cursor-pointer" style={{ color: 'var(--fg-muted)' }}>
            <input
              type="checkbox"
              checked={dontShowAgain}
              onChange={e => setDontShowAgain(e.target.checked)}
              className="w-3.5 h-3.5"
            />
            Don&apos;t show this again
          </label>
          <div className="flex items-center justify-end">
            <Button variant="primary" size="sm" onClick={closeHelp}>Got it</Button>
          </div>
        </div>
      </Dialog>
    </>
  )
}
