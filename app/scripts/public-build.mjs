import { readdirSync } from 'node:fs'
import { join } from 'node:path'

export const publicFiles = new Set([
  'index.html',
  'manifest.webmanifest',
  'THIRD-PARTY-NOTICES.txt',
  'icons/atlas-launcher-192.png',
  'icons/atlas-launcher-512.png',
  'icons/atlas-launcher-maskable-512.png',
  'data/catalog.json',
  ...Array.from({ length: 17 }, (_, index) => 'data/detail-' + (index + 1) + '.json'),
])

export const isPublicFile = path =>
  publicFiles.has(path) || /^assets\/(index|Lab)-[a-zA-Z0-9_-]+\.(css|js)$/.test(path)

export function buildFiles(root, prefix = '') {
  return readdirSync(root, { withFileTypes: true }).flatMap(entry => {
    const name = prefix + entry.name
    return entry.isDirectory() ? buildFiles(join(root, entry.name), name + '/') : [name]
  }).sort()
}
