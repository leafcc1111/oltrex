import { useState, useEffect } from 'react'
import type { FC } from 'react'
import { X, Download, FileText, AlertCircle, ExternalLink } from 'lucide-react'
import type { SiteAttachment } from '../../types/project'
import { getDocumentBlob, downloadDocument } from '../../services/documentStorage'
import { useModalScrollLock } from '../../utils/modalScrollLock'

interface DocumentPreviewModalProps {
  attachment: SiteAttachment | null
  onClose: () => void
}

interface DocumentPreviewModalContentProps {
  attachment: SiteAttachment
  onClose: () => void
}

const DocumentPreviewModalContent: FC<DocumentPreviewModalContentProps> = ({
  attachment,
  onClose,
}) => {
  const [blobUrl, setBlobUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let activeUrl: string | null = null
    let isCancelled = false

    getDocumentBlob(attachment.id, attachment.storagePath)
      .then((blob) => {
        if (isCancelled) return
        if (blob) {
          activeUrl = URL.createObjectURL(blob)
          setBlobUrl(activeUrl)
        } else {
          setError(
            'The local file data is not available in browser storage (it may have been cleared or created as a placeholder).'
          )
        }
      })
      .catch((err) => {
        if (isCancelled) return
        console.error('Failed to load document preview:', err)
        setError('Failed to load document content from local storage.')
      })
      .finally(() => {
        if (!isCancelled) {
          setLoading(false)
        }
      })

    return () => {
      isCancelled = true
      if (activeUrl) {
        URL.revokeObjectURL(activeUrl)
      }
    }
  }, [attachment.id, attachment.storagePath])

  const isImage =
    attachment.mimeType?.startsWith('image/') ||
    /\.(png|jpe?g|webp|svg)$/i.test(attachment.name)

  const isPdf =
    attachment.mimeType === 'application/pdf' ||
    attachment.name.toLowerCase().endsWith('.pdf')

  const handleDownload = () => {
    downloadDocument(attachment.id, attachment.name, attachment.storagePath)
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[#24211F]/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overscroll-contain animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl border border-[#E5DDD5] max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden overscroll-contain animate-in zoom-in-95 duration-150"
      >
        {/* Header */}
        <div className="p-3.5 sm:p-5 border-b border-[#E5DDD5] flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 sm:gap-4 bg-[#F6F3EE] shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
            <div className="p-2 rounded-xl bg-[#F6E7DF] text-[#C65D36] shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h4 className="font-bold text-sm sm:text-base text-[#24211F] truncate">
                {attachment.name}
              </h4>
              <p className="text-xs text-[#716A64] mt-0.5 font-mono truncate">
                {attachment.size} • Uploaded {attachment.uploadedAt}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {blobUrl && (
              <>
                <a
                  href={blobUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 text-xs font-semibold text-[#24211F] hover:bg-white rounded-xl border border-[#E5DDD5] transition-colors flex items-center gap-1 cursor-pointer"
                  title="Open in new window"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span className="hidden sm:inline">Open Tab</span>
                </a>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="px-2.5 sm:px-3 py-2 text-xs font-bold text-white bg-[#C65D36] hover:bg-[#A94A2B] rounded-xl transition-colors shadow-xs flex items-center gap-1.5 cursor-pointer"
                  title="Download original file"
                >
                  <Download className="w-4 h-4" />
                  <span className="hidden min-[380px]:inline">Download</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-neutral-400 hover:text-[#24211F] rounded-xl hover:bg-white transition-colors cursor-pointer"
              aria-label="Close preview"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 flex items-center justify-center bg-neutral-100/60 min-h-[300px]">
          {loading ? (
            <div className="flex flex-col items-center gap-3 text-[#716A64]">
              <div className="w-8 h-8 rounded-full border-3 border-[#C65D36] border-t-transparent animate-spin" />
              <p className="text-xs font-medium">Loading document from local storage...</p>
            </div>
          ) : error ? (
            <div className="max-w-md p-6 bg-white rounded-xl border border-[#E5DDD5] text-center space-y-3">
              <AlertCircle className="w-8 h-8 text-amber-600 mx-auto" />
              <h5 className="font-bold text-sm text-[#24211F]">File Content Unavailable</h5>
              <p className="text-xs text-[#716A64] leading-relaxed">{error}</p>
            </div>
          ) : isImage && blobUrl ? (
            <div className="max-w-full max-h-full flex items-center justify-center">
              <img
                src={blobUrl}
                alt={attachment.name}
                className="max-h-[70vh] max-w-full object-contain rounded-xl shadow-sm border border-[#E5DDD5]"
              />
            </div>
          ) : isPdf && blobUrl ? (
            <div className="w-full h-[65vh]">
              <iframe
                src={blobUrl}
                title={attachment.name}
                className="w-full h-full rounded-xl border border-[#E5DDD5] bg-white"
              />
            </div>
          ) : blobUrl ? (
            <div className="text-center p-8 bg-white rounded-xl border border-[#E5DDD5] space-y-3">
              <FileText className="w-10 h-10 text-[#C65D36] mx-auto" />
              <p className="text-sm font-semibold text-[#24211F]">
                Preview is not available for this file format in the browser.
              </p>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-[#C65D36] hover:bg-[#A94A2B] rounded-xl shadow-xs"
              >
                <Download className="w-4 h-4" />
                <span>Download {attachment.name}</span>
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}

export const DocumentPreviewModal: FC<DocumentPreviewModalProps> = ({
  attachment,
  onClose,
}) => {
  const isOpen = attachment !== null
  useModalScrollLock(isOpen)

  if (!attachment) return null

  return <DocumentPreviewModalContent key={attachment.id} attachment={attachment} onClose={onClose} />
}
