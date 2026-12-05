import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { addNode, addEdge, applyBoardEdit, removeNode, emptyFilters, fresh, filterCards, mergeCatalogs, pickUnseen, safeUrl, readRoute, searchMatch } from '../src/model.ts'
import { backup, importBackup, validateBoard, validateCatalog } from '../src/storage.ts'

const base=validateCatalog(JSON.parse(readFileSync(new URL('../public/data/catalog.json',import.meta.url),'utf8')))

test('public catalog preserves research IDs, an accessible detail per card and all world types intended for publication',()=>{
  assert.equal(base.cards.length,17)
  assert.equal(base.worlds.filter(world=>world.origin==='existing').length,14)
  assert.equal(base.worlds.filter(world=>world.origin==='ai').length,3)
  for(const [i,card] of base.cards.entries()){
    const detail=JSON.parse(readFileSync(new URL('../public/data/detail-'+(i+1)+'.json',import.meta.url),'utf8'))
    assert.equal(detail.cardId,card.id)
    const ids=new Set(detail.sources.map((source:{id:string;url:string})=>{assert.ok(safeUrl(source.url));return source.id}))
    assert.ok(ids.size)
    for(const claim of detail.claims)for(const item of claim.evidence)assert.ok(ids.has(item.sourceId))
  }
})
test('search supports full-width input, original names, unrated and low-rated records',()=>{
  const state=fresh()
  const found=filterCards(base.cards,{...emptyFilters,query:'Ｉｃｅｆｉｎ'},state)
  assert.equal(found.length,1)
  const id=found[0].id
  state.notes[id]={interest:'D',intent:'',reason:'',memo:'',tags:[]}
  assert.equal(filterCards(base.cards,{...emptyFilters,interest:'D'},state)[0].id,id)
  assert.equal(filterCards(base.cards,{...emptyFilters,interest:'未評価'},state).length,16)
  state.seen[id]=1
  assert.equal(filterCards(base.cards,{...emptyFilters,unread:true},state).length,16)
  assert.notEqual(pickUnseen(base.cards,state.seen,undefined,()=>0)?.id,id)
  assert.ok(searchMatch('ＡＢＣ 量産',['abc','量産計画']))
})
test('node deduplication, edge integrity and backup round-trip',()=>{
  const state=fresh()
  let board=addNode(state.boards[0],'one','一')
  assert.equal(addNode(board,'one','one'),board)
  board=addNode(board,'two','二')
  const [one,two]=board.nodes
  board=addEdge(board,one.id,two.id,'関連')
  assert.equal(addEdge(board,one.id,two.id,'関連'),board)
  assert.throws(()=>validateBoard({...board,edges:[{...board.edges[0],to:'missing'}]}))
  assert.equal(removeNode(board,one.id).edges.length,0)
  state.boards=[board]
  assert.deepEqual(importBackup(JSON.parse(JSON.stringify(backup(state)))),state)
  assert.throws(()=>importBackup({type:'frontier-atlas/backup',version:2,data:state}))
  assert.throws(()=>importBackup({...backup(state),data:{...state,saved:['x','x']}}))
})
test('independent board changes merge without overlapping nodes or undoing another edit',()=>{
  const original=fresh().boards[0]
  const first=addNode(original,'one','一')
  const second=addNode(original,'two','二')
  const merged=applyBoardEdit(structuredClone(first),original,second)
  assert.deepEqual(merged.nodes.map(({ref,x,y})=>[ref,x,y]),[['one',0,0],['two',230,0]])
  assert.deepEqual(applyBoardEdit(merged,second,original).nodes,first.nodes)
  const withRelation=addEdge(merged,merged.nodes[0].id,merged.nodes[1].id,'関連')
  const removed=removeNode(merged,merged.nodes[0].id)
  assert.deepEqual(applyBoardEdit(withRelation,merged,removed).edges,[])
})
test('stable IDs survive catalog overlay, reject duplicate and dangling research entries',()=>{
  const copy=structuredClone(base)
  copy.cards[0].title='端末内の名称'
  assert.equal(mergeCatalogs(base,copy).cards[0].id,base.cards[0].id)
  assert.equal(mergeCatalogs(base,copy).cards[0].title,'端末内の名称')
  assert.throws(()=>validateCatalog({...base,cards:[...base.cards,base.cards[0]]}))
  assert.throws(()=>validateCatalog({...base,relations:[{...base.relations[0],to:'absent'}]}))
  assert.equal(safeUrl('https://someone:token@example.test'),false)
  assert.equal(safeUrl('javascript:void(0)'),false)
  assert.deepEqual(readRoute('#atlas/a%2Fb'),{space:'atlas',id:'a/b'})
})
