// Shared types for THANOS (upload → AI classification → organize → undo).

export type UploadStatus = 'pending' | 'uploading' | 'processing' | 'completed' | 'failed'

/** Metadata the API returns for a stored file; also the shape of organization snapshots. */
export interface FileMetadata {
  name: string
  originalName: string
  path: string
  size: number
  type: string
  mimeType: string
  lastModified: Date | string
  category?: string | null
  subcategory?: string | null
  tags?: string[]
}

/** A file in the browser's upload queue. */
export interface UploadedFile {
  id: string
  file: File
  status: UploadStatus
  progress: number
  metadata?: FileMetadata
  error?: string
}

export interface OrganizationResult {
  id: string
  name: string
  description: string
  status: string
  filesProcessed: number
  totalFiles: number
  beforeSnapshot: FileMetadata[]
  afterSnapshot: FileMetadata[]
  createdAt: Date | string
  isUndone: boolean
}

/** One server-sent event from POST /api/organize. */
export interface ProcessingProgress {
  status: 'processing' | 'completed' | 'error'
  progress?: number
  message?: string
  result?: OrganizationResult
}

export type OrganizationView = 'before' | 'comparison' | 'after'

export interface AIClassificationRequest {
  fileName: string
  fileType: string
  mimeType: string
  fileSize: number
}

export interface AIClassificationResponse {
  category: string
  subcategory?: string
  suggestedName?: string
  tags: string[]
  confidence: number
  reasoning?: string
}

export interface FileCategory {
  name: string
  icon: string
  color: string
  description: string
}
