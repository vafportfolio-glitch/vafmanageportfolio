'use client'

import { useState } from 'react'
import { Check, X, UserPlus } from 'lucide-react'
import { Dialog } from '@/components/Dialog'
import { Button } from '@/components/ui/Button'
import { Toast } from '@/components/Toast'

interface Profile {
  id: string
  email: string
}

export function RequestsTab({
  profiles,
  onResolved,
}: {
  profiles: Profile[]
  onResolved: (userId: string) => void
}) {
  const [pendingId, setPendingId] = useState<string | null>(null)
  const [confirmTarget, setConfirmTarget] = useState<{ profile: Profile; action: 'approve' | 'reject' } | null>(null)
  const [toast, setToast] = useState({ visible: false, message: '' })

  async function confirmAction() {
    if (!confirmTarget) return
    const { profile, action } = confirmTarget
    setConfirmTarget(null)
    setPendingId(profile.id)
    try {
      const res = await fetch(`/api/users/${profile.id}`, {
        method: action === 'approve' ? 'PATCH' : 'DELETE',
        headers: action === 'approve' ? { 'Content-Type': 'application/json' } : undefined,
        body: action === 'approve' ? JSON.stringify({ approved: true }) : undefined,
      })
      if (!res.ok) {
        const message = await res.text()
        setToast({ visible: true, message: message || 'Could not complete this action.' })
        return
      }
      onResolved(profile.id)
      setToast({ visible: true, message: action === 'approve' ? 'Account approved.' : 'Sign-up request rejected.' })
    } catch {
      setToast({ visible: true, message: 'Network error — please try again.' })
    } finally {
      setPendingId(null)
    }
  }

  return (
    <div>
      <div
        className="rounded-2xl overflow-hidden"
        style={{ border: '1px solid rgba(255,255,255,0.06)', background: 'rgba(18, 22, 20, 0.5)' }}
      >
        <div className="manage-access-scroll max-h-[420px] overflow-y-auto">
          {profiles.length === 0 && (
            <p className="text-sm px-5 py-6" style={{ color: 'var(--fg-muted)' }}>No pending sign-ups.</p>
          )}
          {profiles.map((p, i) => {
            const busy = pendingId === p.id
            return (
              <div
                key={p.id}
                className="flex items-center justify-between gap-3 px-5 py-3.5"
                style={{ borderTop: i === 0 ? 'none' : '1px solid rgba(255,255,255,0.04)' }}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <UserPlus size={14} style={{ color: 'var(--brand-blue-400)' }} className="shrink-0" />
                  <p className="text-sm truncate" style={{ color: 'var(--fg-primary)' }}>{p.email}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    disabled={busy}
                    onClick={() => setConfirmTarget({ profile: p, action: 'reject' })}
                    className="flex items-center gap-1.5 h-7 rounded-lg px-2.5 text-xs font-medium disabled:opacity-40 transition-all duration-150"
                    style={{ background: 'rgba(209,85,74,0.1)', color: 'rgb(209,85,74)' }}
                  >
                    <X size={12} /> Reject
                  </button>
                  <button
                    disabled={busy}
                    onClick={() => setConfirmTarget({ profile: p, action: 'approve' })}
                    className="flex items-center gap-1.5 h-7 rounded-lg px-2.5 text-xs font-medium disabled:opacity-40 transition-all duration-150"
                    style={{ background: 'var(--gradient-green)', color: 'var(--fg-on-brand)' }}
                  >
                    <Check size={12} /> Approve
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <Dialog
        open={confirmTarget !== null}
        onClose={() => setConfirmTarget(null)}
        title={confirmTarget?.action === 'approve' ? 'Approve this sign-up?' : 'Reject this sign-up?'}
      >
        <div className="flex flex-col gap-5">
          <p className="text-sm leading-relaxed" style={{ color: 'var(--fg-secondary)' }}>
            {confirmTarget?.action === 'approve' ? (
              <>
                <strong style={{ color: 'var(--fg-primary)' }}>{confirmTarget.profile.email}</strong> will
                be able to sign in and view the portal.
              </>
            ) : (
              <>
                <strong style={{ color: 'var(--fg-primary)' }}>{confirmTarget?.profile.email}</strong>&apos;s
                account will be permanently deleted. They can sign up again later if needed.
              </>
            )}
          </p>
          <div className="flex items-center gap-3 justify-end">
            <Button variant="ghost" size="sm" onClick={() => setConfirmTarget(null)}>Cancel</Button>
            <Button
              variant={confirmTarget?.action === 'approve' ? 'primary' : 'danger'}
              size="sm"
              onClick={confirmAction}
            >
              {confirmTarget?.action === 'approve' ? 'Approve' : 'Reject'}
            </Button>
          </div>
        </div>
      </Dialog>

      <Toast
        message={toast.message}
        visible={toast.visible}
        onClose={() => setToast({ visible: false, message: '' })}
      />
    </div>
  )
}
