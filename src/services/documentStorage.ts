import type { SiteAttachment } from '../types/project'
import { supabase, isSupabaseConfigured } from './supabaseClient'
import { isDemoMode } from './demoMode'

const DB_NAME = 'oltrex_documents_db'
const DB_VERSION = 1
const STORE_NAME = 'documents'
const STORAGE_BUCKET = 'project-attachments'

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_')
}

export interface StoredDocumentRecord {
  id: string
  projectId: string
  name: string
  size: number
  formattedSize: string
  mimeType: string
  type: string
  blob: Blob
  uploadedAt: string
}

const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024 // 20 MB
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/svg+xml',
])

const ALLOWED_EXTENSIONS = ['.pdf', '.png', '.jpg', '.jpeg', '.webp', '.svg']

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  const kb = bytes / 1024
  if (kb < 1024) return `${kb.toFixed(1)} KB`
  const mb = kb / 1024
  return `${mb.toFixed(1)} MB`
}

export function validateFile(file: File): { isValid: boolean; error?: string } {
  if (!file) {
    return { isValid: false, error: 'No file selected.' }
  }

  if (file.size === 0) {
    return { isValid: false, error: 'The selected file is empty (0 bytes).' }
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      isValid: false,
      error: `File size (${formatFileSize(file.size)}) exceeds the maximum allowed limit of 20 MB.`,
    }
  }

  const extension = '.' + file.name.split('.').pop()?.toLowerCase()
  const isMimeAllowed = ALLOWED_MIME_TYPES.has(file.type.toLowerCase())
  const isExtAllowed = ALLOWED_EXTENSIONS.includes(extension)

  if (!isMimeAllowed && !isExtAllowed) {
    return {
      isValid: false,
      error: `Unsupported file format "${extension || file.type}". Please upload a PDF or image file (PNG, JPG, WEBP, SVG).`,
    }
  }

  return { isValid: true }
}

function getIndexedDB(): IDBFactory | undefined {
  if (typeof window !== 'undefined' && window.indexedDB) {
    return window.indexedDB
  }
  if (typeof globalThis !== 'undefined' && (globalThis as any).indexedDB) {
    return (globalThis as any).indexedDB
  }
  return undefined
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const idb = getIndexedDB()
    if (!idb) {
      reject(new Error('IndexedDB is not available in this environment.'))
      return
    }

    const request = idb.open(DB_NAME, DB_VERSION)

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' })
        store.createIndex('by_project', 'projectId', { unique: false })
      }
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error || new Error('Failed to open document database.'))
  })
}

export interface SaveDocumentOptions {
  /**
   * When true, stores the document only in IndexedDB without uploading to Supabase Storage.
   * Used during new project creation so attachments are synced only after the parent project row exists.
   */
  deferCloudUpload?: boolean
}

/**
 * Saves a real user file into IndexedDB and returns a project-ready SiteAttachment record.
 */
export async function saveDocument(
  projectId: string,
  file: File,
  options?: SaveDocumentOptions
): Promise<SiteAttachment> {
  const validation = validateFile(file)
  if (!validation.isValid) {
    throw new Error(validation.error || 'Invalid file')
  }

  const id = `doc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  const formattedSize = formatFileSize(file.size)
  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
  const friendlyType = isPdf ? 'PDF Document' : 'Site Image'
  const uploadedAt = new Date().toISOString().split('T')[0]

  const record: StoredDocumentRecord = {
    id,
    projectId,
    name: file.name,
    size: file.size,
    formattedSize,
    mimeType: file.type || (isPdf ? 'application/pdf' : 'application/octet-stream'),
    type: friendlyType,
    blob: file,
    uploadedAt,
  }

  const db = await openDB()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const store = tx.objectStore(STORE_NAME)
    store.put(record)

    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error || new Error('Failed to commit document transaction.'))
    tx.onabort = () => reject(tx.error || new Error('Document save transaction was aborted.'))
  })

  let storagePath: string | undefined
  if (
    !options?.deferCloudUpload &&
    !isDemoMode &&
    isSupabaseConfigured &&
    supabase &&
    UUID_REGEX.test(projectId)
  ) {
    const cloudPath = `${projectId}/public/${id}-${sanitizeFileName(file.name)}`
    const { error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(cloudPath, file, {
        contentType: record.mimeType,
        upsert: true,
      })
    if (error) {
      throw new Error(`Failed to upload attachment to cloud storage: ${error.message}`)
    }
    storagePath = cloudPath
  }

  return {
    id,
    name: file.name,
    size: formattedSize,
    type: friendlyType,
    mimeType: record.mimeType,
    uploadedAt,
    hasLocalBlob: true,
    storagePath,
  }
}

/**
 * Uploads any local IndexedDB attachment blobs for a newly created project once it has a cloud UUID.
 */
export async function syncLocalDocumentsToCloud(
  cloudProjectId: string,
  attachments: SiteAttachment[]
): Promise<SiteAttachment[]> {
  if (
    isDemoMode ||
    !isSupabaseConfigured ||
    !supabase ||
    !UUID_REGEX.test(cloudProjectId) ||
    attachments.length === 0
  ) {
    return attachments
  }

  const updated: SiteAttachment[] = []
  for (const att of attachments) {
    if (att.storagePath) {
      updated.push(att)
      continue
    }
    const blob = await getDocumentBlob(att.id)
    if (!blob) {
      updated.push(att)
      continue
    }
    const cloudPath = `${cloudProjectId}/public/${att.id}-${sanitizeFileName(att.name)}`
    const { error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(cloudPath, blob, {
        contentType: att.mimeType || blob.type || 'application/octet-stream',
        upsert: true,
      })
    if (error) {
      throw new Error(`Failed to upload attachment "${att.name}": ${error.message}`)
    }
    updated.push({
      ...att,
      storagePath: cloudPath,
    })
  }
  return updated
}

/**
 * Retrieves the raw Blob for previewing or downloading (from Supabase Storage or IndexedDB).
 */
export async function getDocumentBlob(id: string, storagePath?: string): Promise<Blob | null> {
  if (!isDemoMode && isSupabaseConfigured && supabase && storagePath) {
    try {
      const { data, error } = await supabase.storage
        .from(STORAGE_BUCKET)
        .download(storagePath)
      if (!error && data) {
        return data
      }
    } catch (err) {
      console.warn('[OLTREX] Cloud document download failed, checking local cache:', err)
    }
  }

  try {
    const db = await openDB()
    return await new Promise<Blob | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly')
      const store = tx.objectStore(STORE_NAME)
      const req = store.get(id)

      req.onsuccess = () => {
        const result = req.result as StoredDocumentRecord | undefined
        resolve(result ? result.blob : null)
      }
      req.onerror = () => reject(req.error)
      tx.onerror = () => reject(tx.error)
    })
  } catch (err) {
    console.warn('Could not retrieve document blob from IndexedDB:', err)
    return null
  }
}

/**
 * Downloads the stored document with its original filename.
 */
export async function downloadDocument(
  id: string,
  fallbackName: string,
  storagePath?: string
): Promise<boolean> {
  const blob = await getDocumentBlob(id, storagePath)
  if (!blob) {
    return false
  }

  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fallbackName || 'document'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return true
}

/**
 * Removes a document record from IndexedDB.
 * Does not swallow errors — throws if physical deletion fails so metadata is preserved.
 */
export async function deleteStoredDocument(id: string): Promise<void> {
  const db = await openDB()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const store = tx.objectStore(STORE_NAME)
    store.delete(id)

    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error || new Error('Failed to delete document from storage.'))
    tx.onabort = () => reject(tx.error || new Error('Delete transaction was aborted.'))
  })
}

/**
 * Reassociates all documents belonging to `fromProjectId` to `toProjectId`.
 * Used when a new project wizard draft is saved and gets its final permanent project ID.
 */
export async function reassociateDocuments(
  fromProjectId: string,
  toProjectId: string
): Promise<number> {
  if (!fromProjectId || !toProjectId || fromProjectId === toProjectId) {
    return 0
  }

  const db = await openDB()
  return new Promise<number>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const store = tx.objectStore(STORE_NAME)
    const index = store.index('by_project')
    const req = index.openCursor(IDBKeyRange.only(fromProjectId))
    let count = 0

    req.onsuccess = (event) => {
      const cursor = (event.target as IDBRequest<IDBCursorWithValue | null>).result
      if (cursor) {
        const updatedRecord: StoredDocumentRecord = {
          ...cursor.value,
          projectId: toProjectId,
        }
        cursor.update(updatedRecord)
        count++
        cursor.continue()
      }
    }

    req.onerror = () => reject(req.error)
    tx.oncomplete = () => resolve(count)
    tx.onerror = () => reject(tx.error || new Error('Failed to reassociate project documents.'))
    tx.onabort = () => reject(tx.error || new Error('Reassociation transaction was aborted.'))
  })
}

/**
 * Deletes all documents stored in IndexedDB associated with a specific projectId.
 * Used when discarding an unsaved draft, deleting a project, or resetting demo data.
 */
export async function deleteProjectDocuments(projectId: string): Promise<number> {
  if (!projectId) return 0

  const db = await openDB()
  return new Promise<number>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const store = tx.objectStore(STORE_NAME)
    const index = store.index('by_project')
    const req = index.openCursor(IDBKeyRange.only(projectId))
    let count = 0

    req.onsuccess = (event) => {
      const cursor = (event.target as IDBRequest<IDBCursorWithValue | null>).result
      if (cursor) {
        cursor.delete()
        count++
        cursor.continue()
      }
    }

    req.onerror = () => reject(req.error)
    tx.oncomplete = () => resolve(count)
    tx.onerror = () => reject(tx.error || new Error(`Failed to delete documents for project ${projectId}.`))
    tx.onabort = () => reject(tx.error || new Error('Project document deletion transaction was aborted.'))
  })
}

/**
 * Lists all stored document IDs associated with a specific project.
 */
export async function getAllProjectDocumentIds(projectId: string): Promise<string[]> {
  if (!projectId) return []

  try {
    const db = await openDB()
    return await new Promise<string[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly')
      const store = tx.objectStore(STORE_NAME)
      const index = store.index('by_project')
      const req = index.getAllKeys(IDBKeyRange.only(projectId))

      req.onsuccess = () => {
        resolve((req.result as string[]) || [])
      }
      req.onerror = () => reject(req.error)
      tx.onerror = () => reject(tx.error)
    })
  } catch (err) {
    console.warn(`Could not query document IDs for project ${projectId}:`, err)
    return []
  }
}
