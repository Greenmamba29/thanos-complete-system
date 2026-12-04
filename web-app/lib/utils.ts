import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format } from 'date-fns'
import type { FileCategory } from './types'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** The categories the AI classifier may return (kept in sync with /api/organize). */
export const FILE_CATEGORIES: FileCategory[] = [
  { name: 'Images', icon: '🖼️', color: '#8B5CF6', description: 'Photos, graphics and screenshots' },
  { name: 'Documents', icon: '📄', color: '#3B82F6', description: 'Text documents and notes' },
  { name: 'PDFs', icon: '📕', color: '#EF4444', description: 'Portable documents' },
  { name: 'Spreadsheets', icon: '📊', color: '#10B981', description: 'Sheets, CSV and data tables' },
  { name: 'Presentations', icon: '📽️', color: '#F59E0B', description: 'Slide decks' },
  { name: 'Videos', icon: '🎬', color: '#EC4899', description: 'Video files' },
  { name: 'Audio', icon: '🎵', color: '#14B8A6', description: 'Music, recordings and podcasts' },
  { name: 'Archives', icon: '🗜️', color: '#78716C', description: 'Zip and compressed files' },
  { name: 'Code', icon: '💻', color: '#6366F1', description: 'Source code and config' },
  { name: 'Other', icon: '📁', color: '#64748B', description: 'Everything else' },
]

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
  const value = bytes / Math.pow(1024, i)
  return `${value >= 10 || i === 0 ? Math.round(value) : value.toFixed(1)} ${units[i]}`
}

export function formatDate(date: Date | string | number): string {
  const d = date instanceof Date ? date : new Date(date)
  return Number.isNaN(d.getTime()) ? '' : format(d, 'MMM d, yyyy h:mm a')
}

export function generateUniqueId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

/**
 * Makes a name safe to use as a single path segment: no directory separators, no "..",
 * no control characters, nothing reserved on common filesystems. Keeps the extension.
 */
export function sanitizeFileName(name: string): string {
  const cleaned = (name || '')
    .normalize('NFKC')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/[\\/:*?"<>|]+/g, '_')
    .replace(/\s+/g, ' ')
    .replace(/^\.+/, '')
    .trim()
  const safe = cleaned === '' || cleaned === '.' || cleaned === '..' ? 'file' : cleaned
  return safe.length > 200 ? safe.slice(0, 200) : safe
}

/** Maps a MIME type to one of FILE_CATEGORIES (the upload-time guess, before AI classification). */
export function getMimeTypeCategory(mimeType: string): string {
  const m = (mimeType || '').toLowerCase()
  if (m.startsWith('image/')) return 'Images'
  if (m.startsWith('video/')) return 'Videos'
  if (m.startsWith('audio/')) return 'Audio'
  if (m === 'application/pdf') return 'PDFs'
  if (m.includes('spreadsheet') || m.includes('excel') || m === 'text/csv') return 'Spreadsheets'
  if (m.includes('presentation') || m.includes('powerpoint')) return 'Presentations'
  if (m.includes('zip') || m.includes('compressed') || m.includes('x-tar') || m.includes('x-7z') || m.includes('x-rar')) return 'Archives'
  if (m.includes('javascript') || m.includes('typescript') || m.includes('json') || m.includes('xml') || m.includes('x-python') || m.includes('x-sh')) return 'Code'
  if (m.startsWith('text/') || m.includes('document') || m.includes('msword') || m.includes('rtf')) return 'Documents'
  return 'Other'
}

/** Relative folder for an organized file: "<Category>/<Subcategory>" with each part sanitized. */
export function createFolderPath(category: string, subcategory?: string | null): string {
  const parts = [category, subcategory].filter((p): p is string => Boolean(p && p.trim())).map(sanitizeFileName)
  return parts.length ? parts.join('/') : 'Other'
}
