export type Scope = string
export type Visual = 'ice' | 'volcano' | 'orbit' | 'scroll' | 'coast' | 'grid' | 'water' | 'flow' | 'region'
export type Note = { interest: string; intent: string; reason: string; memo: string; tags: string[] }
export type Source = { id: string; title: string; url: string; access: string; published?: string; checked?: string; publisher?: string; limits?: string; origin?: string }
export type Claim = { id: string; text: string; state: string; kind: string; applies?: string; refutation?: string; evidence: { sourceId: string; locator?: string; relation?: string }[] }
export type Card = { id: string; title: string; original: string; scope: Scope; facet: string; state: string; maturity: string; tags: string[]; world: string; visual: Visual; sourceAccess: string[] }
export type Relation = { id: string; from: string; to: string; type: string; note: string; layer: 'research' | 'ai' | 'user'; confidence: string; evidence: string[] }
export type Detail = { cardId: string; mechanism: string; change: string; condition: string; limit: string; origin: string; observed?: string; claims: Claim[]; sources: Source[]; coverage?: { id: string; status: string; searched: string; region: string; limits: string }; legacy?: string }
export type Scene = { label: string; change: string; effect: string }
export type World = { id: string; title: string; origin: 'existing' | 'ai' | 'user'; description: string; evidence: string; uncertainty: string; role: string; visual: Visual; members: string[]; anchors: string[]; scenes: Scene[]; boardId?: string }
export type Catalog = { version: 1; type: 'frontier-atlas/catalog'; snapshot: string; cards: Card[]; worlds: World[]; relations: Relation[]; details?: Record<string, Detail>; counts?: Record<string, number> }
export type Position = { x: number; y: number }
export type Viewport = Position & { zoom: number }
export type BoardNode = Position & { id: string; ref: string; title: string; memo: string }
export type BoardEdge = { id: string; from: string; to: string; label: string }
export type Board = { id: string; title: string; nodes: BoardNode[]; edges: BoardEdge[]; viewport: Viewport }
export type Space = 'atlas' | 'lab' | 'worlds' | 'collection'
export type Route = { space: Space; id?: string }
export type Filters = { query: string; scope: string; facet: string; state: string; maturity: string; access: string; unread: boolean; interest: string }
export type Personal = {
  version: 1; notes: Record<string, Note>; saved: string[]; seen: Record<string, number>;
  profiles: Record<string, string>; boards: Board[]; boardId: string; worlds: World[];
  reduce: boolean; filters: Filters; route: Route; scroll: Record<string, number>;
}
export const scopes: Record<string, string> = { research: '科学・技術', industry: '産業・企業', constraints: '文明の制約', legacy: '旧カタログ', unknown: '未分類' }
export const evidenceStates: Record<string, string> = { supported: '根拠あり', contested: '見解の相違', pending: '検証待ち', unsupported: '根拠不足', unknown: '不明' }
export const originLabels = { existing: '既存構想', ai: 'AIによる合成', user: 'あなたの構想' }
export const accessLabels: Record<string, string> = { read: '調査時に閲覧済み', blocked: '取得不可', 'metadata-only': '書誌のみ', unknown: '不明' }
export const interests = ['S', 'A', 'B', 'C', 'D']
export const intents = ['実現したい', '関わりたい', '見るだけでよい', '特に思わない']
export const emptyNote: Note = { interest: '', intent: '', reason: '', memo: '', tags: [] }
export const emptyFilters: Filters = { query: '', scope: '', facet: '', state: '', maturity: '', access: '', unread: false, interest: '' }
export const defaultViewport: Viewport = { x: 36, y: 40, zoom: 1 }
export const newId = () => crypto.randomUUID()
export const userWorldId = () => 'user-' + newId()
export const makeBoard = (title = '最初のボード'): Board => ({ id: newId(), title, nodes: [], edges: [], viewport: defaultViewport })
export const fresh = (): Personal => {
  const first = makeBoard()
  return { version: 1, notes: {}, saved: [], seen: {}, profiles: {}, boards: [first], boardId: first.id, worlds: [], reduce: false, filters: emptyFilters, route: {space:'atlas'}, scroll: {} }
}
export const worldRef = (id: string) => 'world:' + id
export const rel = (route: Route) => route.space + (route.id ? '/' + encodeURIComponent(route.id) : '')
export function readRoute(hash: string): Route | undefined {
  const [space, id] = hash.replace(/^#\/?/, '').split('/')
  if (!['atlas', 'lab', 'worlds', 'collection'].includes(space)) return
  try { return { space: space as Space, id: id && decodeURIComponent(id) } } catch { return { space: space as Space } }
}
export function formatDate(time: number) { return new Intl.DateTimeFormat('ja-JP', { dateStyle: 'medium' }).format(time) }
export function safeUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false
  try { const url = new URL(value); return (url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password }
  catch { return false }
}
export function searchTerm(value: string) { return value.normalize('NFKC').toLocaleLowerCase('ja').trim() }
export function searchMatch(query: string, values: readonly string[]) {
  const target = searchTerm(values.join(' '))
  return searchTerm(query).split(/\s+/).every(word => target.includes(word))
}
export function filterCards(cards: Card[], filters: Filters, personal: Pick<Personal,'seen'|'notes'>) {
  return cards.filter(card =>
    (!filters.scope || card.scope === filters.scope) && (!filters.facet || card.facet === filters.facet) &&
    (!filters.state || card.state === filters.state) && (!filters.maturity || card.maturity === filters.maturity) &&
    (!filters.access || card.sourceAccess.includes(filters.access)) &&
    (!filters.unread || !personal.seen[card.id]) &&
    (!filters.interest || (personal.notes[card.id]?.interest || '未評価') === filters.interest) &&
    searchMatch(filters.query, [card.title, card.original, card.facet, ...card.tags]))
}
export function pickUnseen(cards: Card[], seen: Personal['seen'], facet?: string, random = Math.random) {
  const unseen = cards.filter(card => !seen[card.id] || facet)
  const candidates = (unseen.length ? unseen : cards).filter(card => !facet || card.facet !== facet)
  const groups = [...new Set(candidates.map(card => card.facet))]
  const group = groups[Math.floor(random() * groups.length)]
  const items = candidates.filter(card => card.facet === group)
  return items[Math.floor(random() * items.length)]
}
export function addNode(board: Board, ref: string, title: string, memo = '') {
  if (ref && board.nodes.some(node => node.ref === ref)) return board
  const node: BoardNode = { id: newId(), ref, title, memo, ...nodeSlot(board.nodes.length) }
  return { ...board, nodes: [...board.nodes, node] }
}
const nodeSlot = (index: number): Position => ({x:(index % 3)*230,y:Math.floor(index / 3)*112})
export function addEdge(board: Board, from: string, to: string, label: string) {
  if (from === to || !from || !to || board.edges.some(edge => edge.from === from && edge.to === to && edge.label === label)) return board
  return { ...board, edges: [...board.edges, { id: newId(), from, to, label }] }
}
export function removeNode(board: Board, id: string) {
  return { ...board, nodes: board.nodes.filter(node => node.id !== id), edges: board.edges.filter(edge => edge.from !== id && edge.to !== id) }
}
function applyListEdit<T extends {id: string}>(current: T[], before: T[], after: T[], canAdd: (item: T) => boolean) {
  if (before === after) return current
  const previous = new Map(before.map(item => [item.id, item]))
  const edited = new Map(after.map(item => [item.id, item]))
  const retained = current.flatMap(item => {
    const base = previous.get(item.id)
    if (!base) return [item]
    const next = edited.get(item.id)
    if (!next) return []
    const changes = Object.entries(next).filter(([key, value]) => !Object.is(value, base[key as keyof T]))
    return changes.length ? [{...item, ...Object.fromEntries(changes)}] : [item]
  })
  const ids = new Set(retained.map(item => item.id))
  return [...retained, ...after.filter(item => !previous.has(item.id) && !ids.has(item.id) && canAdd(item))]
}
export function applyBoardEdit(current: Board, before: Board, after: Board): Board {
  if (current === before) return after
  const refs = new Set(current.nodes.filter(node => node.ref).map(node => node.ref))
  const nodes = applyListEdit(current.nodes, before.nodes, after.nodes, node => !node.ref || !refs.has(node.ref))
  if (nodes !== current.nodes) {
    const existing = new Set(current.nodes.map(node => node.id))
    const occupied = new Set(nodes.filter(node => existing.has(node.id)).map(node => `${node.x}:${node.y}`))
    let nextSlot = 0
    for (const [index,node] of nodes.entries()) {
      if (existing.has(node.id)) continue
      let position: Position = node
      while (occupied.has(`${position.x}:${position.y}`)) position = nodeSlot(nextSlot++)
      occupied.add(`${position.x}:${position.y}`)
      if (position !== node) nodes[index] = {...node,...position}
    }
  }
  const nodeIds = new Set(nodes.map(node => node.id))
  const edgeKeys = new Set(current.edges.map(edge => JSON.stringify([edge.from, edge.to, edge.label])))
  const edges = applyListEdit(current.edges, before.edges, after.edges, edge => !edgeKeys.has(JSON.stringify([edge.from, edge.to, edge.label])))
  return {
    ...current,
    title: before.title === after.title ? current.title : after.title,
    viewport: before.viewport === after.viewport ? current.viewport : after.viewport,
    nodes,
    edges: nodes === current.nodes ? edges : edges.filter(edge => nodeIds.has(edge.from) && nodeIds.has(edge.to)),
  }
}
export function mergeCatalogs(publicData: Catalog, local?: Catalog): Catalog {
  if (!local) return publicData
  function merge<T extends {id: string}>(base: T[], override: T[]) {
    return [...new Map([...base, ...override].map(row => [row.id, row])).values()]
  }
  return { ...local, cards: merge(publicData.cards, local.cards), worlds: merge(publicData.worlds, local.worlds), relations: merge(publicData.relations, local.relations) }
}
export function markdownBoard(board: Board, link: (ref: string) => readonly string[]) {
  const names = new Map(board.nodes.map(node => [node.id, node.title]))
  const nodes = board.nodes.map(node => '- ' + node.title + (node.memo ? ' — ' + node.memo : '') + link(node.ref).map(url => '\n  - ' + url).join('')).join('\n')
  const edges = board.edges.map(edge => '- ' + names.get(edge.from) + ' → ' + names.get(edge.to) + '（' + edge.label + '）').join('\n')
  return '# ' + board.title + '\n\n## 材料\n' + nodes + '\n\n## 関係\n' + edges + '\n'
}
