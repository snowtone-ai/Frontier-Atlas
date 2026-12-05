import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { buildFiles, isPublicFile, publicFiles } from './public-build.mjs'

const root = resolve('dist')
const markers = /(?:[A-Z]:[\\/](?:Users|Documents)|STEP7-(?:SPEC|PROMPT)\.md|step6-final-(?:audit-processing|integrated|future-concepts)\.json|\.private\.json|BEGIN (?:OPENSSH |RSA |EC )?PRIVATE KEY|ghp_[a-zA-Z0-9]{30,}|sk-(?:proj-)?[a-zA-Z0-9_-]{25,})/i
const manifest=[]
for (const path of buildFiles(root)) {
  const full=resolve(root,path)
  assert.ok(path==='sw.js'||isPublicFile(path),'File outside publish allowlist: '+path)
  const raw=readFileSync(full)
  if(!path.endsWith('.png')) assert.ok(!markers.test(raw.toString('utf8')),'Sensitive marker in '+path)
  const row={path,sha256:createHash('sha256').update(raw).digest('hex'),bytes:raw.length}
  if(path.endsWith('.js'))row.gzipBytes=gzipSync(raw).length
  manifest.push(row)
}
assert.ok([...publicFiles,'sw.js'].every(path=>manifest.some(row=>row.path===path)),'Expected publish files are missing')
const worker=readFileSync(resolve(root,'sw.js'),'utf8')
assert.deepEqual(JSON.parse(worker.split('\n')[1].slice('const assets = '.length)),
  manifest.filter(row=>row.path!=='sw.js').map(row=>['/'+row.path,'sha256-'+Buffer.from(row.sha256,'hex').toString('base64')]))
const catalog=JSON.parse(readFileSync(resolve(root,'data/catalog.json'),'utf8'))
assert.deepEqual(Object.keys(catalog).sort(),['cards','relations','snapshot','type','version','worlds'])
assert.equal(catalog.snapshot,'step7-public')
assert.equal(catalog.cards.length,17)
assert.equal(catalog.worlds.filter(world=>world.origin==='existing').length,14)
assert.equal(catalog.worlds.filter(world=>world.origin==='ai').length,3)
assert.ok(catalog.worlds.every(world=>!('user_evaluation' in world)&&world.origin!=='user'))
const script=manifest.find(row=>/^assets\/index-.*\.js$/.test(row.path))
assert.ok(script&&script.gzipBytes<350_000,'Initial script exceeds 350 kB gzip')
console.log(JSON.stringify({snapshot:catalog.snapshot,files:manifest.length,initialJsGzipBytes:script.gzipBytes,manifest},null,2))
