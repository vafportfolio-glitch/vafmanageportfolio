'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'
import { Folder, FolderTree, FileText, Eye, Download, FolderOpen, ChevronDown, Search, Check, X } from 'lucide-react'
import { Lightbox } from '@/components/Lightbox'
import { triggerDownload } from '@/lib/triggerDownload'
import { isImage, isPdf } from '@/lib/fileTypes'

// react-pdf touches browser-only APIs (DOMMatrix) at module load time, so it
// must never be evaluated during server-side rendering.
const PdfViewerModal = dynamic(() => import('@/components/PdfViewerModal'), { ssr: false })

export interface ActivityItem {
  id: string
  name: string
  type: 'folder' | 'subfolder' | 'file'
  createdAt: string
  creatorId: string | null
  creatorLabel: string | null
  linkFolderId: string
  mimeType?: string
}

interface Profile {
  id: string
  email: string
}

function maskEmail(email: string) {
  return email.split('@')[0]
}

function typeIcon(type: ActivityItem['type']) {
  if (type === 'file') return <FileText size={15} style={{ color: 'var(--brand-blue-400)' }} />
  if (type === 'subfolder') return <FolderTree size={15} style={{ color: 'var(--brand-green-400)' }} />
  return <Folder size={15} style={{ color: 'var(--brand-green-400)' }} />
}

function typeLabel(type: ActivityItem['type']) {
  if (type === 'file') return 'File'
  if (type === 'subfolder') return 'Subfolder'
  return 'Folder'
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

function ActionButton({
  icon,
  label,
  onClick,
  primary,
}: {
  icon: React.ReactNode
  label: string
  onClick: () => void
  primary?: boolean
}) {
  return (
    <button
      onClick={e => { e.stopPropagation(); onClick() }}
      className="flex items-center gap-1.5 h-7 rounded-lg px-2.5 text-xs font-medium whitespace-nowrap transition-all duration-150"
      style={{
        background: primary ? 'var(--gradient-green)' : 'rgba(255,255,255,0.06)',
        color: primary ? 'var(--fg-on-brand)' : 'var(--fg-secondary)',
        border: primary ? 'none' : '1px solid rgba(255,255,255,0.1)',
      }}
    >
      {icon}
      {label}
    </button>
  )
}

export function ActivityTab({ items, profiles }: { items: ActivityItem[]; profiles: Profile[] }) {
  const router = useRouter()
  const [selectedUserId, setSelectedUserId] = useState('')
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [uploaderQuery, setUploaderQuery] = useState('')
  const [previewItem, setPreviewItem] = useState<ActivityItem | null>(null)
  const [pdfItem, setPdfItem] = useState<ActivityItem | null>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)

  const countByUserId = useMemo(() => {
    const counts = new Map<string, number>()
    for (const item of items) {
      if (item.creatorId) {
        counts.set(item.creatorId, (counts.get(item.creatorId) ?? 0) + 1)
      }
    }
    return counts
  }, [items])

  const selectedProfile = profiles.find(p => p.id === selectedUserId) ?? null
  const trimmedQuery = uploaderQuery.trim().toLowerCase()
  const matchingProfiles = trimmedQuery
    ? profiles.filter(p => maskEmail(p.email).toLowerCase().includes(trimmedQuery))
    : profiles

  useEffect(() => {
    if (!dropdownOpen) return
    searchInputRef.current?.focus()

    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false)
        setUploaderQuery('')
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setDropdownOpen(false)
        setUploaderQuery('')
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [dropdownOpen])

  function selectUploader(userId: string) {
    setSelectedUserId(userId)
    setDropdownOpen(false)
    setUploaderQuery('')
  }

  const filtered = selectedUserId
    ? items.filter(i => i.creatorId === selectedUserId)
    : items

  function goToFolder(id: string) {
    router.push(`/team-portal/${id}`)
  }

  return (
    <div>
      <div ref={dropdownRef} className="relative mb-4">
        <button
          type="button"
          onClick={() => {
            setDropdownOpen(prev => {
              if (prev) setUploaderQuery('')
              return !prev
            })
          }}
          className="w-full h-10 px-3.5 rounded-xl text-sm flex items-center justify-between gap-2 outline-none transition-all duration-200"
          style={{
            background: 'var(--bg-surface)',
            color: 'var(--fg-primary)',
            border: dropdownOpen ? '1px solid var(--brand-green-400)' : '1px solid var(--border-default)',
          }}
        >
          <span className="truncate">
            {selectedProfile ? maskEmail(selectedProfile.email) : 'All uploaders'}
          </span>
          <span className="flex items-center gap-1.5 shrink-0">
            {selectedProfile && (
              <span
                role="button"
                tabIndex={-1}
                aria-label="Clear uploader filter"
                onClick={e => {
                  e.stopPropagation()
                  selectUploader('')
                }}
                className="p-0.5 rounded hover:bg-white/10 transition-colors"
                style={{ color: 'var(--fg-muted)' }}
              >
                <X size={13} />
              </span>
            )}
            <ChevronDown
              size={15}
              className="transition-transform duration-150"
              style={{
                color: 'var(--fg-muted)',
                transform: dropdownOpen ? 'rotate(180deg)' : 'rotate(0deg)',
              }}
            />
          </span>
        </button>

        {dropdownOpen && (
          <div
            className="absolute left-0 right-0 mt-1.5 rounded-xl overflow-hidden z-30 shadow-2xl"
            style={{
              background: 'var(--bg-surface)',
              border: '1px solid rgba(255,255,255,0.1)',
            }}
          >
            <div
              className="flex items-center gap-2 px-3 py-2"
              style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}
            >
              <Search size={14} className="shrink-0" style={{ color: 'var(--fg-muted)' }} />
              <input
                ref={searchInputRef}
                type="text"
                value={uploaderQuery}
                onChange={e => setUploaderQuery(e.target.value)}
                placeholder="Search uploaders..."
                className="w-full bg-transparent text-sm outline-none"
                style={{ color: 'var(--fg-primary)', outline: 'none' }}
              />
              {uploaderQuery && (
                <button
                  type="button"
                  onClick={() => setUploaderQuery('')}
                  className="p-0.5 rounded hover:bg-white/10 transition-colors"
                  style={{ color: 'var(--fg-muted)' }}
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <div className="manage-access-scroll max-h-60 overflow-y-auto py-1">
              {!trimmedQuery && (
                <button
                  type="button"
                  onClick={() => selectUploader('')}
                  className="w-full px-3.5 py-2 text-left text-sm flex items-center justify-between gap-2 transition-colors hover:bg-white/5"
                  style={{
                    color: selectedUserId === '' ? 'var(--brand-green-400)' : 'var(--fg-primary)',
                  }}
                >
                  <span className="truncate">All uploaders</span>
                  <span className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px]" style={{ color: 'var(--fg-muted)' }}>{items.length}</span>
                    {selectedUserId === '' && <Check size={14} />}
                  </span>
                </button>
              )}

              {matchingProfiles.length === 0 ? (
                <p className="px-3.5 py-3 text-xs" style={{ color: 'var(--fg-muted)' }}>
                  No matching uploaders.
                </p>
              ) : (
                matchingProfiles.map(p => {
                  const isSelected = p.id === selectedUserId
                  const count = countByUserId.get(p.id) ?? 0
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => selectUploader(p.id)}
                      className="w-full px-3.5 py-2 text-left text-sm flex items-center justify-between gap-2 transition-colors hover:bg-white/5"
                      style={{
                        color: isSelected ? 'var(--brand-green-400)' : 'var(--fg-primary)',
                      }}
                    >
                      <span className="truncate">{maskEmail(p.email)}</span>
                      <span className="flex items-center gap-2 shrink-0">
                        <span className="text-[11px]" style={{ color: 'var(--fg-muted)' }}>{count}</span>
                        {isSelected && <Check size={14} />}
                      </span>
                    </button>
                  )
                })
              )}
            </div>
          </div>
        )}
      </div>

      <div
        className="rounded-2xl overflow-hidden"
        style={{ border: '1px solid rgba(255,255,255,0.06)', background: 'rgba(18, 22, 20, 0.5)' }}
      >
        <div className="manage-access-scroll max-h-[420px] overflow-y-auto">
          {filtered.length === 0 && (
            <p className="text-sm px-5 py-6" style={{ color: 'var(--fg-muted)' }}>
              {items.length === 0 ? 'Nothing created yet.' : 'No matching activity.'}
            </p>
          )}
          {filtered.map((item, i) => {
            const previewable = item.type === 'file' && !!item.mimeType && (isImage(item.mimeType) || isPdf(item.mimeType))
            return (
              <div
                key={`${item.type}-${item.id}`}
                className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3 px-5 py-3.5"
                style={{ borderTop: i === 0 ? 'none' : '1px solid rgba(255,255,255,0.04)' }}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <span className="shrink-0">{typeIcon(item.type)}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm truncate" style={{ color: 'var(--fg-primary)' }}>{item.name}</p>
                    <p className="text-[11px] mt-0.5" style={{ color: 'var(--fg-muted)' }}>
                      {typeLabel(item.type)}
                      {item.creatorLabel && <> · {item.creatorLabel}</>}
                      {' · '}{formatDateTime(item.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap sm:shrink-0 sm:justify-end pl-6 sm:pl-0">
                  {item.type === 'file' ? (
                    <>
                      {previewable && (
                        <ActionButton
                          icon={<Eye size={12} />}
                          label="View"
                          primary
                          onClick={() => {
                            if (item.mimeType && isImage(item.mimeType)) setPreviewItem(item)
                            else setPdfItem(item)
                          }}
                        />
                      )}
                      <ActionButton
                        icon={<Download size={12} />}
                        label="Download"
                        primary={!previewable}
                        onClick={() => triggerDownload(item.id, item.name)}
                      />
                      <ActionButton
                        icon={<FolderOpen size={12} />}
                        label="Go to folder"
                        onClick={() => goToFolder(item.linkFolderId)}
                      />
                    </>
                  ) : (
                    <ActionButton
                      icon={<FolderOpen size={12} />}
                      label="Open"
                      primary
                      onClick={() => goToFolder(item.linkFolderId)}
                    />
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {previewItem && (
        <Lightbox
          fileId={previewItem.id}
          name={previewItem.name}
          allowDownload
          onClose={() => setPreviewItem(null)}
        />
      )}

      {pdfItem && (
        <PdfViewerModal
          fileId={pdfItem.id}
          name={pdfItem.name}
          allowDownload
          onClose={() => setPdfItem(null)}
        />
      )}
    </div>
  )
}
