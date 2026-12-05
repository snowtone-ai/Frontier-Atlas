import type { Board, Catalog, Detail, Personal, World } from './model.ts'
import { emptyFilters, fresh, safeUrl } from './model.ts'

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message)
}
function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}
const str = (v: unknown): v is string => typeof v === 'string'
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const strings = (v: unknown): v is string[] => Array.isArray(v) && v.every(str)
const fields = (v: unknown, keys: string[]) => record(v) && keys.every(key => str(v[key]))
const unique = (items: { id: string }[]) => items.length === new Set(items.map(item => item.id)).size
const allowedId = (id: unknown) => str(id) && id.length > 0 && id.length < 300 && !['__proto__', 'constructor', 'prototype'].includes(id)
const visuals = ['ice', 'volcano', 'orbit', 'scroll', 'coast', 'grid', 'water', 'flow', 'region']

export function validateBoard(value: unknown): Board {
  assert(record(value) && allowedId(value.id) && str(value.title) && value.title.length > 0 &&
    Array.isArray(value.nodes) && Array.isArray(value.edges) && record(value.viewport), 'ボードの形式が不正です。')
  const { nodes, edges, viewport } = value
  assert(num(viewport.x) && num(viewport.y) && num(viewport.zoom) && viewport.zoom > 0 && viewport.zoom <= 10,
    'キャンバスの倍率または位置が不正です。')
  assert(nodes.every(node => record(node) && allowedId(node.id) && fields(node, ['ref','title','memo']) && num(node.x) && num(node.y)) &&
    unique(nodes), 'ノードの形式が不正、またはIDが重複しています。')
  const nodeIds = new Set(nodes.map(node => node.id))
  assert(edges.every(edge => record(edge) && allowedId(edge.id) && fields(edge, ['from','to','label']) &&
    nodeIds.has(edge.from) && nodeIds.has(edge.to) && edge.from !== edge.to) && unique(edges),
    '関係線の形式、参照先またはIDが不正です。')
  return value as Board
}

export function validateWorld(value: unknown): World {
  assert(record(value) && allowedId(value.id) && fields(value, ['title','description','evidence','uncertainty','role','visual','origin']) &&
    visuals.includes(value.visual as string) && ['existing', 'ai', 'user'].includes(value.origin as string) &&
    strings(value.members) && strings(value.anchors) && Array.isArray(value.scenes) &&
    value.scenes.every(scene => fields(scene, ['label','change','effect'])), '世界の形式が不正です。')
  return value as World
}

function validDetail(value: unknown, key: string): value is Detail {
  if (!record(value) || value.cardId !== key || !fields(value, ['mechanism','change','condition','limit','origin']) ||
    !Array.isArray(value.claims) || !Array.isArray(value.sources)) return false
  if (!value.sources.every(source => record(source) && allowedId(source.id) && fields(source, ['title','url','access']) &&
    (source.url === '' || safeUrl(source.url)))) return false
  const sourceIds = new Set(value.sources.map(source => source.id))
  return unique(value.sources) && value.claims.every(claim => record(claim) && allowedId(claim.id) &&
    fields(claim, ['text','state','kind']) && Array.isArray(claim.evidence) &&
    claim.evidence.every(item => record(item) && sourceIds.has(item.sourceId))) && unique(value.claims)
}
function validSource(value: unknown) {
  return record(value) && allowedId(value.id) && fields(value, ['title','url','access']) &&
    (value.url === '' || safeUrl(value.url))
}
export function validateCatalog(value: unknown): Catalog {
  assert(record(value) && value.type === 'frontier-atlas/catalog' && value.version === 1 && str(value.snapshot) &&
    Array.isArray(value.cards) && Array.isArray(value.worlds) && Array.isArray(value.relations), '対応するカタログ形式は version 1 です。')
  for (const card of value.cards) {
    assert(record(card) && allowedId(card.id) && fields(card, ['title','original','scope','facet','state','maturity','world','visual']) &&
      strings(card.tags) && strings(card.sourceAccess) && visuals.includes(card.visual as string), '調査カードの形式が不正です。')
  }
  const worlds = value.worlds.map(validateWorld)
  assert(unique(value.cards) && unique(worlds), 'カードまたは世界のIDが重複しています。')
  const ids = new Set(value.cards.map(row => row.id))
  const worldIds = new Set(worlds.map(row => row.id))
  assert(value.cards.every(card => !card.world || worldIds.has(card.world)) &&
    worlds.every(world => world.origin !== 'user' && [...world.members, ...world.anchors].every(id => ids.has(id))), 'カードと世界の対応が不正です。')
  assert(value.relations.every(row => record(row) && fields(row, ['id','from','to','type','note','layer','confidence']) &&
    strings(row.evidence) && ids.has(row.from) && ids.has(row.to) && ['research','ai'].includes(row.layer as string)) &&
    unique(value.relations), '関係の形式、参照先またはIDが不正です。')
  if (value.details !== undefined) {
    const details = value.details
    assert(record(details) && Object.keys(details).length === ids.size &&
      [...ids].every(id => validDetail(details[id], id)), 'カタログの詳細または出典参照が不正です。')
  }
  if (value.privateIndex !== undefined) {
    const { privateIndex } = value
    assert(record(privateIndex) && Array.isArray(privateIndex.remainingSources) &&
      privateIndex.remainingSources.every(validSource) && Array.isArray(privateIndex.coverage) &&
      privateIndex.coverage.every(record), '追加の出典索引または調査範囲の形式が不正です。')
  }
  return value as Catalog
}

export function validatePersonal(value: unknown): Personal {
  assert(record(value) && value.version === 1 && Array.isArray(value.boards) && value.boards.length &&
    Array.isArray(value.worlds) && strings(value.saved) && record(value.seen) && record(value.notes) &&
    record(value.profiles) && record(value.filters) && record(value.route) && record(value.scroll) &&
    typeof value.reduce === 'boolean', '対応するバックアップ形式は version 1 です。')
  const boards = value.boards.map(validateBoard)
  const worlds = value.worlds.map(validateWorld)
  assert(unique(boards) && unique(worlds) && worlds.every(world => world.origin !== 'existing' && world.id.startsWith('user-')) &&
    boards.some(board => board.id === value.boardId), 'ボード・世界の重複または参照できないボードがあります。')
  assert(Object.entries(value.notes).every(([id, note]) => allowedId(id) && record(note) &&
    fields(note, ['interest','intent','reason','memo']) && strings(note.tags)) &&
    Object.entries(value.seen).every(([id,time]) => allowedId(id) && num(time) && time >= 0 && time <= 8.64e15) &&
    Object.values(value.profiles).every(str) && Object.values(value.scroll).every(num) &&
    new Set(value.saved).size === value.saved.length, '評価・履歴・保存の形式または重複を確認してください。')
  for (const [key, expected] of Object.entries(emptyFilters)) {
    assert(typeof value.filters[key] === typeof expected, '探索フィルターの形式が不正です。')
  }
  assert(['atlas','lab','worlds','collection'].includes(value.route.space as string) &&
    (value.route.id === undefined || str(value.route.id)), '再開位置の形式が不正です。')
  return value as Personal
}

let connection: Promise<IDBDatabase> | undefined
function database() {
  connection ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('frontier-atlas', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('state')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => { connection = undefined; reject(request.error) }
  })
  return connection
}
export async function readStored<T>(key: string): Promise<T | undefined> {
  const db = await database()
  return new Promise((resolve, reject) => {
    const request = db.transaction('state').objectStore('state').get(key)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}
export async function writeStored(key: string, value: unknown) {
  const db = await database()
  return new Promise<void>((resolve, reject) => {
    const transaction = db.transaction('state', 'readwrite')
    transaction.objectStore('state').put(value, key)
    transaction.oncomplete = () => resolve()
    transaction.onabort = () => reject(transaction.error || new Error('保存が中断されました。'))
    transaction.onerror = () => reject(transaction.error)
  })
}
export async function updatePersonal(fallback: Personal, transform: (current: Personal) => Personal) {
  const db = await database()
  return new Promise<Personal>((resolve, reject) => {
    const transaction = db.transaction('state', 'readwrite')
    const store = transaction.objectStore('state')
    const request = store.get('personal')
    let next: Personal
    let failure: unknown
    request.onsuccess = () => {
      try {
        const current = request.result as Personal | undefined
        next = transform(current ?? fallback)
        if (next !== current) store.put(next, 'personal')
      } catch (error) {
        failure = error
        transaction.abort()
      }
    }
    transaction.oncomplete = () => resolve(next)
    transaction.onabort = () => reject(failure ?? transaction.error ?? new Error('保存が中断されました。'))
  })
}
export const initialState = () => updatePersonal(fresh(), validatePersonal)
export function exportFile(name: string, content: unknown, markdown = false) {
  const blob = new Blob([markdown ? String(content) : JSON.stringify(content,null,2)],
    { type: markdown ? 'text/markdown;charset=utf-8' : 'application/json;charset=utf-8' })
  const href = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = href
  anchor.download = name
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(href), 30_000)
}
export async function readJson(file: File) {
  if (file.size > 32 * 1024 * 1024) throw new Error('32 MB以下のJSONを選んでください。')
  try { return JSON.parse((await file.text()).replace(/^\uFEFF/, '')) as unknown }
  catch { throw new Error('JSONを読み取れません。元のファイルを確認してください。') }
}
export function backup(state: Personal) {
  return { type: 'frontier-atlas/backup', version: 1, exportedAt: new Date().toISOString(), data: state }
}
export function importBackup(value: unknown) {
  assert(record(value) && value.type === 'frontier-atlas/backup' && value.version === 1, 'このファイルはAtlasのバックアップではありません。')
  return validatePersonal(value.data)
}
export function importBoard(value: unknown) {
  assert(record(value) && value.type === 'frontier-atlas/board' && value.version === 1, 'このファイルはAtlasのボードではありません。')
  return validateBoard(value.board)
}
export function importCreation(value: unknown) {
  assert(record(value) && value.type === 'frontier-atlas/world' && value.version === 1, 'このファイルはAtlasの構想形式ではありません。')
  return validateWorld(value.world)
}
