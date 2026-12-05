import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { buildFiles, isPublicFile, publicFiles } from './public-build.mjs'

const root = 'dist'
const files = buildFiles(root).filter(path => path !== 'sw.js')
assert.ok(files.every(isPublicFile), 'Unapproved file in PWA build')
assert.ok([...publicFiles].every(path => files.includes(path)), 'PWA build is incomplete')

const worker = readFileSync('src/pwa-worker.js', 'utf8')
const hash = createHash('sha256').update(worker)
const assets = files.map(path => {
  const digest = createHash('sha256').update(readFileSync(join(root, path))).digest()
  hash.update(path + '\0').update(digest)
  return ['/' + path, 'sha256-' + digest.toString('base64')]
})
const cacheId = hash.digest('hex').slice(0, 20)
writeFileSync(join(root, 'sw.js'), [
  'const version = ' + JSON.stringify(cacheId),
  'const assets = ' + JSON.stringify(assets),
  worker,
].join('\n'))
