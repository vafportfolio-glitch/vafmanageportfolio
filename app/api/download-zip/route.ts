import { NextRequest } from 'next/server'
import JSZip from 'jszip'
import { createClient } from '@/lib/supabase/server'
import { fetchAllRows } from '@/lib/supabase/fetchAll'
import { isAuthorizedDownloader } from '@/lib/downloadAccess'

interface FolderRow { id: string; name: string; parent_id: string | null }
interface FileRow {
  id: string
  name: string
  original_name: string
  folder_id: string
  file_url: string
}

function getExtension(name: string) {
  const i = name.lastIndexOf('.')
  return i !== -1 ? name.slice(i) : ''
}

// Sanitize a single path segment so a folder/file name can't escape its
// slot in the zip (e.g. "../../etc") or collide with reserved characters.
function sanitizeSegment(name: string) {
  return name.replace(/[\\/]/g, '_').trim() || 'untitled'
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return new Response('Unauthorized', { status: 401 })
  }
  if (!(await isAuthorizedDownloader(supabase, user.id))) {
    return new Response('You do not have permission to download.', { status: 403 })
  }

  const body = await request.json().catch(() => null)
  const selectedFolderIds: string[] = Array.isArray(body?.folderIds) ? body.folderIds : []
  const selectedFileIds: string[] = Array.isArray(body?.fileIds) ? body.fileIds : []

  if (selectedFolderIds.length === 0 && selectedFileIds.length === 0) {
    return new Response('Nothing selected.', { status: 400 })
  }

  const [{ data: allFolders }, { data: allFiles }] = await Promise.all([
    fetchAllRows<FolderRow>(() =>
      supabase.from('folders').select('id, name, parent_id').order('id', { ascending: true })
    ),
    fetchAllRows<FileRow>(() =>
      supabase.from('files').select('id, name, original_name, folder_id, file_url').order('id', { ascending: true })
    ),
  ])

  const foldersById = new Map<string, FolderRow>((allFolders ?? []).map((f: FolderRow) => [f.id, f]))
  const filesById = new Map<string, FileRow>((allFiles ?? []).map((f: FileRow) => [f.id, f]))

  const childrenByParent = new Map<string, string[]>()
  for (const f of allFolders ?? []) {
    if (!f.parent_id) continue
    const list = childrenByParent.get(f.parent_id) ?? []
    list.push(f.id)
    childrenByParent.set(f.parent_id, list)
  }

  function descendantFolderIds(rootId: string): Set<string> {
    const result = new Set<string>([rootId])
    const queue = [rootId]
    while (queue.length) {
      const current = queue.pop()!
      for (const childId of childrenByParent.get(current) ?? []) {
        if (!result.has(childId)) {
          result.add(childId)
          queue.push(childId)
        }
      }
    }
    return result
  }

  function folderPathSegments(folderId: string): string[] {
    const segments: string[] = []
    let current = foldersById.get(folderId)
    while (current) {
      segments.unshift(sanitizeSegment(current.name))
      current = current.parent_id ? foldersById.get(current.parent_id) : undefined
    }
    return segments
  }

  const fileIdsToInclude = new Set<string>()
  for (const folderId of selectedFolderIds) {
    if (!foldersById.has(folderId)) continue
    const folderIdSet = descendantFolderIds(folderId)
    for (const f of allFiles ?? []) {
      if (folderIdSet.has(f.folder_id)) fileIdsToInclude.add(f.id)
    }
  }
  for (const fileId of selectedFileIds) {
    if (filesById.has(fileId)) fileIdsToInclude.add(fileId)
  }

  if (fileIdsToInclude.size === 0) {
    return new Response('No files found in the selected items.', { status: 400 })
  }

  const zip = new JSZip()

  await Promise.all(
    Array.from(fileIdsToInclude).map(async fileId => {
      const file = filesById.get(fileId)
      if (!file) return
      const upstream = await fetch(file.file_url)
      if (!upstream.ok) return
      const bytes = await upstream.arrayBuffer()
      const path = [...folderPathSegments(file.folder_id), sanitizeSegment(file.name) + getExtension(file.original_name)]
      zip.file(path.join('/'), bytes)
    })
  )

  const zipBytes = await zip.generateAsync({ type: 'arraybuffer', compression: 'DEFLATE' })

  return new Response(zipBytes, {
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': 'attachment; filename="download.zip"',
      'Cache-Control': 'private, no-store',
    },
  })
}
