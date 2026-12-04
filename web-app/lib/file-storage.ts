import { promises as fs } from 'fs'
import path from 'path'
import { createFolderPath, sanitizeFileName } from './utils'

/**
 * Local file storage for uploads and organized files.
 * STORAGE_DIR (default ./storage) holds `uploads/` (as received) and `organized/<Category>/<Sub>/`.
 * Every path is resolved and checked to stay inside STORAGE_DIR: categories come from an AI model
 * and paths come back from the database, so neither is trusted.
 */
const STORAGE_ROOT = path.resolve(process.env.STORAGE_DIR || path.join(process.cwd(), 'storage'))
const UPLOADS_DIR = path.join(STORAGE_ROOT, 'uploads')
const ORGANIZED_DIR = path.join(STORAGE_ROOT, 'organized')

function inside(root: string, target: string): string {
  const resolved = path.resolve(target)
  if (resolved !== root && !resolved.startsWith(root + path.sep)) {
    throw new Error(`Path escapes storage root: ${target}`)
  }
  return resolved
}

async function exists(p: string): Promise<boolean> {
  try {
    await fs.access(p)
    return true
  } catch {
    return false
  }
}

/** Returns a path in `dir` for `name` that doesn't exist yet ("name (2).ext", ...). */
async function freePath(dir: string, name: string): Promise<string> {
  const ext = path.extname(name)
  const base = path.basename(name, ext)
  let candidate = path.join(dir, name)
  for (let n = 2; await exists(candidate); n++) candidate = path.join(dir, `${base} (${n})${ext}`)
  return candidate
}

/** Moves a file, falling back to copy+delete across devices. */
async function move(from: string, to: string): Promise<void> {
  try {
    await fs.rename(from, to)
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'EXDEV') throw err
    await fs.copyFile(from, to)
    await fs.unlink(from)
  }
}

export async function saveUploadedFile(file: File, fileName: string): Promise<string> {
  await fs.mkdir(UPLOADS_DIR, { recursive: true })
  const target = inside(STORAGE_ROOT, await freePath(UPLOADS_DIR, sanitizeFileName(fileName)))
  await fs.writeFile(target, Buffer.from(await file.arrayBuffer()))
  return target
}

export interface FileStats {
  size: number
  /** Lower-case extension without the dot ("pdf"), or "file" when there is none. */
  type: string
  createdAt: Date
  modifiedAt: Date
}

export async function getFileStats(filePath: string): Promise<FileStats | null> {
  try {
    const p = inside(STORAGE_ROOT, filePath)
    const s = await fs.stat(p)
    if (!s.isFile()) return null
    return {
      size: s.size,
      type: path.extname(p).slice(1).toLowerCase() || 'file',
      createdAt: s.birthtime,
      modifiedAt: s.mtime,
    }
  } catch {
    return null
  }
}

/** Moves a stored file into organized/<category>/<subcategory>/<newFileName>; returns the new path. */
export async function moveFileToOrganized(
  currentPath: string,
  category: string,
  subcategory: string | null | undefined,
  newFileName: string,
): Promise<string> {
  const from = inside(STORAGE_ROOT, currentPath)
  const dir = inside(ORGANIZED_DIR, path.join(ORGANIZED_DIR, createFolderPath(category || 'Other', subcategory)))
  await fs.mkdir(dir, { recursive: true })
  const to = inside(ORGANIZED_DIR, await freePath(dir, sanitizeFileName(newFileName)))
  await move(from, to)
  return to
}

/** Undo: moves an organized file back to where it was uploaded. */
export async function restoreFileFromOrganized(currentPath: string, originalPath: string): Promise<void> {
  const from = inside(STORAGE_ROOT, currentPath)
  const to = inside(STORAGE_ROOT, originalPath)
  if (from === to) return
  await fs.mkdir(path.dirname(to), { recursive: true })
  if (await exists(to)) throw new Error(`Refusing to overwrite ${to}`)
  await move(from, to)
}

/** Lists files (not folders) directly inside a directory under the storage root. */
export async function listFilesInDirectory(dir: string = UPLOADS_DIR): Promise<string[]> {
  const root = inside(STORAGE_ROOT, dir)
  try {
    const entries = await fs.readdir(root, { withFileTypes: true })
    return entries.filter((e) => e.isFile()).map((e) => path.join(root, e.name))
  } catch {
    return []
  }
}
